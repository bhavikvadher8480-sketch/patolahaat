'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const express = require('express');
const {
  canCourierTransition,
  canSellerTransition,
  deliveryConfirmationSource,
  isPaymentSettled,
  isValidAdminCorrection,
  makeDedupeKey,
  mapCourierStatus,
  ORDER_STATUSES
} = require('../domain');
const { verifyWebhookSignature } = require('../webhook-security');
const { canAccessOrder, registerOrderRoutes, updateOrderFromVerifiedEvent } = require('../order-routes');

test('courier failures are never classified as delivered', () => {
  assert.equal(mapCourierStatus('UNDELIVERED'), 'Delivery Failed');
  assert.equal(mapCourierStatus('NOT DELIVERED'), 'Delivery Failed');
  assert.equal(mapCourierStatus('Delivery Failed'), 'Delivery Failed');
  assert.equal(mapCourierStatus('DELIVERY SUCCESS'), 'Delivered');
});

test('courier status transitions allow retries but do not regress a delivered order', () => {
  assert.equal(canCourierTransition('Shipped', 'In Transit'), true);
  assert.equal(canCourierTransition('In Transit', 'Out for Delivery'), true);
  assert.equal(canCourierTransition('Out for Delivery', 'Delivered'), true);
  assert.equal(canCourierTransition('Delivery Failed', 'In Transit'), true);
  assert.equal(canCourierTransition('Out for Delivery', 'In Transit'), true);
  assert.equal(canCourierTransition('In Transit', 'In Transit'), false);
  assert.equal(canCourierTransition('Delivered', 'In Transit'), false);
  assert.equal(canCourierTransition('Cancelled', 'Delivered'), false);
});

test('seller order transitions preserve the fulfillment sequence', () => {
  assert.equal(canSellerTransition('New', 'Confirmed'), true);
  assert.equal(canSellerTransition('Confirmed', 'Processing'), true);
  assert.equal(canSellerTransition('Processing', 'Packed'), true);
  assert.equal(canSellerTransition('Packed', 'Shipped'), true);
  assert.equal(canSellerTransition('New', 'Cancelled'), false);
  assert.equal(canSellerTransition('Shipped', 'In Transit'), false);
  assert.equal(canSellerTransition('Shipped', 'Out for Delivery'), false);
  assert.equal(canSellerTransition('Shipped', 'Delivered'), false);
});

test('only captured or paid orders can enter fulfillment', () => {
  assert.equal(isPaymentSettled('Paid'), true);
  assert.equal(isPaymentSettled('Captured'), true);
  assert.equal(isPaymentSettled('Pending'), false);
  assert.equal(isPaymentSettled('Paid (Simulated)'), false);
  assert.equal(isPaymentSettled('Not paid - legacy demo'), false);
});

test('checkout cannot create orders before live payment is configured', async (t) => {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.session = { user: { role: 'customer', customerId: 'customer-1' } };
    next();
  });
  registerOrderRoutes(app, {}, {});

  const server = await new Promise((resolve, reject) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer));
    listeningServer.once('error', reject);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/orders`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      items: [{ productId: 'product-1', quantity: 1 }],
      paymentMethod: 'Simulated Cash on Delivery'
    })
  });
  const result = await response.json();

  assert.equal(response.status, 503);
  assert.match(result.error, /Online payments are not configured/);
});

test('pending sellers cannot process orders', async (t) => {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.session = { user: { role: 'seller', id: 'user-1', sellerId: 'seller-1' } };
    next();
  });
  registerOrderRoutes(app, {
    query: async () => ({ rows: [{ status: 'pending' }] })
  }, {});
  const server = await new Promise((resolve, reject) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer));
    listeningServer.once('error', reject);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/orders/order-1/status`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'Confirmed' })
  });
  const result = await response.json();

  assert.equal(response.status, 403);
  assert.match(result.error, /must be approved and active/);
});

