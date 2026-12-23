'use strict';

const express = require('express');
const { requireAuth, requireRole } = require('./auth');

function getFirebaseClientConfig(env = process.env) {
  const config = {
    apiKey: env.FIREBASE_API_KEY || '',
    authDomain: env.FIREBASE_AUTH_DOMAIN || '',
    projectId: env.FIREBASE_PROJECT_ID || '',
    storageBucket: env.FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID || '',
    appId: env.FIREBASE_APP_ID || ''
  };
  const webConfigured = !!(
    config.apiKey && config.projectId && config.messagingSenderId &&
    config.appId && env.FIREBASE_VAPID_KEY
  );
  return {
    config,
    vapidKey: env.FIREBASE_VAPID_KEY || '',
    webConfigured,
    adminConfigured: !!env.GOOGLE_APPLICATION_CREDENTIALS,
    enabled: webConfigured && !!env.GOOGLE_APPLICATION_CREDENTIALS
  };
}

function createNotificationRouter(pool, env = process.env) {
  const router = express.Router();

  router.get('/config', (req, res) => {
    const firebase = getFirebaseClientConfig(env);
    res.json({
      enabled: firebase.enabled,
      webConfigured: firebase.webConfigured,
      adminConfigured: firebase.adminConfigured,
      config: firebase.webConfigured ? firebase.config : null,
      vapidKey: firebase.webConfigured ? firebase.vapidKey : null
    });
  });

  router.post('/devices', requireAuth, requireRole('seller'), async (req, res, next) => {
    const token = String(req.body && req.body.token || '').trim();
    const platform = String(req.body && req.body.platform || 'web').trim().toLowerCase();
    if (token.length < 100 || token.length > 4096 ||
        !['web', 'android', 'ios', 'other'].includes(platform)) {
      return res.status(400).json({ error: 'A valid push token and supported platform are required.' });
    }
    try {
      const result = await pool.query(
        `INSERT INTO push_device_tokens (user_id, token, platform)
         VALUES ($1,$2,$3)
         ON CONFLICT (token) DO UPDATE SET
           user_id=EXCLUDED.user_id, platform=EXCLUDED.platform,
           updated_at=NOW(), last_seen_at=NOW(), revoked_at=NULL
         RETURNING id`,
        [req.session.user.id, token, platform]
      );
      res.status(201).json({ registered: true, deviceId: result.rows[0].id });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/devices', requireAuth, requireRole('seller'), async (req, res, next) => {
    const token = String(req.body && req.body.token || '').trim();
    if (token.length < 100 || token.length > 4096) {
      return res.status(400).json({ error: 'A valid push token is required.' });
    }
    try {
      await pool.query(
        `UPDATE push_device_tokens SET revoked_at=NOW(), updated_at=NOW()
         WHERE user_id=$1 AND token=$2 AND revoked_at IS NULL`,
        [req.session.user.id, token]
      );
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  router.get('/push-history', requireAuth, requireRole('seller'), async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT id, order_id AS "orderId", event_key AS "eventKey", title, message,
          status, created_at AS "createdAt", sent_at AS "sentAt"
         FROM push_notification_history
         WHERE recipient_user_id=$1
         ORDER BY created_at DESC LIMIT 50`,
        [req.session.user.id]
      );
      res.json({ notifications: result.rows });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = { createNotificationRouter, getFirebaseClientConfig };
