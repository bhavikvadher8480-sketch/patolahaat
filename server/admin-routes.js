'use strict';

const express = require('express');
const { asyncRoute, requireAuth, requireRole } = require('./auth');

function registerAdminRoutes(app, pool) {
  const router = express.Router();
  router.use(requireAuth, requireRole('admin'));

  router.get('/sellers', asyncRoute(async (req, res) => {
    const result = await pool.query(
      `SELECT s.id, s.shop_name AS "shopName", s.owner_name AS "ownerName",
        s.email, s.phone, s.city, s.state, s.status,
        (s.status='approved') AS verified, COUNT(p.id)::int AS "productCount"
       FROM sellers s
       LEFT JOIN products p ON p.seller_id=s.id
       GROUP BY s.id
       ORDER BY CASE s.status WHEN 'pending' THEN 0 ELSE 1 END, s.shop_name`
    );
    res.json({ sellers: result.rows });
  }));

  router.get('/sellers/:id', asyncRoute(async (req, res) => {
    const result = await pool.query(
      `SELECT id, shop_name AS "shopName", owner_name AS "ownerName",
        email, phone, city, state, status, (status='approved') AS verified
       FROM sellers WHERE id=$1`,
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Seller not found.' });
    res.json({ seller: result.rows[0] });
  }));

  router.get('/sellers/:id/audit', asyncRoute(async (req, res) => {
    const result = await pool.query(
      `SELECT a.id, a.old_status AS "oldStatus", a.new_status AS "newStatus",
        a.reason, a.created_at AS "createdAt", u.name AS "actorName"
       FROM seller_status_audit a
       JOIN users u ON u.id=a.actor_user_id
       WHERE a.seller_id=$1
       ORDER BY a.created_at DESC`,
      [req.params.id]
    );
    res.json({ audit: result.rows });
  }));

  router.patch('/sellers/:id/status', asyncRoute(async (req, res) => {
    const status = String(req.body.status || '').trim().toLowerCase();
    const reason = String(req.body.reason || '').trim();
    if (!['approved', 'rejected', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Choose approved, rejected, or suspended as the seller status.' });
    }
    if (reason.length < 5 || reason.length > 500) {
      return res.status(400).json({ error: 'Provide an audit reason between 5 and 500 characters.' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const current = await client.query('SELECT status FROM sellers WHERE id=$1 FOR UPDATE', [req.params.id]);
      if (!current.rows.length) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Seller not found.' });
      }

      const result = await client.query(
        `UPDATE sellers SET status=$1 WHERE id=$2
         RETURNING id, shop_name AS "shopName", owner_name AS "ownerName",
           email, phone, city, state, status, (status='approved') AS verified`,
        [status, req.params.id]
      );
      await client.query(
        `INSERT INTO seller_status_audit
           (seller_id, actor_user_id, old_status, new_status, reason)
         VALUES ($1,$2,$3,$4,$5)`,
        [req.params.id, req.session.user.id, current.rows[0].status, status, reason]
      );
      await client.query('COMMIT');
      res.json({ seller: result.rows[0] });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }));

  app.use('/api/admin', router);
}

module.exports = { registerAdminRoutes };
