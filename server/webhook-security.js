'use strict';

const { createHmac, timingSafeEqual } = require('node:crypto');

function verifyWebhookSignature(secret, rawBody, signature) {
  if (!secret || !Buffer.isBuffer(rawBody) || !signature) return false;
  const supplied = String(signature).trim().replace(/^sha256=/i, '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(supplied)) return false;

  const expected = createHmac('sha256', secret).update(rawBody).digest();
  const provided = Buffer.from(supplied, 'hex');
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

module.exports = { verifyWebhookSignature };
