'use strict';

const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const session = require('express-session');
const connectPgSimple = require('connect-pg-simple');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { describeDatabaseError } = require('./db');
const { createAuthRouter, requireAuth } = require('./auth');
const { registerAdminRoutes } = require('./admin-routes');
const { registerOrderRoutes } = require('./order-routes');
const { registerCatalogRoutes } = require('./catalog-routes');
const shiprocket = require('./shiprocket');
const { createNotificationRouter, getFirebaseClientConfig } = require('./notification-routes');
const { createPushNotificationService } = require('./push-notifications');

const ROOT = path.join(__dirname, '..');

function createApp(pool, env = process.env) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 characters.');
  }
  if (/^(replace-this|change-me|example)/i.test(env.SESSION_SECRET)) {
    throw new Error('SESSION_SECRET must be replaced with a private random value.');
  }
  if (env.NODE_ENV === 'production' && env.SESSION_SECURE_COOKIE !== 'true') {
    throw new Error('SESSION_SECURE_COOKIE=true is required in production.');
  }

  const app = express();
  if (env.TRUST_PROXY === 'true') app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use('/api', rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many API requests. Try again later.' }
  }));
  app.use(express.json({
    limit: '1mb',
    verify: (req, res, buffer) => {
      if (req.path.startsWith('/api/webhooks/')) req.rawBody = Buffer.from(buffer);
    }
  }));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/webhooks/')) return next();
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      const origin = req.get('origin');
      const expected = `${req.protocol}://${req.get('host')}`;
      const configuredOrigins = String(env.CORS_ALLOWED_ORIGINS || '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);
      if (origin && origin !== expected && !configuredOrigins.includes(origin)) {
        return res.status(403).json({ error: 'Cross-origin request rejected.' });
      }
    }
    next();
  });

  const PgSession = connectPgSimple(session);
  const sessionMiddleware = session({
    name: 'patolahaat.sid',
    secret: env.SESSION_SECRET,
    store: new PgSession({
      pool,
      tableName: 'user_sessions',
      createTableIfMissing: true,
      pruneSessionInterval: 15 * 60
    }),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: env.SESSION_SECURE_COOKIE === 'true',
      sameSite: 'lax',
      maxAge: 8 * 60 * 60 * 1000
    }
  });
  app.use(sessionMiddleware);
  app.locals.sessionMiddleware = sessionMiddleware;
  app.locals.pushNotifications = createPushNotificationService(pool, env);

  app.get('/api/health', async (req, res, next) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok' });
    } catch (error) {
      next(error);
    }
  });
  app.use('/api/auth', createAuthRouter(pool));
  app.use('/api/notifications', createNotificationRouter(pool, env));
  registerAdminRoutes(app, pool);
  registerCatalogRoutes(app, pool);
  registerOrderRoutes(app, pool, shiprocket, app.locals.pushNotifications);

  app.get('/firebase-messaging-sw.js', (req, res, next) => {
    try {
      const firebase = getFirebaseClientConfig(env);
      if (!firebase.webConfigured) {
        return res.status(503).type('text/plain').send('Firebase web messaging is not configured.');
      }
      const template = fs.readFileSync(path.join(ROOT, 'firebase-messaging-sw.js'), 'utf8');
      const worker = template.replace(
        '__PUBLIC_FIREBASE_CONFIG__',
        () => JSON.stringify(firebase.config)
      );
      res.set('Cache-Control', 'no-store');
      res.type('application/javascript').send(worker);
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/notifications', requireAuth, async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT id, order_id AS "orderId", event_key AS "eventKey", title, message, created_at AS "createdAt", read_at AS "readAt"
         FROM order_notifications WHERE recipient_user_id=$1
         ORDER BY created_at DESC LIMIT 100`,
        [req.session.user.id]
      );
      res.json({ notifications: result.rows });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/notifications/:id/read', requireAuth, async (req, res, next) => {
    try {
      const result = await pool.query(
        'UPDATE order_notifications SET read_at=NOW() WHERE id=$1 AND recipient_user_id=$2 RETURNING id',
        [req.params.id, req.session.user.id]
      );
      if (!result.rowCount) return res.status(404).json({ error: 'Notification not found.' });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'API route not found.' });
    if (req.path === '/server' || req.path.startsWith('/server/') ||
        req.path === '/node_modules' || req.path.startsWith('/node_modules/') ||
        req.path === '/package.json' || req.path === '/package-lock.json') {
      return res.status(404).end();
    }
    next();
  });
  app.use(express.static(ROOT, { dotfiles: 'deny', index: 'index.html' }));

  app.use((error, req, res, next) => {
    console.error('Request failed:', describeDatabaseError(error));
    if (res.headersSent) return next(error);
    const status = error.code === '23505' ? 409 : 500;
    res.status(status).json({
      error: status === 409 ? 'A record with the same unique value already exists.' : 'The request could not be completed.'
    });
  });

  return app;
}

module.exports = { createApp };
