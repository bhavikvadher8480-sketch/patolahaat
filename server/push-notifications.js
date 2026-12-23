'use strict';

const { applicationDefault, getApps, initializeApp } = require('firebase-admin/app');
const { getMessaging } = require('firebase-admin/messaging');

function createPushNotificationService(pool, env = process.env) {
  let messaging;

  function getMessagingClient() {
    if (!env.GOOGLE_APPLICATION_CREDENTIALS) return null;
    if (!messaging) {
      const name = 'patolahaat-push-notifications';
      const existing = getApps().find((app) => app.name === name);
      const app = existing || initializeApp({
        credential: applicationDefault(),
        projectId: env.FIREBASE_PROJECT_ID
      }, name);
      messaging = getMessaging(app);
    }
    return messaging;
  }

  async function setDeliveryStatus(id, status, errorCode, providerMessageId) {
    await pool.query(
      `UPDATE push_notification_history
       SET status=$2, error_code=$3, provider_message_id=$4,
         sent_at=CASE WHEN $2 IN ('sent', 'partial') THEN NOW() ELSE sent_at END
       WHERE id=$1`,
      [id, status, errorCode || null, providerMessageId || null]
    );
  }

  async function sendOrderSold(notification) {
    let client;
    try {
      client = getMessagingClient();
    } catch (error) {
      await setDeliveryStatus(
        notification.id,
        'failed',
        error.code || 'firebase_admin_initialization_failed',
        null
      );
      return { status: 'failed' };
    }
    if (!client || !env.FIREBASE_PROJECT_ID) {
      await setDeliveryStatus(notification.id, 'pending_config', 'firebase_admin_not_configured', null);
      return { status: 'pending_config' };
    }

    const result = await pool.query(
      `SELECT token FROM push_device_tokens
       WHERE user_id=$1 AND revoked_at IS NULL
       ORDER BY last_seen_at DESC LIMIT 500`,
      [notification.recipientUserId]
    );
    if (!result.rows.length) {
      await setDeliveryStatus(notification.id, 'no_devices', null, null);
      return { status: 'no_devices' };
    }

    const tokens = result.rows.map((row) => row.token);
    let response;
    try {
      response = await client.sendEachForMulticast({
        tokens,
        data: {
          type: 'product-sold',
          title: notification.title,
          body: notification.message,
          orderId: notification.orderId,
          notificationId: String(notification.id),
          url: '/#!/seller-dashboard/orders/' + encodeURIComponent(notification.orderId)
        },
        webpush: { headers: { Urgency: 'high' } }
      });
    } catch (error) {
      await setDeliveryStatus(notification.id, 'failed', error.code || 'fcm_delivery_failed', null);
      return { status: 'failed' };
    }
    const invalidTokens = [];
    response.responses.forEach((item, index) => {
      if (!item.success && item.error &&
          ['messaging/invalid-registration-token', 'messaging/registration-token-not-registered']
            .includes(item.error.code)) {
        invalidTokens.push(tokens[index]);
      }
    });
    if (invalidTokens.length) {
      await pool.query(
        `UPDATE push_device_tokens SET revoked_at=NOW(), updated_at=NOW()
         WHERE token=ANY($1::text[])`,
        [invalidTokens]
      );
    }

    const status = response.successCount === tokens.length ? 'sent'
      : response.successCount ? 'partial' : 'failed';
    const firstError = response.responses.find((item) => !item.success && item.error);
    const firstSuccess = response.responses.find((item) => item.success);
    await setDeliveryStatus(
      notification.id,
      status,
      firstError && firstError.error.code,
      firstSuccess && firstSuccess.messageId
    );
    return { status, successCount: response.successCount, failureCount: response.failureCount };
  }

  return { sendOrderSold };
}

module.exports = { createPushNotificationService };
