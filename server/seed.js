'use strict';

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const bcrypt = require('bcryptjs');
const { createPool } = require('./db');

const ROOT = path.join(__dirname, '..');

function loadMock(file, key) {
  const context = { window: { PATOLA_MOCK: {} } };
  const source = fs.readFileSync(path.join(ROOT, 'js', 'data', file), 'utf8');
  vm.runInNewContext(source, context, { filename: file });
  return context.window.PATOLA_MOCK[key];
}

async function seed(pool) {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Demo seeding is disabled in production. Set ALLOW_DEMO_SEED=true only for an isolated demo.');
  }

  const sellers = loadMock('sellers.js', 'sellers');
  const customers = loadMock('customers.js', 'customers');
  const products = loadMock('products.js', 'products');
  const coupons = loadMock('coupons.js', 'coupons');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const seller of sellers) {
      await client.query(
        `INSERT INTO sellers (id, shop_name, owner_name, email, phone, city, state, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (id) DO UPDATE SET shop_name=EXCLUDED.shop_name, owner_name=EXCLUDED.owner_name,
           email=EXCLUDED.email, phone=EXCLUDED.phone, city=EXCLUDED.city, state=EXCLUDED.state, status=EXCLUDED.status`,
        [seller.id, seller.shopName, seller.ownerName, seller.email, seller.phone, seller.city, seller.state, seller.status]
      );
    }

    for (const customer of customers) {
      await client.query(
        `INSERT INTO customers (id, name, email, phone, city, state, profile)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, email=EXCLUDED.email, phone=EXCLUDED.phone,
           city=EXCLUDED.city, state=EXCLUDED.state, profile=EXCLUDED.profile`,
        [customer.id, customer.name, customer.email, customer.phone, customer.city, customer.state, JSON.stringify(customer)]
      );
    }

    for (const product of products) {
      await client.query(
        `INSERT INTO products
           (id, seller_id, name, image, price, stock, active, description,
            category_slug, category_name, discount_price, images, status, featured)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14)
         ON CONFLICT (id) DO UPDATE SET seller_id=EXCLUDED.seller_id, name=EXCLUDED.name,
           image=EXCLUDED.image, price=EXCLUDED.price, stock=EXCLUDED.stock, active=EXCLUDED.active,
           description=EXCLUDED.description, category_slug=EXCLUDED.category_slug,
           category_name=EXCLUDED.category_name, discount_price=EXCLUDED.discount_price,
           images=EXCLUDED.images, status=EXCLUDED.status, featured=EXCLUDED.featured,
           updated_at=NOW()`,
        [product.id, product.sellerId, product.name, product.image,
          product.discountPrice || product.price, product.stock, product.status === 'approved',
          product.description || '', product.categorySlug || '', product.categoryName || '',
          product.discountPrice || null, JSON.stringify(product.images || [product.image]),
          product.status === 'approved' ? 'approved' : 'pending', product.featured === true]
      );
    }

    for (const coupon of coupons) {
      await client.query(
        `INSERT INTO coupons (code, kind, value, min_order, max_discount, active, expires_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (code) DO UPDATE SET kind=EXCLUDED.kind, value=EXCLUDED.value,
           min_order=EXCLUDED.min_order, max_discount=EXCLUDED.max_discount, active=EXCLUDED.active,
           expires_at=EXCLUDED.expires_at`,
        [coupon.code, coupon.type, coupon.value, coupon.minOrder, coupon.maxDiscount, coupon.active, coupon.expiry]
      );
    }

    if (process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEMO_SEED === 'true') {
      const demoAccounts = [
        { id: 'admin-1', email: 'admin@patolahaat.demo', name: 'Aarav Patel (Platform Admin)', password: 'admin123', role: 'admin' },
        { id: 'seller-1', email: 'seller@patolahaat.demo', name: 'Harshadbhai Patel', password: 'seller123', role: 'seller', sellerId: 'seller-1' },
        { id: 'cust-1', email: 'customer@patolahaat.demo', name: 'Kavita Mehta', password: 'customer123', role: 'customer', customerId: 'cust-1' }
      ];
      for (const account of demoAccounts) {
        const passwordHash = await bcrypt.hash(account.password, 12);
        await client.query(
          `INSERT INTO users (id, email, name, password_hash, role, seller_id, customer_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7)
           ON CONFLICT (id) DO NOTHING`,
          [account.id, account.email, account.name, passwordHash, account.role, account.sellerId || null, account.customerId || null]
        );
      }
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  const pool = createPool();
  require('./migrate').migrate(pool)
    .then(() => seed(pool))
    .then(() => console.log('Demo catalog, profiles, coupons, and development accounts seeded.'))
    .catch((error) => {
      console.error('Database seeding failed:', error.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}

module.exports = { seed, loadMock };
