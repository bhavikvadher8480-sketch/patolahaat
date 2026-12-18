'use strict';

const API_BASE = process.env.SHIPROCKET_API_BASE_URL || 'https://apiv2.shiprocket.in/v1/external';
let cachedToken = '';
let tokenExpiresAt = 0;

function isConfigured() {
  return !!(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);
}

async function requestJson(url, options) {
  const response = await fetch(url, Object.assign({
    signal: AbortSignal.timeout(15000),
    headers: { 'content-type': 'application/json' }
  }, options || {}));
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload.message || payload.error || `Courier API returned HTTP ${response.status}.`;
    throw new Error(String(message).slice(0, 240));
  }
  return payload;
}

async function accessToken() {
  if (cachedToken && tokenExpiresAt > Date.now() + 60000) return cachedToken;
  const payload = await requestJson(`${API_BASE}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({
      email: process.env.SHIPROCKET_EMAIL,
      password: process.env.SHIPROCKET_PASSWORD
    })
  });
  if (!payload.token) throw new Error('Courier authentication response did not include an access token.');
  cachedToken = payload.token;
  tokenExpiresAt = Date.now() + 9 * 24 * 60 * 60 * 1000;
  return cachedToken;
}

async function fetchTracking(awb) {
  if (!isConfigured()) throw new Error('Shiprocket credentials are not configured.');
  const token = await accessToken();
  const payload = await requestJson(`${API_BASE}/courier/track/awb/${encodeURIComponent(awb)}`, {
    headers: { authorization: `Bearer ${token}` }
  });
  const result = Array.isArray(payload) ? payload[0] : payload;
  const data = result && (result.tracking_data || result.data || result);
  if (!data) throw new Error('Courier tracking response did not contain tracking data.');

  const activities = Array.isArray(data.shipment_track_activities)
    ? data.shipment_track_activities.map((activity) => ({
      id: activity.id || activity.activity_id || null,
      status: activity.status || activity.activity || activity.current_status,
      description: activity.activity || activity.status || '',
      location: activity.location || null,
      occurredAt: activity.date || activity.event_date
    })).filter((event) => event.status && event.occurredAt)
    : [];
  const latest = Array.isArray(data.shipment_track) ? data.shipment_track[0] : null;
  const currentStatus = data.shipment_status || data.track_status ||
    (latest && (latest.current_status || latest.status)) || null;

  return {
    status: currentStatus,
    description: latest && latest.current_status || data.track_status || currentStatus,
    location: latest && (latest.current_location || latest.location) || null,
    occurredAt: latest && (latest.date || latest.event_date) || null,
    eventId: data.shipment_id ? `shipment-${data.shipment_id}-${currentStatus || 'current'}` : null,
    estimatedDeliveryAt: data.etd || data.estimated_delivery_date || null,
    activities
  };
}

module.exports = { isConfigured, fetchTracking };
