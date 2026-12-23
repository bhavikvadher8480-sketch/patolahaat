'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const express = require('express');
const { createNotificationRouter, getFirebaseClientConfig } = require('../notification-routes');
const { registerOrderRoutes } = require('../order-routes');
const { createPushNotificationService } = require('../push-notifications');

test('Firebase public config excludes server credentials and enables only with all required settings', () => {
  const config = getFirebaseClientConfig({
    FIREBASE_API_KEY: 'public-api-key',
    FIREBASE_PROJECT_ID: 'patolahaat-test',
    FIREBASE_MESSAGING_SENDER_ID: '123456',
    FIREBASE_APP_ID: '1:123456:web:abc',
    FIREBASE_VAPID_KEY: 'public-vapid-key',
    GOOGLE_APPLICATION_CREDENTIALS: 'C:\\private\\firebase-service-account.json'
  });

  assert.equal(config.enabled, true);
  assert.equal(config.config.projectId, 'patolahaat-test');
  assert.equal(config.vapidKey, 'public-vapid-key');
  assert.equal(JSON.stringify(config).includes('private'), false);
  assert.equal(JSON.stringify(config).includes('service-account'), false);
});

test('push token registration is restricted to sellers and associates the session user', async (t) => {
  const calls = [];
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.session = { user: { id: 'seller-user-7', role: 'seller' } };
    next();
  });
  app.use('/api/notifications', createNotificationRouter({
    query: async (sql, params) => {
      calls.push({ sql, params });
      return { rows: [{ id: 'device-1' }], rowCount: 1 };
    }
  }));
  const server = await new Promise((resolve, reject) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer));
    listeningServer.once('error', reject);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/notifications/devices`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token: 'test-fcm-token-'.padEnd(180, 'x'), platform: 'android' })
  });
  const result = await response.json();

  assert.equal(response.status, 201);
  assert.deepEqual(result, { registered: true, deviceId: 'device-1' });
  assert.equal(calls[0].params[0], 'seller-user-7');
  assert.equal(calls[0].params[2], 'android');
});

test('customers cannot register seller push tokens', async (t) => {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.session = { user: { id: 'customer-user-9', role: 'customer' } };
    next();
  });
  app.use('/api/notifications', createNotificationRouter({
    query: async () => { throw new Error('Token query must not run for customers.'); }
  }));
  const server = await new Promise((resolve, reject) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer));
    listeningServer.once('error', reject);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/notifications/devices`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token: 'test-fcm-token-'.padEnd(180, 'x'), platform: 'android' })
  });

  assert.equal(response.status, 403);
});

test('unconfigured Firebase leaves history pending instead of reporting a push as sent', async () => {
  const calls = [];
  const service = createPushNotificationService({
    query: async (sql, params) => {
      calls.push({ sql, params });
      return { rows: [], rowCount: 1 };
    }
  }, {});

  const result = await service.sendOrderSold({
    id: 'history-1',
    recipientUserId: 'seller-user-7',
    orderId: 'order-42'
  });

  assert.deepEqual(result, { status: 'pending_config' });
  assert.match(calls[0].sql, /SET status=\$2/);
  assert.equal(calls[0].params[1], 'pending_config');
});

test('only a verified Razorpay capture creates and dispatches a seller-only push event', async (t) => {
  const originalSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  process.env.RAZORPAY_WEBHOOK_SECRET = 'test-razorpay-webhook-secret';
  t.after(() => {
    if (originalSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
    else process.env.RAZORPAY_WEBHOOK_SECRET = originalSecret;
  });

  const pushEvents = [];
  const socketEvents = [];
  const pool = {
    connect: async () => ({
      query: async (sql) => {
        if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [] };
        if (sql.includes('INSERT INTO webhook_events')) return { rows: [{ event_key: 'evt-captured' }], rowCount: 1 };
        if (sql.includes('UPDATE orders SET')) {
          return {
            rows: [{ id: 'order-42', customer_id: 'buyer-9', seller_id: 'seller-7', seller_net_paise: 9000 }],
            rowCount: 1
          };
        }
        if (sql.includes('INSERT INTO push_notification_history')) {
          return {
            rows: [{
              id: 'history-1',
              orderId: 'order-42',
              recipientUserId: 'seller-user-7',
              title: 'You made a sale!',
              message: 'A product from your shop sold. Order order-42 is ready to process.',
              createdAt: new Date()
            }],
            rowCount: 1
          };
        }
        return { rows: [], rowCount: 1 };
      },
      release: () => {}
    })
  };
  const app = express();
  app.use(express.json({ verify: (req, res, body) => { req.rawBody = Buffer.from(body); } }));
  app.locals.io = {
    to: (room) => ({
      emit: (event, payload) => socketEvents.push({ room, event, payload })
    })
  };
  registerOrderRoutes(app, pool, {}, {
    sendOrderSold: async (notification) => { pushEvents.push(notification); }
  });

  const server = await new Promise((resolve, reject) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer));
    listeningServer.once('error', reject);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const payload = {
    id: 'evt-captured',
    event: 'payment.captured',
    payload: { payment: { entity: { order_id: 'rzp-order-42', id: 'pay-42', status: 'captured' } } }
  };
  const rawBody = JSON.stringify(payload);
  const signature = createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/webhooks/razorpay`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-razorpay-signature': signature },
    body: rawBody
  });

  assert.equal(response.status, 202);
  assert.equal(pushEvents.length, 1);
  assert.equal(pushEvents[0].recipientUserId, 'seller-user-7');
  assert.equal(socketEvents.length, 1);
  assert.equal(socketEvents[0].room, 'seller:seller-user-7');
  assert.equal(socketEvents[0].event, 'notification:new');
  assert.doesNotMatch(JSON.stringify(socketEvents[0].payload), /buyer-9|customer_name|email|phone|address/i);
  assert.match(socketEvents[0].payload.message, /product from your shop sold/i);
});
