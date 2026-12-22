'use strict';

const express = require('express');
const { randomUUID } = require('node:crypto');
const { requireAuth, requireRole, requireApprovedSeller } = require('./auth');

function paise(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return null;
  return Math.round(number * 100);
}

function registerCatalogRoutes(app, pool) {
  app.get('/api/products', async (req, res, next) => {
    try {
      const search = String(req.query.search || '').trim().slice(0, 100);
      const category = String(req.query.category || '').trim().slice(0, 100);
      const values = [];
      const where = [`p.active=TRUE`, `p.status='approved'`];
      if (search) {
        values.push(`%${search}%`);
        where.push(`(p.name ILIKE $${values.length} OR p.description ILIKE $${values.length})`);
      }
      if (category) {
        values.push(category);
        where.push(`p.category_slug=$${values.length}`);
      }
      const result = await pool.query(
        `SELECT p.id, p.seller_id AS "sellerId", p.name, p.image,
          p.price, p.stock, p.description, p.category_slug AS "categorySlug",
          p.category_name AS "categoryName", p.discount_price AS "discountPrice",
          p.images, p.featured, p.created_at AS "createdAt",
          s.shop_name AS "sellerName"
         FROM products p JOIN sellers s ON s.id=p.seller_id
         WHERE ${where.join(' AND ')} AND s.status='approved'
         ORDER BY p.featured DESC, p.created_at DESC`,
        values
      );
      res.json({ products: result.rows });
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/products/:id', async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT p.id, p.seller_id AS "sellerId", p.name, p.image,
          p.price, p.stock, p.description, p.category_slug AS "categorySlug",
          p.category_name AS "categoryName", p.discount_price AS "discountPrice",
          p.images, p.featured, p.created_at AS "createdAt",
          s.shop_name AS "sellerName"
         FROM products p JOIN sellers s ON s.id=p.seller_id
         WHERE p.id=$1 AND p.active=TRUE AND p.status='approved' AND s.status='approved'`,
        [req.params.id]
      );
      if (!result.rows.length) return res.status(404).json({ error: 'Product not found.' });
      res.json({ product: result.rows[0] });
    } catch (error) {
      next(error);
    }
  });

  const sellerRouter = express.Router();
  sellerRouter.use(requireAuth, requireRole('seller'), requireApprovedSeller(pool));

  sellerRouter.get('/products', async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT id, name, image, price, stock, active, description,
          category_slug AS "categorySlug", category_name AS "categoryName",
          discount_price AS "discountPrice", images, status, featured,
          created_at AS "createdAt", updated_at AS "updatedAt"
         FROM products WHERE seller_id=$1 ORDER BY created_at DESC`,
        [req.session.user.sellerId]
      );
      res.json({ products: result.rows });
    } catch (error) {
      next(error);
    }
  });

  sellerRouter.post('/products', async (req, res, next) => {
    const name = String(req.body.name || '').trim();
    const price = paise(req.body.price);
    const stock = Number.parseInt(req.body.stock, 10);
    if (name.length < 3 || name.length > 160 || price === null || price > 100000000 ||
        !Number.isInteger(stock) || stock < 0 || stock > 100000) {
      return res.status(400).json({ error: 'Enter a valid name, price and stock quantity.' });
    }
    const discountPrice = req.body.discountPrice === '' || req.body.discountPrice == null
      ? null : paise(req.body.discountPrice);
    if (discountPrice !== null && (discountPrice < 0 || discountPrice >= price)) {
      return res.status(400).json({ error: 'Discount price must be lower than the selling price.' });
    }
    const images = Array.isArray(req.body.images)
      ? req.body.images.map((value) => String(value).trim()).filter(Boolean).slice(0, 10)
      : [];
    const image = String(req.body.image || images[0] || '').trim();
    if (!image || image.length > 2048) return res.status(400).json({ error: 'Add at least one product image.' });
    try {
      const id = randomUUID();
      const result = await pool.query(
        `INSERT INTO products
           (id, seller_id, name, image, price, stock, active, description,
            category_slug, category_name, discount_price, images, status)
         VALUES ($1,$2,$3,$4,$5/100.0,$6,$7,$8,$9,$10,$11,$12::jsonb,'pending')
         RETURNING id, name, image, price, stock, active, description,
           category_slug AS "categorySlug", category_name AS "categoryName",
           discount_price AS "discountPrice", images, status, featured,
           created_at AS "createdAt", updated_at AS "updatedAt"`,
        [id, req.session.user.sellerId, name, image, price, stock, true,
          String(req.body.description || '').trim().slice(0, 5000),
          String(req.body.categorySlug || '').trim().slice(0, 100),
          String(req.body.categoryName || '').trim().slice(0, 100),
          discountPrice === null ? null : discountPrice / 100,
          JSON.stringify(images)]
      );
      res.status(201).json({ product: result.rows[0] });
    } catch (error) {
      next(error);
    }
  });

  sellerRouter.patch('/products/:id', async (req, res, next) => {
    try {
      const current = await pool.query(
        'SELECT * FROM products WHERE id=$1 AND seller_id=$2',
        [req.params.id, req.session.user.sellerId]
      );
      if (!current.rows.length) return res.status(404).json({ error: 'Product not found for this seller.' });
      const old = current.rows[0];
      const name = req.body.name == null ? old.name : String(req.body.name).trim();
      const price = req.body.price == null ? Math.round(Number(old.price) * 100) : paise(req.body.price);
      const stock = req.body.stock == null ? old.stock : Number.parseInt(req.body.stock, 10);
      const active = req.body.active == null ? old.active : Boolean(req.body.active);
      if (name.length < 3 || name.length > 160 || price === null || !Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({ error: 'Enter valid product values.' });
      }
      const result = await pool.query(
        `UPDATE products SET name=$1, price=$2/100.0, stock=$3, active=$4,
          description=$5, category_slug=$6, category_name=$7,
          updated_at=NOW(), status='pending'
         WHERE id=$8 AND seller_id=$9
         RETURNING id, name, image, price, stock, active, description,
           category_slug AS "categorySlug", category_name AS "categoryName",
           discount_price AS "discountPrice", images, status, featured,
           created_at AS "createdAt", updated_at AS "updatedAt"`,
        [name, price, stock, active,
          req.body.description == null ? old.description : String(req.body.description).trim().slice(0, 5000),
          req.body.categorySlug == null ? old.category_slug : String(req.body.categorySlug).trim().slice(0, 100),
          req.body.categoryName == null ? old.category_name : String(req.body.categoryName).trim().slice(0, 100),
          req.params.id, req.session.user.sellerId]
      );
      res.json({ product: result.rows[0] });
    } catch (error) {
      next(error);
    }
  });

  sellerRouter.delete('/products/:id', async (req, res, next) => {
    try {
      const result = await pool.query(
        'UPDATE products SET active=FALSE, updated_at=NOW() WHERE id=$1 AND seller_id=$2 RETURNING id',
        [req.params.id, req.session.user.sellerId]
      );
      if (!result.rowCount) return res.status(404).json({ error: 'Product not found for this seller.' });
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/seller', sellerRouter);

  const adminRouter = express.Router();
  adminRouter.use(requireAuth, requireRole('admin'));
  adminRouter.get('/products', async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT p.id, p.seller_id AS "sellerId", p.name, p.image, p.price, p.stock,
          p.active, p.status, p.featured, p.description,
          p.category_slug AS "categorySlug", p.category_name AS "categoryName",
          p.created_at AS "createdAt", s.shop_name AS "sellerName"
         FROM products p JOIN sellers s ON s.id=p.seller_id
         ORDER BY CASE p.status WHEN 'pending' THEN 0 ELSE 1 END, p.created_at DESC`
      );
      res.json({ products: result.rows });
    } catch (error) {
      next(error);
    }
  });
  adminRouter.patch('/products/:id/status', async (req, res, next) => {
    const status = String(req.body.status || '').trim();
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'Choose pending, approved, or rejected.' });
    }
    try {
      const result = await pool.query(
        `UPDATE products SET status=$1, active=CASE WHEN $1='approved' THEN active ELSE FALSE END, updated_at=NOW()
         WHERE id=$2
         RETURNING id, status, active`,
        [status, req.params.id]
      );
      if (!result.rowCount) return res.status(404).json({ error: 'Product not found.' });
      res.json({ product: result.rows[0] });
    } catch (error) {
      next(error);
    }
  });
  app.use('/api/admin', adminRouter);
}

module.exports = { registerCatalogRoutes };
