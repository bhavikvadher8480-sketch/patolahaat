'use strict';

const bcrypt = require('bcryptjs');
const { randomUUID, randomInt, createHmac } = require('node:crypto');
const express = require('express');
const nodemailer = require('nodemailer');

function otpHash(code, secret) {
  return createHmac('sha256', secret || 'development-otp-secret-change-me').update(code).digest('hex');
}

function normalizePhone(value) {
  const phone = String(value || '').trim();
  const digits = phone.replace(/[^\d]/g, '');
  return digits.length >= 10 && digits.length <= 15 ? `+${digits}` : '';
}

async function deliverOtp(channel, destination, code) {
  if (channel === 'email') {
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      throw new Error('Email OTP delivery is not configured.');
    }
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: destination,
      subject: 'Your PatolaHaat verification code',
      text: `Your PatolaHaat verification code is ${code}. It expires in 10 minutes.`,
      html: `<p>Your PatolaHaat verification code is <strong>${code}</strong>.</p><p>It expires in 10 minutes.</p>`
    });
    return;
  }

  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM_NUMBER) {
    const body = new URLSearchParams({
      To: destination,
      From: process.env.TWILIO_FROM_NUMBER,
      Body: `Your PatolaHaat verification code is ${code}. It expires in 10 minutes.`
    });
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(process.env.TWILIO_ACCOUNT_SID)}/Messages.json`, {
      method: 'POST',
      headers: {
        authorization: `Basic ${Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64')}`,
        'content-type': 'application/x-www-form-urlencoded'
      },
      body
    });
    if (!response.ok) throw new Error('Phone OTP delivery failed.');
    return;
  }
  throw new Error('Phone OTP delivery is not configured.');
}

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
  const otpLimiter = require('express-rate-limit').rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many OTP requests. Try again later.' }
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

  router.post('/otp/request', otpLimiter, asyncRoute(async (req, res) => {
    const channel = String(req.body.channel || '').trim().toLowerCase();
    const purpose = String(req.body.purpose || 'registration').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = normalizePhone(req.body.phone);
    if (!['email', 'phone'].includes(channel) || !['registration', 'password_reset'].includes(purpose)) {
      return res.status(400).json({ error: 'Choose a valid verification channel and purpose.' });
    }
    const destination = channel === 'email' ? email : phone;
    if (!destination || (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destination))) {
      return res.status(400).json({ error: 'Enter a valid email address or mobile number.' });
    }

    if (purpose === 'password_reset') {
      const user = channel === 'email'
        ? await pool.query('SELECT id FROM users WHERE lower(email)=lower($1)', [destination])
        : await pool.query(
            `SELECT u.id FROM users u
             LEFT JOIN customers c ON c.id=u.customer_id
             LEFT JOIN sellers s ON s.id=u.seller_id
             WHERE regexp_replace(COALESCE(c.phone,s.phone,''), '[^0-9]', '', 'g')=$1
                OR regexp_replace(COALESCE(c.phone,s.phone,''), '[^0-9]', '', 'g')=$2`,
            [destination.replace(/^\+/, ''), destination.replace(/^\+/, '').slice(-10)]
          );
      if (!user.rows.length) {
        return res.status(404).json({ error: 'No account is registered with this destination.' });
      }
    } else {
      if (channel === 'email') {
        const existing = await pool.query('SELECT id FROM users WHERE lower(email)=lower($1)', [destination]);
        if (existing.rows.length) return res.status(409).json({ error: 'An account with this email already exists.' });
      }
    }

    const code = String(randomInt(100000, 1000000));
    const challengeId = randomUUID();
    await pool.query(
      `UPDATE otp_challenges SET consumed_at=NOW()
       WHERE destination=$1 AND purpose=$2 AND consumed_at IS NULL`,
      [destination, purpose]
    );
    await pool.query(
      `INSERT INTO otp_challenges
         (id, channel, destination, purpose, code_hash, expires_at)
       VALUES ($1,$2,$3,$4,$5,NOW() + INTERVAL '10 minutes')`,
      [challengeId, channel, destination, purpose, otpHash(code, process.env.OTP_SECRET || process.env.SESSION_SECRET)]
    );
    try {
      await deliverOtp(channel, destination, code);
    } catch (error) {
      await pool.query('UPDATE otp_challenges SET consumed_at=NOW() WHERE id=$1', [challengeId]);
      return res.status(503).json({ error: error.message });
    }
    res.status(202).json({ sent: true, channel, destinationMasked: destination.replace(/(?<=.{2}).(?=.*.{2})/g, '*') });
  }));

  router.post('/password/reset', otpLimiter, asyncRoute(async (req, res) => {
    const channel = String(req.body.channel || '').trim().toLowerCase();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = normalizePhone(req.body.phone);
    const destination = channel === 'phone' ? phone : email;
    const password = String(req.body.password || '');
    if (!['email', 'phone'].includes(channel) || !destination || password.length < 10 || password.length > 200) {
      return res.status(400).json({ error: 'Provide a valid verification destination and a password of at least 10 characters.' });
    }
    if (!(await consumeOtp(pool, destination, 'password_reset', req.body.otp))) {
      return res.status(400).json({ error: 'The verification code is invalid or expired.' });
    }

    let user;
    if (channel === 'email') {
      const result = await pool.query('SELECT id FROM users WHERE lower(email)=lower($1)', [destination]);
      user = result.rows[0];
    } else {
      const result = await pool.query(
        `SELECT u.id FROM users u
         LEFT JOIN customers c ON c.id=u.customer_id
         LEFT JOIN sellers s ON s.id=u.seller_id
         WHERE regexp_replace(COALESCE(c.phone,s.phone,''), '[^0-9]', '', 'g')=$1
            OR regexp_replace(COALESCE(c.phone,s.phone,''), '[^0-9]', '', 'g')=$2`,
        [destination.replace(/^\+/, ''), destination.replace(/^\+/, '').slice(-10)]
      );
      user = result.rows[0];
    }
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    await pool.query(
      'UPDATE users SET password_hash=$1 WHERE id=$2',
      [await bcrypt.hash(password, 12), user.id]
    );
    res.json({ reset: true });
  }));

  router.post('/register/customer', asyncRoute(async (req, res, next) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const verificationChannel = String(req.body.verificationChannel || 'email').trim().toLowerCase();
    const phone = normalizePhone(req.body.phone);
    const verificationDestination = verificationChannel === 'phone' ? phone : email;
    if (!['email', 'phone'].includes(verificationChannel)) {
      return res.status(400).json({ error: 'Choose email or phone verification.' });
    }
    if (!verificationDestination) {
      return res.status(400).json({ error: 'Provide the email address or mobile number used for verification.' });
    }
    if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 200) {
      return res.status(400).json({ error: 'Enter a name, valid email and password with at least 10 characters.' });
    }
    if (!(await consumeOtp(pool, verificationDestination, 'registration', req.body.otp))) {
      return res.status(400).json({ error: 'The verification code is invalid or expired.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const customerId = randomUUID();
      const customer = {
        name,
        email,
        phone: phone,
        city: String(req.body.city || '').slice(0, 100),
        state: String(req.body.state || '').slice(0, 100)
      };
      await client.query(
        'INSERT INTO customers (id, name, email, phone, city, state) VALUES ($1,$2,$3,$4,$5,$6)',
        [customerId, customer.name, customer.email, customer.phone, customer.city, customer.state]
      );
      const result = await client.query(
        `INSERT INTO users
           (id, email, name, password_hash, role, customer_id,
            email_verified_at, phone_verified_at)
         VALUES ($1,$2,$3,$4,'customer',$1,$5,$6) RETURNING *`,
        [customerId, email, name, await bcrypt.hash(password, 12),
          verificationChannel === 'email' ? new Date() : null,
          verificationChannel === 'phone' ? new Date() : null]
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
    const verificationChannel = String(req.body.verificationChannel || 'email').trim().toLowerCase();
    const phone = normalizePhone(req.body.phone);
    const verificationDestination = verificationChannel === 'phone' ? phone : email;
    if (!['email', 'phone'].includes(verificationChannel)) {
      return res.status(400).json({ error: 'Choose email or phone verification.' });
    }
    if (!verificationDestination) {
      return res.status(400).json({ error: 'Provide the email address or mobile number used for verification.' });
    }
    if (!shopName || shopName.length > 160 || !ownerName || ownerName.length > 120 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 200) {
      return res.status(400).json({ error: 'Complete the shop and owner details, and use a password with at least 10 characters.' });
    }
    if (!(await consumeOtp(pool, verificationDestination, 'registration', req.body.otp))) {
      return res.status(400).json({ error: 'The verification code is invalid or expired.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const sellerId = randomUUID();
      const seller = await client.query(
        `INSERT INTO sellers (id, shop_name, owner_name, email, phone, city, state, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'pending') RETURNING *`,
        [sellerId, shopName, ownerName, email, phone,
          String(req.body.city || 'Patan').slice(0, 100), String(req.body.state || 'Gujarat').slice(0, 100)]
      );
      const user = await client.query(
        `INSERT INTO users
           (id, email, name, password_hash, role, seller_id,
            email_verified_at, phone_verified_at)
         VALUES ($1,$2,$3,$4,'seller',$1,$5,$6) RETURNING *`,
        [sellerId, email, ownerName, await bcrypt.hash(password, 12),
          verificationChannel === 'email' ? new Date() : null,
          verificationChannel === 'phone' ? new Date() : null]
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

async function consumeOtp(pool, destination, purpose, code) {
  if (!/^\d{6}$/.test(String(code || ''))) return false;
  const secret = process.env.OTP_SECRET || process.env.SESSION_SECRET;
  const result = await pool.query(
    `SELECT id, code_hash, attempts
     FROM otp_challenges
     WHERE destination=$1 AND purpose=$2 AND consumed_at IS NULL
       AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [destination, purpose]
  );
  const challenge = result.rows[0];
  if (!challenge || challenge.attempts >= 5) return false;
  const hash = otpHash(String(code), secret);
  if (hash !== challenge.code_hash) {
    await pool.query('UPDATE otp_challenges SET attempts=attempts+1 WHERE id=$1', [challenge.id]);
    return false;
  }
  const consumed = await pool.query(
    'UPDATE otp_challenges SET consumed_at=NOW() WHERE id=$1 AND consumed_at IS NULL RETURNING id',
    [challenge.id]
  );
  return consumed.rowCount === 1;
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
