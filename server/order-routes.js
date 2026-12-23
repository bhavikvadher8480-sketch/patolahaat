'use strict';

const express = require('express');
const { randomUUID, createHmac, timingSafeEqual } = require('node:crypto');
const {
  COURIERS,
  SELLER_TRACKING_NOTE_STATUS,
  canCourierTransition,
  canSellerTransition,
  deliveryConfirmationSource,
  isPaymentSettled,
  isValidAdminCorrection,
  makeDedupeKey,
  mapCourierStatus
} = require('./domain');
const { requireAuth, requireRole, requireApprovedSeller } = require('./auth');
const { verifyWebhookSignature } = require('./webhook-security');

const ORDER_SELECT = `
  SELECT o.id, o.customer_id AS "customerId", o.seller_id AS "sellerId",
    o.parent_order_id AS "parentOrderId", o.payment_reference AS "paymentReference",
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
  return result.rows.map((order) => sanitizeOrderForUser(order, user));
}

async function getOrder(pool, orderId, user) {
  const result = await pool.query(`${ORDER_SELECT} WHERE o.id = $1`, [orderId]);
  const order = result.rows[0] || null;
  return user ? sanitizeOrderForUser(order, user) : order;
}

function sanitizeOrderForUser(order, user) {
  if (!order || user.role !== 'seller') return order;
  return Object.assign({}, order, {
    customerName: null,
    accountCustomerName: null,
    shippingAddress: null
  });
}

function canAccessOrder(user, order) {
  return user.role === 'admin' ||
    (user.role === 'seller' && user.sellerId === order.sellerId) ||
    (user.role === 'customer' && user.customerId === order.customerId);
}

function registerOrderRoutes(app, pool, shiprocket, pushNotifications) {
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
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    const address = req.body.shippingAddress && typeof req.body.shippingAddress === 'object'
      ? req.body.shippingAddress : null;
    if (address && address.pincode && !address.postcode) address.postcode = address.pincode;
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return res.status(503).json({
        error: 'Online payments are not configured. No order has been placed; configure the approved payment gateway first.'
      });
    }
    if (!items.length || items.length > 50) {
      return res.status(400).json({ error: 'The cart must contain between 1 and 50 products.' });
    }
    if (!address || String(address.line1 || '').trim().length < 5 ||
        String(address.city || '').trim().length < 2 ||
        String(address.postcode || '').trim().length < 5) {
      return res.status(400).json({ error: 'Enter a complete shipping address.' });
    }

    const idempotencyKey = String(req.get('idempotency-key') || '').trim().slice(0, 128);
    if (!idempotencyKey) return res.status(400).json({ error: 'An Idempotency-Key header is required for checkout.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const existing = await client.query(
        'SELECT id, payment_reference FROM orders WHERE idempotency_key=$1 LIMIT 1',
        [idempotencyKey]
      );
      if (existing.rows.length) {
        await client.query('COMMIT');
        const existingOrders = await pool.query(
          `${ORDER_SELECT} WHERE o.idempotency_key=$1 ORDER BY o.created_at DESC`,
          [idempotencyKey]
        );
        return res.status(200).json({
          orders: existingOrders.rows,
          paymentReference: existing.rows[0].payment_reference,
          duplicate: true
        });
      }

      const sellerGroups = new Map();
      let subtotalPaise = 0;
      for (const requested of items) {
        const productId = String(requested.productId || '').trim();
        const quantity = Number.parseInt(requested.quantity, 10);
        if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
          await client.query('ROLLBACK');
          return res.status(400).json({ error: 'Each cart item must have a valid product and quantity.' });
        }
        const productResult = await client.query(
          `SELECT p.*, s.status AS seller_status
           FROM products p JOIN sellers s ON s.id=p.seller_id
           WHERE p.id=$1 AND p.active=TRUE AND p.status='approved' AND s.status='approved'
           FOR UPDATE`,
          [productId]
        );
        const product = productResult.rows[0];
        if (!product) {
          await client.query('ROLLBACK');
          return res.status(404).json({ error: 'One or more cart products are unavailable.' });
        }
        if (product.stock < quantity) {
          await client.query('ROLLBACK');
          return res.status(409).json({ error: `${product.name} has insufficient stock.` });
        }
        const unitPaise = Math.round(Number(product.discount_price || product.price) * 100);
        subtotalPaise += unitPaise * quantity;
        if (!sellerGroups.has(product.seller_id)) sellerGroups.set(product.seller_id, []);
        sellerGroups.get(product.seller_id).push({
          product, quantity, unitPaise
        });
      }

      const commissionRate = Math.max(0, Math.min(100, Number(process.env.PLATFORM_COMMISSION_PERCENT || 10)));
      let discountPaise = 0;
      let couponCode = '';
      const requestedCoupon = String(req.body.couponCode || '').trim().toUpperCase();
      if (requestedCoupon) {
        const couponResult = await client.query(
          `SELECT code, kind, value, min_order, max_discount, expires_at
           FROM coupons WHERE code=$1 AND active=TRUE
             AND (expires_at IS NULL OR expires_at >= CURRENT_DATE)`,
          [requestedCoupon]
        );
        const coupon = couponResult.rows[0];
        if (!coupon || subtotalPaise < Math.round(Number(coupon.min_order) * 100)) {
          await client.query('ROLLBACK');
          return res.status(400).json({ error: 'The coupon is invalid, expired, or does not meet the minimum order value.' });
        }
        if (coupon.kind === 'percent') {
          discountPaise = Math.round(subtotalPaise * Number(coupon.value) / 100);
          if (coupon.max_discount != null) {
            discountPaise = Math.min(discountPaise, Math.round(Number(coupon.max_discount) * 100));
          }
        } else {
          discountPaise = Math.round(Number(coupon.value) * 100);
        }
        discountPaise = Math.min(discountPaise, subtotalPaise);
        couponCode = coupon.code;
      }
      const shippingPaise = subtotalPaise - discountPaise >= 1500000 ? 0 : 25000;
      const totalPaise = subtotalPaise - discountPaise + shippingPaise;
      const parentId = randomUUID();
      const createdOrders = [];
      let sellerIndex = 0;
      let groupDiscountAllocated = 0;
      for (const [sellerId, group] of sellerGroups.entries()) {
        const orderId = sellerIndex === 0 ? parentId : randomUUID();
        const subSubtotalPaise = group.reduce((sum, entry) => sum + entry.unitPaise * entry.quantity, 0);
        const subShippingPaise = sellerIndex === 0 ? shippingPaise : 0;
        const subDiscountPaise = discountPaise
          ? (sellerIndex === sellerGroups.size - 1
            ? discountPaise - groupDiscountAllocated
            : Math.round(discountPaise * subSubtotalPaise / subtotalPaise))
          : 0;
        groupDiscountAllocated += subDiscountPaise;
        const subTotalPaise = subSubtotalPaise - subDiscountPaise + subShippingPaise;
        const commissionPaise = Math.round(subSubtotalPaise * commissionRate / 100);
        const sellerNetPaise = subSubtotalPaise - commissionPaise;
        const result = await client.query(
          `INSERT INTO orders
             (id, customer_id, seller_id, customer_name, status, subtotal, discount, shipping, total,
              commission_rate, commission_amount, seller_net, coupon_code, payment_method,
              payment_status, shipping_address, parent_order_id, payment_reference,
              payment_provider, idempotency_key, seller_payout_status,
              seller_net_paise, commission_amount_paise, subtotal_paise, shipping_paise, total_paise)
              SELECT $1,$2,$3,c.name,'New',$14/100.0,$18/100.0,$4/100.0,$5/100.0,$6,$7/100.0,$8/100.0,$19,'Razorpay',
             'Pending',$9::jsonb,$10,$11,'razorpay',$17,'Pending',
             $12,$13,$14,$15,$16
           FROM customers c WHERE c.id=$2
           RETURNING id`,
          [orderId, req.session.user.customerId, sellerId, subShippingPaise, subTotalPaise,
          commissionRate, commissionPaise, sellerNetPaise, JSON.stringify(address),
            sellerIndex === 0 ? null : parentId, null,
            sellerNetPaise, commissionPaise, subSubtotalPaise, subShippingPaise, subTotalPaise,
          idempotencyKey, subDiscountPaise, couponCode]
        );
        if (!result.rowCount) throw new Error('Customer profile is unavailable.');

        for (const entry of group) {
          await client.query(
            `INSERT INTO order_items (order_id, product_id, product_name, image, price, quantity, seller_id)
             VALUES ($1,$2,$3,$4,$5/100.0,$6,$7)`,
            [orderId, entry.product.id, entry.product.name, entry.product.image,
              entry.unitPaise, entry.quantity, sellerId]
          );
          await client.query(
            'UPDATE products SET stock=stock-$1, updated_at=NOW() WHERE id=$2',
            [entry.quantity, entry.product.id]
          );
        }
        createdOrders.push(orderId);
        sellerIndex += 1;
      }

      const basic = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const gatewayResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: { 'authorization': `Basic ${basic}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          amount: totalPaise,
          currency: 'INR',
          receipt: parentId,
          idempotency_key: idempotencyKey,
          notes: { parentOrderId: parentId }
        })
      });
      const gatewayData = await gatewayResponse.json();
      if (!gatewayResponse.ok || !gatewayData.id) {
        await client.query('ROLLBACK');
        return res.status(502).json({ error: 'The payment provider rejected the checkout request.' });
      }
      await client.query(
        `UPDATE orders SET payment_reference=$1 WHERE id=$2 OR parent_order_id=$2`,
        [gatewayData.id, parentId]
      );
      await client.query(
        `INSERT INTO payment_transactions
           (id, parent_order_id, provider, provider_reference, idempotency_key, amount_paise, currency, status, raw_status)
         VALUES ($1,$2,'razorpay',$3,$4,$5,'INR','created',$6)`,
        [randomUUID(), parentId, gatewayData.id, idempotencyKey, totalPaise, gatewayData.status || 'created']
      );
      await client.query('COMMIT');
      const allRows = await getOrders(pool, req.session.user);
      res.status(201).json({
        orders: allRows.filter((order) => order.id === parentId || order.parentOrderId === parentId),
        paymentReference: gatewayData.id,
        gateway: { keyId, orderId: gatewayData.id, amount: totalPaise, currency: 'INR' }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const order = await getOrder(pool, req.params.id, req.session.user);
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
      const order = await getOrder(pool, req.params.id, req.session.user);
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
      const order = await getOrder(pool, req.params.id, req.session.user);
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

  router.patch('/:id/status', requireRole('seller'), requireApprovedSeller(pool), async (req, res, next) => {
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
      if (!isPaymentSettled(order.payment_status)) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Only successfully paid orders can be processed.' });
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
      res.json({ order: await getOrder(pool, order.id, req.session.user) });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  });

  router.post('/:id/shipping', requireRole('seller'), requireApprovedSeller(pool), async (req, res, next) => {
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
      if (!isPaymentSettled(order.payment_status)) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Only successfully paid orders can be shipped.' });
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
      res.json({ order: await getOrder(pool, order.id, req.session.user) });
    } catch (error) {
      await client.query('ROLLBACK');
      if (error.code === '23505') return res.status(409).json({ error: 'This courier and AWB number are already attached to another order.' });
      next(error);
    } finally {
      client.release();
    }
  });

  router.post('/:id/tracking-events', requireRole('seller'), requireApprovedSeller(pool), async (req, res, next) => {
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
      if (!isPaymentSettled(order.payment_status)) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Tracking updates are available only for successfully paid orders.' });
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
      res.json({ order: await getOrder(pool, order.id, req.session.user) });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  });

  router.post('/:id/tracking/refresh', async (req, res, next) => {
    try {
      const order = await getOrder(pool, req.params.id, req.session.user);
      if (!order) return res.status(404).json({ error: 'Order not found.' });
      if (!canAccessOrder(req.session.user, order)) return res.status(403).json({ error: 'This order is not available to your account.' });
      if (!isPaymentSettled(order.paymentStatus)) {
        return res.status(409).json({ error: 'Tracking is unavailable for an order without verified payment.' });
      }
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
        res.json({ order: await getOrder(pool, order.id, req.session.user), changed });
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
      if (!isPaymentSettled(order.payment_status) && nextStatus !== 'Cancelled') {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Only successfully paid orders can be moved through fulfillment.' });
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
      if (nextStatus === 'Cancelled' && order.status !== 'Cancelled') {
        await client.query(
          `UPDATE products p SET stock=p.stock + i.quantity, updated_at=NOW()
           FROM order_items i WHERE i.order_id=$1 AND p.id=i.product_id`,
          [order.id]
        );
      }
      await client.query(
        'INSERT INTO order_audit (order_id, actor_user_id, action, old_status, new_status, reason) VALUES ($1,$2,$3,$4,$5,$6)',
        [order.id, req.session.user.id, action, order.status, nextStatus, reason]
      );
      await addTrackingEvent(client, publicTrackingEvent(order.id, nextStatus,
        correctionDescription, 'admin', new Date(), null, false, null));
      await client.query('COMMIT');
      res.json({ order: await getOrder(pool, order.id, req.session.user) });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  });

  router.get('/:id/messages', async (req, res, next) => {
    try {
      const order = await getOrder(pool, req.params.id, req.session.user);
      if (!order || !canAccessOrder(req.session.user, order)) {
        return res.status(order ? 403 : 404).json({ error: order ? 'This order is not available to your account.' : 'Order not found.' });
      }
      let where;
      let values = [order.id];
      if (req.session.user.role === 'customer') {
        where = 'WHERE m.order_id=$1 AND (m.recipient_role=$2 OR m.sender_user_id=$3)';
        values.push('customer', req.session.user.id);
      } else if (req.session.user.role === 'seller') {
        where = 'WHERE m.order_id=$1 AND (m.recipient_role=$2 OR m.sender_user_id=$3)';
        values.push('seller', req.session.user.id);
      } else {
        where = 'WHERE m.order_id=$1';
      }
      const result = await pool.query(
        `SELECT m.id, m.sender_user_id AS "senderUserId", m.recipient_role AS "recipientRole",
          m.message, m.created_at AS "createdAt", u.name AS "senderName", u.role AS "senderRole"
         FROM order_messages m JOIN users u ON u.id=m.sender_user_id
         ${where} ORDER BY m.created_at ASC`,
        values
      );
      res.json({ messages: result.rows });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/messages', async (req, res, next) => {
    const message = String(req.body.message || '').trim();
    if (message.length < 1 || message.length > 2000) {
      return res.status(400).json({ error: 'Enter a private message between 1 and 2000 characters.' });
    }
    try {
      const order = await getOrder(pool, req.params.id, req.session.user);
      if (!order || !canAccessOrder(req.session.user, order)) {
        return res.status(order ? 403 : 404).json({ error: order ? 'This order is not available to your account.' : 'Order not found.' });
      }
      let recipientRole = 'admin';
      if (req.session.user.role === 'admin') {
        recipientRole = String(req.body.recipientRole || '').trim();
        if (!['customer', 'seller'].includes(recipientRole)) {
          return res.status(400).json({ error: 'Choose customer or seller as the recipient.' });
        }
      }
      const result = await pool.query(
        `INSERT INTO order_messages (order_id, sender_user_id, recipient_role, message)
         VALUES ($1,$2,$3,$4)
         RETURNING id, sender_user_id AS "senderUserId", recipient_role AS "recipientRole",
           message, created_at AS "createdAt"`,
        [order.id, req.session.user.id, recipientRole, message]
      );
      res.status(201).json({ message: result.rows[0] });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id/refund', requireRole('admin'), async (req, res, next) => {
    const reason = String(req.body.reason || '').trim();
    if (reason.length < 5 || reason.length > 500) {
      return res.status(400).json({ error: 'Provide a refund reason between 5 and 500 characters.' });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const orderResult = await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [req.params.id]);
      const order = orderResult.rows[0];
      if (!order) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Order not found.' });
      }
      if (!isPaymentSettled(order.payment_status)) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Only captured payments can be refunded.' });
      }
      const transaction = await client.query(
        `SELECT provider_payment_id FROM payment_transactions
         WHERE provider='razorpay' AND (provider_payment_id IS NOT NULL)
           AND parent_order_id=$1 ORDER BY created_at DESC LIMIT 1`,
        [order.parent_order_id || order.id]
      );
      const paymentId = transaction.rows[0] && transaction.rows[0].provider_payment_id;
      if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET || !paymentId) {
        await client.query('ROLLBACK');
        return res.status(503).json({ error: 'A verified Razorpay payment ID and gateway credentials are required for refunds.' });
      }
      const basic = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const gatewayResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
        method: 'POST',
        headers: { authorization: `Basic ${basic}`, 'content-type': 'application/json' },
        body: JSON.stringify({ amount: order.total_paise || 0, notes: { reason, orderId: order.id } })
      });
      const gatewayData = await gatewayResponse.json();
      if (!gatewayResponse.ok || !gatewayData.id) {
        await client.query('ROLLBACK');
        return res.status(502).json({ error: 'The payment provider rejected the refund request.' });
      }
      await client.query(
        `UPDATE orders SET payment_status='Refunded', status='Refunded',
          seller_payout_status='On Hold', updated_at=NOW() WHERE id=$1`,
        [order.id]
      );
      await client.query(
        `UPDATE seller_payouts SET status='On Hold', transaction_reference=$1,
          admin_user_id=$2, processed_at=NOW() WHERE order_id=$3`,
        [gatewayData.id, req.session.user.id, order.id]
      );
      await client.query(
        `UPDATE payment_transactions SET status='refunded', raw_status='refunded',
          webhook_event_id=$1, updated_at=NOW()
         WHERE provider='razorpay' AND provider_payment_id=$2`,
        [gatewayData.id, paymentId]
      );
      await client.query(
        'INSERT INTO order_audit (order_id, actor_user_id, action, old_status, new_status, reason) VALUES ($1,$2,$3,$4,$5,$6)',
        [order.id, req.session.user.id, 'admin_refund', order.status, 'Refunded', reason]
      );
      await client.query('COMMIT');
      res.json({ refunded: true, refundId: gatewayData.id, order: await getOrder(pool, order.id, req.session.user) });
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

  app.get('/api/seller/payouts', requireAuth, requireRole('seller'), requireApprovedSeller(pool), async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT p.id, p.order_id AS "orderId", p.amount_paise AS "amountPaise",
          p.status, p.payment_method AS "paymentMethod",
          p.transaction_reference AS "transactionReference",
          p.processed_at AS "processedAt", p.created_at AS "createdAt"
         FROM seller_payouts p WHERE p.seller_id=$1
         ORDER BY p.created_at DESC`,
        [req.session.user.sellerId]
      );
      res.json({ payouts: result.rows });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/admin/payouts', requireAuth, requireRole('admin'), async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT p.id, p.seller_id AS "sellerId", s.shop_name AS "sellerName",
          p.order_id AS "orderId", p.amount_paise AS "amountPaise", p.status,
          p.payment_method AS "paymentMethod", p.transaction_reference AS "transactionReference",
          p.processed_at AS "processedAt", p.created_at AS "createdAt"
         FROM seller_payouts p JOIN sellers s ON s.id=p.seller_id
         ORDER BY p.created_at DESC`
      );
      res.json({ payouts: result.rows });
    } catch (error) {
      next(error);
    }
  });

  app.patch('/api/admin/payouts/:id/status', requireAuth, requireRole('admin'), async (req, res, next) => {
    const status = String(req.body.status || '').trim();
    if (!['Pending', 'Processing', 'Paid', 'Failed', 'On Hold'].includes(status)) {
      return res.status(400).json({ error: 'Choose a valid payout status.' });
    }
    const paymentMethod = String(req.body.paymentMethod || '').trim().slice(0, 100);
    const reference = String(req.body.transactionReference || '').trim().slice(0, 200);
    if ((status === 'Paid' || status === 'Failed') && (!paymentMethod || !reference)) {
      return res.status(400).json({ error: 'Payment method and transaction reference are required for a final payout status.' });
    }
    try {
      const result = await pool.query(
        `UPDATE seller_payouts SET status=$1, payment_method=$2,
          transaction_reference=$3, admin_user_id=$4,
          processed_at=CASE WHEN $1 IN ('Paid','Failed') THEN NOW() ELSE processed_at END
         WHERE id=$5
         RETURNING id, seller_id AS "sellerId", order_id AS "orderId",
           amount_paise AS "amountPaise", status, payment_method AS "paymentMethod",
           transaction_reference AS "transactionReference", processed_at AS "processedAt"`,
        [status, paymentMethod, reference, req.session.user.id, req.params.id]
      );
      if (!result.rowCount) return res.status(404).json({ error: 'Payout not found.' });
      await pool.query(
        `UPDATE orders SET seller_payout_status=$1, updated_at=NOW()
         WHERE id=(SELECT order_id FROM seller_payouts WHERE id=$2)`,
        [status, req.params.id]
      );
      res.json({ payout: result.rows[0] });
    } catch (error) {
      next(error);
    }
  });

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
      if (!isPaymentSettled(order.payment_status)) {
        await client.query(
          `UPDATE webhook_events SET processing_error='Order has no verified payment', processed_at=NOW()
           WHERE provider='shiprocket' AND event_key=$1`,
          [eventKey]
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

  app.post('/api/webhooks/razorpay', async (req, res, next) => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = String(req.get('x-razorpay-signature') || '');
    if (!secret) return res.status(503).json({ error: 'Payment webhook verification is not configured.' });
    const expected = createHmac('sha256', secret).update(req.rawBody).digest('hex');
    let signatureMatches = false;
    try {
      const actual = Buffer.from(signature, 'hex');
      const expectedBuffer = Buffer.from(expected, 'hex');
      signatureMatches = actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer);
    } catch {
      signatureMatches = false;
    }
    if (!signatureMatches) return res.status(401).json({ error: 'Invalid payment webhook signature.' });

    const eventId = String(req.body && req.body.event_id || req.body && req.body.id || '').trim();
    const payload = req.body && typeof req.body === 'object' ? req.body : null;
    if (!eventId || !payload) return res.status(400).json({ error: 'Invalid payment webhook payload.' });
    const payment = payload.payload && payload.payload.payment && payload.payload.payment.entity;
    const providerOrderId = payment && String(payment.order_id || '').trim();
    if (!providerOrderId) return res.status(202).json({ received: true, matched: false });

    const client = await pool.connect();
    const saleNotifications = [];
    try {
      await client.query('BEGIN');
      const stored = await client.query(
        `INSERT INTO webhook_events (provider, event_key, payload)
         VALUES ('razorpay',$1,$2::jsonb)
         ON CONFLICT DO NOTHING RETURNING event_key`,
        [eventId, JSON.stringify(payload)]
      );
      if (!stored.rowCount) {
        await client.query('COMMIT');
        return res.status(202).json({ received: true, duplicate: true });
      }
      const paymentStatus = payload.event === 'payment.captured' ? 'paid'
        : payload.event === 'payment.failed' ? 'failed'
        : 'pending';
      const result = await client.query(
        `UPDATE orders SET
          payment_status=$1,
          payment_method='Razorpay',
          payment_provider='razorpay',
          updated_at=NOW()
         WHERE payment_reference=$2
         RETURNING id, customer_id, seller_id, seller_net_paise`,
        [paymentStatus === 'paid' ? 'Paid' : paymentStatus === 'failed' ? 'Failed' : 'Pending',
          providerOrderId]
      );
      await client.query(
        `UPDATE payment_transactions SET
          status=$1, raw_status=$2, webhook_event_id=$3,
          provider_payment_id=$4, updated_at=NOW()
         WHERE provider='razorpay' AND provider_reference=$5`,
        [paymentStatus, String(payment.status || payload.event), eventId,
          String(payment.id || '').trim(), providerOrderId]
      );
      if (paymentStatus === 'failed') {
        for (const order of result.rows) {
          await client.query(
            `UPDATE products p SET stock=p.stock + i.quantity, updated_at=NOW()
             FROM order_items i WHERE i.order_id=$1 AND p.id=i.product_id`,
            [order.id]
          );
        }
      }
      if (paymentStatus === 'paid') {
        for (const order of result.rows) {
          await client.query(
            `INSERT INTO seller_payouts
               (id, seller_id, order_id, amount_paise, status)
             SELECT $1,p.seller_id,p.id,p.seller_net_paise,'Pending'
             FROM orders p WHERE p.id=$2
             ON CONFLICT DO NOTHING`,
            [randomUUID(), order.id]
          );
          await client.query(
            `UPDATE orders SET seller_payout_status='Pending' WHERE id=$1`,
            [order.id]
          );
          await client.query(
            `INSERT INTO order_notifications
               (order_id, recipient_user_id, event_key, title, message)
             SELECT $1, u.id, 'payment-success', 'New sale',
               'A product sold from your shop. Order ' || $1 || ' is ready to process.'
             FROM users u WHERE (u.role='seller' AND u.seller_id=$2) OR u.role='admin'
             ON CONFLICT (order_id, recipient_user_id, event_key) DO NOTHING`,
            [order.id, order.seller_id]
          );
          const history = await client.query(
            `INSERT INTO push_notification_history
               (order_id, recipient_user_id, event_key, title, message, status)
             SELECT $1, u.id, 'product-sold', 'You made a sale!',
               'A product from your shop sold. Order ' || $1 || ' is ready to process.',
               'pending'
             FROM users u
             WHERE u.role='seller' AND u.seller_id=$2
             ON CONFLICT (order_id, recipient_user_id, event_key) DO NOTHING
             RETURNING id, order_id AS "orderId", recipient_user_id AS "recipientUserId",
               title, message, created_at AS "createdAt"`,
            [order.id, order.seller_id]
          );
          if (history.rows.length) saleNotifications.push(history.rows[0]);
        }
      }
      await client.query(
        `UPDATE webhook_events SET processed_at=NOW()
         WHERE provider='razorpay' AND event_key=$1`,
        [eventId]
      );
      await client.query('COMMIT');
      for (const notification of saleNotifications) {
        const safeNotification = {
          id: notification.id,
          orderId: notification.orderId,
          eventKey: 'product-sold',
          title: notification.title,
          message: notification.message,
          createdAt: notification.createdAt
        };
        const io = app.locals.io;
        if (io) io.to(`seller:${notification.recipientUserId}`).emit('notification:new', safeNotification);
        if (pushNotifications) {
          try {
            await pushNotifications.sendOrderSold(notification);
          } catch (error) {
            console.error('Seller push notification delivery could not be recorded:', error.code || error.name || 'unknown error');
          }
        }
      }
      res.status(202).json({ received: true, matched: result.rowCount > 0 });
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
  const result = await client.query('SELECT status, payment_status FROM orders WHERE id=$1 FOR UPDATE', [order.id]);
  const currentOrder = result.rows[0];
  if (!currentOrder || !isPaymentSettled(currentOrder.payment_status)) return false;
  const currentStatus = currentOrder.status;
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
