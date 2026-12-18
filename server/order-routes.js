'use strict';

const { randomBytes } = require('node:crypto');
const express = require('express');
const {
  COURIERS,
  SELLER_TRACKING_NOTE_STATUS,
  canCourierTransition,
  canSellerTransition,
  deliveryConfirmationSource,
  isValidAdminCorrection,
  makeDedupeKey,
  mapCourierStatus
} = require('./domain');
const { requireAuth, requireRole } = require('./auth');
const { verifyWebhookSignature } = require('./webhook-security');

const ORDER_SELECT = `
  SELECT o.id, o.customer_id AS "customerId", o.seller_id AS "sellerId",
    o.customer_name AS "customerName", o.status, o.subtotal, o.discount, o.shipping, o.total,
    o.commission_rate AS "commissionRate", o.commission_amount AS "commissionAmount",
    o.seller_net AS "sellerNet", o.coupon_code AS "couponCode",
    o.payment_method AS "paymentMethod", o.payment_status AS "paymentStatus",
    o.shipping_address AS "shippingAddress", o.courier_company AS "courierCompany",
    o.tracking_number AS "trackingNumber", o.tracking_url AS "trackingUrl",
    o.shipment_date AS "shipmentDate", o.estimated_delivery_at AS "estimatedDeliveryAt",
    o.delivered_at AS "deliveredAt",
    o.delivery_confirmation_source AS "deliveryConfirmationSource",
    o.created_at AS "createdAt",
    EXISTS (
      SELECT 1 FROM tracking_events e WHERE e.order_id=o.id AND e.status='Delivered'
        AND e.source='shiprocket' AND e.verified=TRUE
    ) AS "hasVerifiedDelivery",
    (o.status='Delivered' AND o.delivery_confirmation_source='admin_override') AS "adminDeliveryOverride",
    s.shop_name AS "sellerName", c.name AS "accountCustomerName",
    COALESCE((
      SELECT json_agg(json_build_object(
        'productId', i.product_id, 'productName', i.product_name, 'image', i.image,
        'price', i.price, 'quantity', i.quantity, 'sellerId', i.seller_id
      ) ORDER BY i.id)
      FROM order_items i WHERE i.order_id = o.id
    ), '[]'::json) AS items,
    COALESCE((
      SELECT json_agg(json_build_object(
        'id', e.id, 'status', e.status, 'description', e.description,
        'location', e.location, 'occurredAt', e.occurred_at,
        'source', e.source, 'verified', e.verified
      ) ORDER BY e.occurred_at, e.id)
      FROM tracking_events e WHERE e.order_id = o.id
    ), '[]'::json) AS "trackingEvents"
  FROM orders o
  JOIN sellers s ON s.id = o.seller_id
  JOIN customers c ON c.id = o.customer_id`;

function isValidDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
}

