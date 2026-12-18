'use strict';

const bcrypt = require('bcryptjs');
const { randomUUID } = require('node:crypto');
const express = require('express');

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    sellerId: user.seller_id || null,
    customerId: user.customer_id || null,
    shopName: user.shop_name || null
  };
}

function requireAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Authentication required.' });
  next();
}

function requireRole(...roles) {
  return function (req, res, next) {
    if (!req.session.user || !roles.includes(req.session.user.role)) {
      return res.status(403).json({ error: 'This action is not permitted for your account.' });
    }
    next();
  };
}

function requireApprovedSeller(pool) {
  return function (req, res, next) {
    pool.query('SELECT status FROM sellers WHERE id=$1', [req.session.user.sellerId])
      .then((result) => {
        if (!result.rows.length || result.rows[0].status !== 'approved') {
          return res.status(403).json({ error: 'Your seller account must be approved and active before you can fulfill orders.' });
        }
        next();
      })
      .catch(next);
  };
}

function asyncRoute(handler) {
  return function (req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function createAuthRouter(pool) {
  const router = express.Router();
  const loginLimiter = require('express-rate-limit').rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many sign-in attempts. Try again later.' }
  });

  router.post('/login', loginLimiter, async (req, res, next) => {
    try {
      const email = String(req.body.email || '').trim().toLowerCase();
      const password = String(req.body.password || '');
      if (!email || !password || email.length > 254 || password.length > 200) {
        return res.status(400).json({ error: 'Enter a valid email address and password.' });
      }

      const result = await pool.query(
        `SELECT u.*, s.shop_name FROM users u
         LEFT JOIN sellers s ON s.id=u.seller_id
         WHERE lower(u.email) = $1`,
        [email]
      );
      const user = result.rows[0];
      const validPassword = await bcrypt.compare(password, user ? user.password_hash : '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy');
      if (!user || !validPassword) return res.status(401).json({ error: 'Invalid email or password.' });

      req.session.regenerate((error) => {
        if (error) return next(error);
        req.session.user = publicUser(user);
        req.session.save((saveError) => {
          if (saveError) return next(saveError);
          res.json({ user: req.session.user });
        });
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/me', requireAuth, (req, res) => res.json({ user: req.session.user }));

  router.post('/logout', requireAuth, (req, res, next) => {
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie('patolahaat.sid');
      res.status(204).end();
    });
  });

  router.post('/register/customer', asyncRoute(async (req, res, next) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 200) {
      return res.status(400).json({ error: 'Enter a name, valid email and password with at least 10 characters.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const customerId = randomUUID();
      const customer = {
        name,
        email,
        phone: String(req.body.phone || '').slice(0, 40),
        city: String(req.body.city || '').slice(0, 100),
        state: String(req.body.state || '').slice(0, 100)
      };
      await client.query(
        'INSERT INTO customers (id, name, email, phone, city, state) VALUES ($1,$2,$3,$4,$5,$6)',
        [customerId, customer.name, customer.email, customer.phone, customer.city, customer.state]
      );
      const result = await client.query(
        `INSERT INTO users (id, email, name, password_hash, role, customer_id)
         VALUES ($1,$2,$3,$4,'customer',$1) RETURNING *`,
        [customerId, email, name, await bcrypt.hash(password, 12)]
      );
      await client.query('COMMIT');
      await establishSession(req, res, result.rows[0]);
    } catch (error) {
      await client.query('ROLLBACK');
      if (error.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' });
      next(error);
    } finally {
      client.release();
    }
  }));

  router.post('/register/seller', asyncRoute(async (req, res, next) => {
    const shopName = String(req.body.shopName || '').trim();
    const ownerName = String(req.body.ownerName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!shopName || shopName.length > 160 || !ownerName || ownerName.length > 120 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 200) {
      return res.status(400).json({ error: 'Complete the shop and owner details, and use a password with at least 10 characters.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const sellerId = randomUUID();
      const seller = await client.query(
        `INSERT INTO sellers (id, shop_name, owner_name, email, phone, city, state, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'pending') RETURNING *`,
        [sellerId, shopName, ownerName, email, String(req.body.phone || '').slice(0, 40),
          String(req.body.city || 'Patan').slice(0, 100), String(req.body.state || 'Gujarat').slice(0, 100)]
      );
      const user = await client.query(
        `INSERT INTO users (id, email, name, password_hash, role, seller_id)
         VALUES ($1,$2,$3,$4,'seller',$1) RETURNING *`,
        [sellerId, email, ownerName, await bcrypt.hash(password, 12)]
      );
      await client.query('COMMIT');
      await establishSession(req, res, Object.assign({}, user.rows[0], { shop_name: seller.rows[0].shop_name }), { seller: seller.rows[0] });
    } catch (error) {
      await client.query('ROLLBACK');
      if (error.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' });
      next(error);
    } finally {
      client.release();
    }
  }));

  return router;
}

function establishSession(req, res, user, extra) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      req.session.user = publicUser(user);
      req.session.save((saveError) => {
        if (saveError) return reject(saveError);
        res.status(201).json(Object.assign({ user: req.session.user }, extra || {}));
        resolve();
      });
    });
  });
}

module.exports = { createAuthRouter, requireAuth, requireRole, requireApprovedSeller, asyncRoute, publicUser };