test('seller order access is scoped to the owning seller', () => {
  const order = { sellerId: 'seller-1', customerId: 'customer-1' };
  assert.equal(canAccessOrder({ role: 'seller', sellerId: 'seller-1' }, order), true);
  assert.equal(canAccessOrder({ role: 'seller', sellerId: 'seller-2' }, order), false);
  assert.equal(canAccessOrder({ role: 'customer', customerId: 'customer-1' }, order), true);
  assert.equal(canAccessOrder({ role: 'customer', customerId: 'customer-2' }, order), false);
  assert.equal(canAccessOrder({ role: 'admin' }, order), true);
});

test('only admin overrides or verified courier events can label delivery confirmation', () => {
  assert.equal(deliveryConfirmationSource('Delivered', true), 'courier');
  assert.equal(deliveryConfirmationSource('Delivered', false), 'admin_override');
  assert.equal(deliveryConfirmationSource('In Transit', false), null);
});

test('admin can correct any supported status only with a valid reason', () => {
  ORDER_STATUSES.forEach((status) => {
    assert.equal(isValidAdminCorrection(status, 'Verified correction reason'), true);
  });
  assert.equal(isValidAdminCorrection('Unknown', 'Verified correction reason'), false);
  assert.equal(isValidAdminCorrection('Delivered', 'no'), false);
  assert.equal(isValidAdminCorrection('Delivered', 'x'.repeat(501)), false);
});

test('undated courier events do not require inventing a tracking timestamp', () => {
  assert.equal(makeDedupeKey('order-1', 'In Transit', null, null, 'Moving'), 'order-1|In Transit|||Moving');
});

test('Shiprocket webhook signatures authenticate the exact raw request body', () => {
  const secret = 'test-webhook-secret';
  const body = Buffer.from('{"awb":"123456789","status":"Delivered"}');
  const signature = createHmac('sha256', secret).update(body).digest('hex');
  assert.equal(verifyWebhookSignature(secret, body, `sha256=${signature}`), true);
  assert.equal(verifyWebhookSignature(secret, Buffer.from(`${body} `), `sha256=${signature}`), false);
  assert.equal(verifyWebhookSignature(secret, body, 'not-a-signature'), false);
  assert.equal(verifyWebhookSignature('', body, signature), false);
});

test('only verified Shiprocket events can update canonical courier status', async () => {
  let queryCount = 0;
  const client = {
    query: async (sql, params) => {
      queryCount += 1;
      if (sql.startsWith('SELECT status')) return { rows: [{ status: 'Shipped', payment_status: 'Paid' }] };
      assert.equal(params[0], true);
      assert.equal(params[1], 'Delivered');
      return { rows: [] };
    }
  };
  const order = { id: 'order-1' };
  const manual = await updateOrderFromVerifiedEvent(client, order, {
    source: 'manual', verified: false, status: 'Delivered'
  }, null);
  assert.equal(manual, false);
  assert.equal(queryCount, 0);

  const courier = await updateOrderFromVerifiedEvent(client, order, {
    source: 'shiprocket', verified: true, status: 'Delivered', occurredAt: new Date()
  }, null);
  assert.equal(courier, true);
  assert.equal(queryCount, 2);
});

test('verified courier events do not advance unpaid legacy orders', async () => {
  let queryCount = 0;
  const client = {
    query: async () => {
      queryCount += 1;
      return { rows: [{ status: 'Shipped', payment_status: 'Not paid - legacy demo' }] };
    }
  };
  const applied = await updateOrderFromVerifiedEvent(client, { id: 'legacy-order' }, {
    source: 'shiprocket', verified: true, status: 'Delivered', occurredAt: new Date()
  }, null);

  assert.equal(applied, false);
  assert.equal(queryCount, 1);
});

test('replayed courier status does not reapply the same canonical status', async () => {
  let updateParams;
  const client = {
    query: async (sql, params) => {
      if (sql.startsWith('SELECT status')) return { rows: [{ status: 'In Transit', payment_status: 'Paid' }] };
      updateParams = params;
      return { rows: [] };
    }
  };
  const applied = await updateOrderFromVerifiedEvent(client, { id: 'order-1' }, {
    source: 'shiprocket', verified: true, status: 'In Transit', occurredAt: new Date()
  }, null);
  assert.equal(applied, false);
  assert.equal(updateParams[0], false);
});