function currentIndiaDate() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function validHttpsUrl(value) {
  if (!value || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function publicTrackingEvent(orderId, status, description, source, occurredAt, location, verified, eventId) {
  return {
    orderId,
    status,
    description: String(description || '').slice(0, 500),
    source,
    occurredAt,
    location: location ? String(location).slice(0, 180) : null,
    verified: !!verified,
    providerEventId: eventId || null,
    dedupeKey: makeDedupeKey(orderId, status, occurredAt, location, description)
  };
}

async function addTrackingEvent(client, event) {
  const result = await client.query(
    `INSERT INTO tracking_events
       (order_id, status, description, location, occurred_at, source, verified, provider_event_id, dedupe_key)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     ON CONFLICT DO NOTHING RETURNING id`,
    [event.orderId, event.status, event.description, event.location, event.occurredAt,
      event.source, event.verified, event.providerEventId, event.dedupeKey]
  );
  return result.rowCount > 0;
}

async function notifyOrderParticipants(client, order, eventKey, title, message) {
  await client.query(
    `INSERT INTO order_notifications (order_id, recipient_user_id, event_key, title, message)
     SELECT $1, u.id, $2, $3, $4
     FROM users u
     WHERE u.id = $5 OR u.id = $6
     ON CONFLICT (order_id, recipient_user_id, event_key) DO NOTHING`,
    [order.id, eventKey, title, message, order.customer_id, order.seller_id]
  );
}

async function getOrders(pool, user) {
  let where = '';
  let value;
  if (user.role === 'seller') {
    where = 'WHERE o.seller_id = $1';
    value = user.sellerId;
  } else if (user.role === 'customer') {
    where = 'WHERE o.customer_id = $1';
    value = user.customerId;
  }
  const result = await pool.query(`${ORDER_SELECT} ${where} ORDER BY o.created_at DESC`, value ? [value] : []);
  return result.rows;
}

async function getOrder(pool, orderId) {
  const result = await pool.query(`${ORDER_SELECT} WHERE o.id = $1`, [orderId]);
  return result.rows[0] || null;
}

function canAccessOrder(user, order) {
  return user.role === 'admin' ||
    (user.role === 'seller' && user.sellerId === order.sellerId) ||
    (user.role === 'customer' && user.customerId === order.customerId);
}

function registerOrderRoutes(app, pool, shiprocket) {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      const orders = await getOrders(pool, req.session.user);
      res.json({ orders });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireRole('customer'), async (req, res, next) => {
    const items = req.body.items;
    const address = req.body.shippingAddress;
    if (!Array.isArray(items) || !items.length || items.length > 50) {
      return res.status(400).json({ error: 'Add at least one product to the order.' });
    }
    if (!address || !String(address.fullName || '').trim() || !String(address.line1 || '').trim() ||
        !String(address.city || '').trim() || !/^\d{6}$/.test(String(address.pincode || ''))) {
      return res.status(400).json({ error: 'Enter the recipient name and a complete delivery address with a 6-digit PIN code.' });
    }

    const quantities = new Map();
    for (const item of items) {
      const productId = String(item.productId || '');
      const quantity = Number(item.quantity);
      if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        return res.status(400).json({ error: 'Order items contain an invalid product or quantity.' });
      }
      quantities.set(productId, (quantities.get(productId) || 0) + quantity);
    }
    if (Array.from(quantities.values()).some((quantity) => quantity > 20)) {
      return res.status(400).json({ error: 'A product quantity cannot exceed 20.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const productIds = Array.from(quantities.keys());
      const productResult = await client.query(
        'SELECT id, seller_id, name, image, price, stock FROM products WHERE id = ANY($1::text[]) AND active = TRUE FOR UPDATE',
        [productIds]
      );
      if (productResult.rows.length !== productIds.length) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'One or more products are unavailable. Refresh your cart and try again.' });
      }

      const productsBySeller = new Map();
      let subtotal = 0;
      for (const product of productResult.rows) {
        const quantity = quantities.get(product.id);
        if (product.stock < quantity) {
          await client.query('ROLLBACK');
          return res.status(409).json({ error: `Not enough stock is available for ${product.name}.` });
        }
        const lineTotal = Number(product.price) * quantity;
        subtotal += lineTotal;
        if (!productsBySeller.has(product.seller_id)) productsBySeller.set(product.seller_id, []);
        productsBySeller.get(product.seller_id).push({ ...product, quantity, lineTotal });
      }

      let discount = 0;
      const couponCode = String(req.body.couponCode || '').trim().toUpperCase();
      if (couponCode) {
        const couponResult = await client.query(
          `SELECT kind, value, min_order, max_discount
           FROM coupons WHERE code = $1 AND active = TRUE
             AND (expires_at IS NULL OR expires_at >= CURRENT_DATE)`,
          [couponCode]
        );
        const coupon = couponResult.rows[0];
        if (!coupon || subtotal < Number(coupon.min_order)) {
          await client.query('ROLLBACK');
          return res.status(400).json({ error: 'This coupon is not valid for the current order.' });
        }
        discount = coupon.kind === 'percent'
          ? Math.round(subtotal * Number(coupon.value) / 100)
          : Number(coupon.value);
        if (coupon.max_discount !== null) discount = Math.min(discount, Number(coupon.max_discount));
        discount = Math.min(discount, subtotal);
      }

      const shipping = subtotal === 0 ? 0 : (subtotal >= 15000 ? 0 : 250);
      const groups = Array.from(productsBySeller.entries());
      let allocatedDiscount = 0;
      let allocatedShipping = 0;
      const createdIds = [];
      const rate = 5;
      const addressSnapshot = JSON.stringify({
        fullName: String(address.fullName).trim().slice(0, 120),
        phone: String(address.phone || '').slice(0, 40),
        line1: String(address.line1).trim().slice(0, 240),
        city: String(address.city).trim().slice(0, 100),
        state: String(address.state || '').trim().slice(0, 100),
        pincode: String(address.pincode)
      });

      for (let index = 0; index < groups.length; index++) {
        const [sellerId, sellerItems] = groups[index];
        const groupSubtotal = sellerItems.reduce((sum, item) => sum + item.lineTotal, 0);
        const groupDiscount = index === groups.length - 1
          ? discount - allocatedDiscount
          : Math.floor(discount * groupSubtotal / subtotal);
        const groupShipping = index === groups.length - 1
          ? shipping - allocatedShipping
          : Math.floor(shipping * groupSubtotal / subtotal);
        allocatedDiscount += groupDiscount;
        allocatedShipping += groupShipping;
        const total = groupSubtotal - groupDiscount + groupShipping;
        const commission = Math.round(total * rate / 100);
        const orderId = 'ORD-' + Date.now().toString(36).toUpperCase() + '-' + randomBytes(3).toString('hex').toUpperCase();
        await client.query(
          `INSERT INTO orders
             (id, customer_id, seller_id, customer_name, status, subtotal, discount, shipping, total,
              commission_rate, commission_amount, seller_net, coupon_code, payment_method, shipping_address)
           VALUES ($1,$2,$3,$4,'New',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb)`,
          [orderId, req.session.user.customerId, sellerId, addressSnapshot && JSON.parse(addressSnapshot).fullName,
            groupSubtotal, groupDiscount, groupShipping, total, rate, commission, total - commission,
            couponCode, String(req.body.paymentMethod || 'Simulated UPI').slice(0, 80), addressSnapshot]
        );
        for (const item of sellerItems) {
          await client.query(
            `INSERT INTO order_items (order_id, product_id, product_name, image, price, quantity, seller_id)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [orderId, item.id, item.name, item.image, item.price, item.quantity, sellerId]
          );
          await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [item.quantity, item.id]);
        }
        const event = publicTrackingEvent(orderId, 'New', 'Order placed', 'manual', new Date(), null, false, null, orderId);
        await addTrackingEvent(client, event);
        await notifyOrderParticipants(client, { id: orderId, customer_id: req.session.user.customerId, seller_id: sellerId },
          'order-placed', 'New order received', `Order ${orderId} has been placed.`);
        createdIds.push(orderId);
      }
      await client.query('COMMIT');
      const createdOrders = [];
      for (const orderId of createdIds) createdOrders.push(await getOrder(pool, orderId));
      res.status(201).json({ orders: createdOrders });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const order = await getOrder(pool, req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found.' });
      if (!canAccessOrder(req.session.user, order)) return res.status(403).json({ error: 'This order is not available to your account.' });
      res.json({ order });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id/audit', requireRole('admin'), async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT a.id, a.action, a.actor_user_id AS "actorId",
          a.old_status AS "oldStatus", a.new_status AS "newStatus",
          a.reason, a.created_at AS "createdAt", u.name AS "actorName"
         FROM order_audit a JOIN users u ON u.id=a.actor_user_id
         WHERE a.order_id=$1 ORDER BY a.created_at DESC`,
        [req.params.id]
      );
      res.json({ audit: result.rows });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id/cases', async (req, res, next) => {
    try {
      const order = await getOrder(pool, req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found.' });
      if (!canAccessOrder(req.session.user, order)) return res.status(403).json({ error: 'This order is not available to your account.' });
      const result = await pool.query(
        `SELECT c.id, c.subject, c.description, c.status, c.resolution_note AS "resolutionNote",
          c.created_at AS "createdAt", c.resolved_at AS "resolvedAt", opened.name AS "openedByName",
          resolved.name AS "resolvedByName"
         FROM order_cases c JOIN users opened ON opened.id=c.opened_by_user_id
         LEFT JOIN users resolved ON resolved.id=c.resolved_by_user_id
         WHERE c.order_id=$1 ORDER BY c.created_at DESC`,
        [order.id]
      );
      res.json({ cases: result.rows });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/cases', requireRole('customer', 'seller'), async (req, res, next) => {
    const subject = String(req.body.subject || '').trim();
    const description = String(req.body.description || '').trim();
    if (subject.length < 4 || subject.length > 160 || description.length < 10 || description.length > 2000) {
      return res.status(400).json({ error: 'Enter a clear subject and at least 10 characters describing the issue.' });
    }
    try {
      const order = await getOrder(pool, req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found.' });
      if (!canAccessOrder(req.session.user, order)) return res.status(403).json({ error: 'This order is not available to your account.' });
      const result = await pool.query(
        `INSERT INTO order_cases (order_id, opened_by_user_id, subject, description)
         VALUES ($1,$2,$3,$4) RETURNING id, subject, description, status, created_at AS "createdAt"`,
        [order.id, req.session.user.id, subject, description]
      );
      await pool.query(
        `INSERT INTO order_notifications (order_id, recipient_user_id, event_key, title, message)
         SELECT $1, id, $2, 'Order support case opened', $3 FROM users WHERE role='admin'
         ON CONFLICT (order_id, recipient_user_id, event_key) DO NOTHING`,
        [order.id, `case-${result.rows[0].id}`, `Support case for order ${order.id}: ${subject}`]
      );
      res.status(201).json({ supportCase: result.rows[0] });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id/cases/:caseId', requireRole('admin'), async (req, res, next) => {
    const resolution = String(req.body.resolutionNote || '').trim();
    if (resolution.length < 5 || resolution.length > 2000) {
      return res.status(400).json({ error: 'Enter a resolution note of at least 5 characters.' });
    }
    try {
      const result = await pool.query(
        `UPDATE order_cases SET status='resolved', resolution_note=$1,
          resolved_by_user_id=$2, resolved_at=NOW()
         WHERE id=$3 AND order_id=$4 AND status='open'
         RETURNING id, status, resolution_note AS "resolutionNote", resolved_at AS "resolvedAt"`,
        [resolution, req.session.user.id, req.params.caseId, req.params.id]
      );
      if (!result.rowCount) return res.status(404).json({ error: 'Open support case not found.' });
      res.json({ supportCase: result.rows[0] });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id/status', requireRole('seller'), async (req, res, next) => {
    const status = String(req.body.status || '');
    const reason = String(req.body.reason || '').trim();
    const user = req.session.user;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [req.params.id]);
      const order = result.rows[0];
      if (!order || order.seller_id !== user.sellerId) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Order not found for this seller.' });
      }
      if (!canSellerTransition(order.status, status)) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: `The seller cannot change an order from ${order.status} to ${status}.` });
      }
      await client.query(
        `UPDATE orders SET status=$1,
          delivery_confirmation_source=CASE WHEN $1='Delivered' THEN delivery_confirmation_source ELSE NULL END,
          updated_at=NOW()
         WHERE id=$2`,
        [status, order.id]
      );
      await client.query(
        'INSERT INTO order_audit (order_id, actor_user_id, action, old_status, new_status, reason) VALUES ($1,$2,$3,$4,$5,$6)',
        [order.id, user.id, 'seller_status', order.status, status, reason || `Seller changed status to ${status}.`]
      );
      const event = publicTrackingEvent(order.id, status, reason || `Seller updated the order to ${status}.`,
        'manual', new Date(), null, false, null, order.id);
      await addTrackingEvent(client, event);
      await notifyOrderParticipants(client, order, `status-${status.toLowerCase().replace(/ /g, '-')}`,
        `Order ${status}`, `Order ${order.id} is now ${status}.`);
      await client.query('COMMIT');
      res.json({ order: await getOrder(pool, order.id) });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  });

  router.post('/:id/shipping', requireRole('seller'), async (req, res, next) => {
    const courier = String(req.body.courierCompany || '').trim();
    const trackingNumber = String(req.body.trackingNumber || '').trim();
    const shipmentDate = String(req.body.shipmentDate || '');
    const trackingUrl = req.body.trackingUrl ? validHttpsUrl(String(req.body.trackingUrl).trim()) : null;
    if (!(COURIERS.includes(courier) || (courier === 'Other' && String(req.body.otherCourier || '').trim()))) {
      return res.status(400).json({ error: 'Select a supported courier company or enter the name for Other.' });
    }
    if (!/^[A-Za-z0-9][A-Za-z0-9-]{2,63}$/.test(trackingNumber)) {
      return res.status(400).json({ error: 'Enter a valid tracking / AWB number (3–64 letters, numbers or hyphens).' });
    }
    if (!isValidDate(shipmentDate) || shipmentDate > currentIndiaDate()) {
      return res.status(400).json({ error: 'Enter a valid shipment date that is not in the future.' });
    }
    if (req.body.trackingUrl && !trackingUrl) {
      return res.status(400).json({ error: 'Tracking URL must be a valid HTTPS address.' });
    }

    const courierCompany = courier === 'Other' ? String(req.body.otherCourier).trim().slice(0, 100) : courier;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [req.params.id]);
      const order = result.rows[0];
      if (!order || order.seller_id !== req.session.user.sellerId) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Order not found for this seller.' });
      }
      if (order.status !== 'Packed') {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Mark this order as Packed before confirming shipment.' });
      }
      await client.query(
        `UPDATE orders SET status='Shipped', delivery_confirmation_source=NULL,
          courier_company=$1, tracking_number=$2,
          tracking_url=$3, shipment_date=$4, tracking_source='manual', updated_at=NOW()
         WHERE id=$5`,
        [courierCompany, trackingNumber, trackingUrl, shipmentDate, order.id]
      );
      const event = publicTrackingEvent(order.id, 'Shipped', `Dispatched with ${courierCompany}.`,
        'manual', new Date(), null, false, null, order.id);
      await addTrackingEvent(client, event);
      await client.query(
        'INSERT INTO order_audit (order_id, actor_user_id, action, old_status, new_status, reason) VALUES ($1,$2,$3,$4,$5,$6)',
        [order.id, req.session.user.id, 'seller_ship', order.status, 'Shipped', `AWB ${trackingNumber}`]
      );
      await notifyOrderParticipants(client, order, 'status-shipped', 'Order shipped', `Order ${order.id} has been shipped with ${courierCompany}.`);
      await client.query('COMMIT');
      res.json({ order: await getOrder(pool, order.id) });
    } catch (error) {
      await client.query('ROLLBACK');
      if (error.code === '23505') return res.status(409).json({ error: 'This courier and AWB number are already attached to another order.' });
      next(error);
    } finally {
      client.release();
    }
  });

  router.post('/:id/tracking-events', requireRole('seller'), async (req, res, next) => {
    const description = String(req.body.description || '').trim();
    if (description.length < 3 || description.length > 500) {
      return res.status(400).json({ error: 'Enter a short seller tracking note (3–500 characters).' });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [req.params.id]);
      const order = result.rows[0];
      if (!order || order.seller_id !== req.session.user.sellerId) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Order not found for this seller.' });
      }
      if (!order.tracking_number || !['Shipped', 'In Transit', 'Out for Delivery', 'Delivery Failed'].includes(order.status)) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Manual tracking updates are available only after shipment.' });
      }
      const event = publicTrackingEvent(order.id, SELLER_TRACKING_NOTE_STATUS, description, 'manual', new Date(),
        null, false, null, order.id);
      const inserted = await addTrackingEvent(client, event);
      if (!inserted) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'This tracking update has already been recorded.' });
      }
      await notifyOrderParticipants(client, order, `seller-note-${event.dedupeKey}`,
        'Seller tracking note', `Order ${order.id}: ${description}`);
      await client.query('COMMIT');
      res.json({ order: await getOrder(pool, order.id) });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  });

  router.post('/:id/tracking/refresh', async (req, res, next) => {
    try {
      const order = await getOrder(pool, req.params.id);
      if (!order) return res.status(404).json({ error: 'Order not found.' });
      if (!canAccessOrder(req.session.user, order)) return res.status(403).json({ error: 'This order is not available to your account.' });
      if (!order.trackingNumber) return res.status(409).json({ error: 'This order does not have a tracking number yet.' });
      if (!shiprocket.isConfigured()) {
        return res.status(503).json({ error: 'Live courier tracking is not configured. Manual tracking and the seller-provided courier link remain available.' });
      }
      const update = await shiprocket.fetchTracking(order.trackingNumber);
      const status = mapCourierStatus(update.status);
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        let changed = false;
        update.activities.sort((a, b) => new Date(a.occurredAt) - new Date(b.occurredAt));
        for (const activity of update.activities) {
          const activityStatus = mapCourierStatus(activity.status);
          if (!activityStatus) continue;
          const occurredAt = new Date(activity.occurredAt);
          if (Number.isNaN(occurredAt.getTime())) continue;
          const event = publicTrackingEvent(order.id, activityStatus, activity.description,
            'shiprocket', occurredAt, activity.location, true,
            activity.id ? `${order.id}:${activity.id}` : null);
          const inserted = await addTrackingEvent(client, event);
          if (inserted) {
            changed = true;
            const applied = await updateOrderFromVerifiedEvent(client, order, event, update.estimatedDeliveryAt);
            if (applied) {
              await notifyOrderParticipants(client, order, `status-${activityStatus.toLowerCase().replace(/ /g, '-')}`,
                `Delivery update: ${activityStatus}`, `Order ${order.id} is ${activityStatus}.`);
            }
          }
        }
        const statusOccurredAt = update.occurredAt ? new Date(update.occurredAt) : null;
        if (!update.activities.length && status &&
            (!statusOccurredAt || !Number.isNaN(statusOccurredAt.getTime()))) {
          const event = publicTrackingEvent(order.id, status, update.description || status,
            'shiprocket', statusOccurredAt, update.location, true,
            update.eventId, order.id);
          changed = await addTrackingEvent(client, event);
          if (changed) {
            const applied = await updateOrderFromVerifiedEvent(client, order, event, update.estimatedDeliveryAt);
            if (applied) {
              await notifyOrderParticipants(client, order, `status-${status.toLowerCase().replace(/ /g, '-')}`,
                `Delivery update: ${status}`, `Order ${order.id} is ${status}.`);
            }
          }
        }
        await client.query('COMMIT');
        res.json({ order: await getOrder(pool, order.id), changed });
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id/admin-status', requireRole('admin'), async (req, res, next) => {
    const nextStatus = String(req.body.status || '');
    const reason = String(req.body.reason || '').trim();
    if (!isValidAdminCorrection(nextStatus, reason)) {
      return res.status(400).json({ error: 'Choose a valid order status and provide an audit reason of at least 5 characters.' });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [req.params.id]);
      const order = result.rows[0];
      if (!order) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Order not found.' });
      }
      let verifiedDelivery = false;
      if (nextStatus === 'Delivered') {
        const verified = await client.query(
          `SELECT EXISTS (
             SELECT 1 FROM tracking_events WHERE order_id=$1 AND status='Delivered'
               AND source='shiprocket' AND verified=TRUE
           ) AS verified`,
          [order.id]
        );
        verifiedDelivery = verified.rows[0].verified;
      }
      const action = nextStatus === 'Delivered' && !verifiedDelivery
        ? 'admin_delivery_override'
        : 'admin_status_correction';
      const deliverySource = deliveryConfirmationSource(nextStatus, verifiedDelivery);
      const correctionDescription = action === 'admin_delivery_override'
        ? `Admin delivery override: ${reason}`
        : `Admin status correction: ${reason}`;
      await client.query(
        `UPDATE orders SET status=$1,
          delivery_confirmation_source=CASE WHEN $1='Delivered' THEN $2 ELSE NULL END,
          updated_at=NOW()
         WHERE id=$3`,
        [nextStatus, deliverySource, order.id]
      );
      await client.query(
        'INSERT INTO order_audit (order_id, actor_user_id, action, old_status, new_status, reason) VALUES ($1,$2,$3,$4,$5,$6)',
        [order.id, req.session.user.id, action, order.status, nextStatus, reason]
      );
      await addTrackingEvent(client, publicTrackingEvent(order.id, nextStatus,
        correctionDescription, 'admin', new Date(), null, false, null));
      await client.query('COMMIT');
      res.json({ order: await getOrder(pool, order.id) });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  });

  router.get('/admin/monitoring', requireRole('admin'), async (req, res, next) => {
    try {
      const result = await pool.query(
        `${ORDER_SELECT}
         WHERE o.status IN ('Delivery Failed', 'Shipped', 'In Transit', 'Out for Delivery')
           AND (o.status = 'Delivery Failed'
             OR (o.estimated_delivery_at IS NOT NULL AND o.estimated_delivery_at < NOW())
             OR (o.estimated_delivery_at IS NULL AND o.shipment_date < CURRENT_DATE - INTERVAL '7 days'))
         ORDER BY o.updated_at ASC`
      );
      res.json({ orders: result.rows });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/orders', router);

  app.post('/api/webhooks/shiprocket', async (req, res, next) => {
    const secret = process.env.SHIPROCKET_WEBHOOK_SECRET;
    const signature = req.get('x-shiprocket-signature');
    if (!verifyWebhookSignature(secret, req.rawBody, signature)) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }
    const payload = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : null;
    if (!payload) return res.status(400).json({ error: 'Webhook payload must be a JSON object.' });
    const awb = String(payload.awb || payload.tracking_number || '').trim();
    const rawStatus = payload.current_status || payload.status || payload.activity;
    const status = mapCourierStatus(rawStatus);
    if (!/^[A-Za-z0-9][A-Za-z0-9-]{2,63}$/.test(awb) || !status) {
      return res.status(400).json({ error: 'Webhook payload must include a valid AWB and a supported courier status.' });
    }

    const eventId = String(payload.event_id || payload.id || '').trim().slice(0, 256);
    const rawOccurredAt = payload.occurred_at || payload.event_date || payload.timestamp;
    const occurredAt = rawOccurredAt ? new Date(rawOccurredAt) : null;
    if (occurredAt && Number.isNaN(occurredAt.getTime())) return res.status(400).json({ error: 'Webhook event timestamp is invalid.' });
    const client = await pool.connect();
    const eventKey = eventId || `${awb}|${status}|${occurredAt ? occurredAt.toISOString() : ''}|${String(payload.location || '')}`;
    try {
      await client.query('BEGIN');
      const stored = await client.query(
        `INSERT INTO webhook_events (provider, event_key, payload)
         VALUES ('shiprocket',$1,$2::jsonb)
         ON CONFLICT DO NOTHING RETURNING event_key`,
        [eventKey, JSON.stringify(payload)]
      );
      if (!stored.rowCount) {
        await client.query('COMMIT');
        return res.status(202).json({ received: true, duplicate: true });
      }
      const courierName = String(payload.courier_name || payload.courier_company || '').trim().slice(0, 100);
      const orderResult = await client.query(
        `SELECT * FROM orders
         WHERE tracking_number=$1
           AND ($2::text IS NULL OR LOWER(courier_company)=LOWER($2))
         ORDER BY id LIMIT 2 FOR UPDATE`,
        [awb, courierName || null]
      );
      const order = orderResult.rows.length === 1 ? orderResult.rows[0] : null;
      if (!order) {
        const processingError = orderResult.rows.length > 1
          ? 'AWB matches multiple orders; courier company is required'
          : 'No order found for AWB';
        await client.query(
          `UPDATE webhook_events SET processing_error=$2, processed_at=NOW()
           WHERE provider='shiprocket' AND event_key=$1`,
          [eventKey, processingError]
        );
        await client.query('COMMIT');
        return res.status(202).json({ received: true, matched: false });
      }
      const event = publicTrackingEvent(order.id, status, payload.description || rawStatus,
        'shiprocket', occurredAt, payload.location || null, true, eventId ? `${order.id}:${eventId}` : null);
      const inserted = await addTrackingEvent(client, event);
      if (inserted) {
        const applied = await updateOrderFromVerifiedEvent(client, order, event, payload.estimated_delivery_at || payload.etd);
        if (applied) {
          await notifyOrderParticipants(client, order, `status-${status.toLowerCase().replace(/ /g, '-')}`,
            `Delivery update: ${status}`, `Order ${order.id} is ${status}.`);
        }
      }
      await client.query(
        `UPDATE webhook_events SET processed_at=NOW()
         WHERE provider='shiprocket' AND event_key=$1`,
        [eventKey]
      );
      await client.query('COMMIT');
      res.status(202).json({ received: true, matched: true });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  });
}

async function updateOrderFromVerifiedEvent(client, order, event, estimatedDeliveryAt) {
  if (event.source !== 'shiprocket' || event.verified !== true) return false;
  const result = await client.query('SELECT status FROM orders WHERE id=$1 FOR UPDATE', [order.id]);
  const currentStatus = result.rows[0] && result.rows[0].status;
  const canApplyStatus = currentStatus && canCourierTransition(currentStatus, event.status);
  await client.query(
    `UPDATE orders SET
      status=CASE WHEN $1 THEN $2 ELSE status END,
      delivery_confirmation_source=CASE
        WHEN $1 AND $2='Delivered' THEN 'courier'
        WHEN $1 THEN NULL
        ELSE delivery_confirmation_source
      END,
      tracking_source=CASE WHEN $1 THEN 'shiprocket' ELSE tracking_source END,
      delivered_at=CASE WHEN $1 AND $2='Delivered' THEN $3 ELSE delivered_at END,
      estimated_delivery_at=COALESCE($4, estimated_delivery_at),
      updated_at=CASE WHEN $1 OR $4 IS NOT NULL THEN NOW() ELSE updated_at END
     WHERE id=$5`,
    [canApplyStatus, event.status, canApplyStatus && event.status === 'Delivered' ? event.occurredAt : null,
      estimatedDeliveryAt && !Number.isNaN(new Date(estimatedDeliveryAt).getTime()) ? new Date(estimatedDeliveryAt) : null,
      order.id]
  );
  return !!canApplyStatus;
}

module.exports = {
  registerOrderRoutes,
  getOrder,
  getOrders,
  canAccessOrder,
  addTrackingEvent,
  publicTrackingEvent,
  updateOrderFromVerifiedEvent
};
