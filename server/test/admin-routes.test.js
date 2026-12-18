'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { registerAdminRoutes } = require('../admin-routes');

async function startTestServer(t, user, pool) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.session = { user };
    next();
  });
  registerAdminRoutes(app, pool);
  const server = await new Promise((resolve, reject) => {
    const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer));
    listeningServer.once('error', reject);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}`;
}

test('seller administration endpoints are restricted to admins', async (t) => {
  let queryCount = 0;
  const baseUrl = await startTestServer(t, { role: 'seller', id: 'user-1' }, {
    query: async () => {
      queryCount += 1;
      return { rows: [] };
    }
  });

  const response = await fetch(`${baseUrl}/api/admin/sellers`);
  assert.equal(response.status, 403);
  assert.equal(queryCount, 0);
});

test('admin seller status changes are audited', async (t) => {
  const audit = [];
  const client = {
    query: async (sql, params) => {
      if (sql === 'BEGIN' || sql === 'COMMIT') return { rows: [] };
      if (sql.startsWith('SELECT status FROM sellers')) return { rows: [{ status: 'pending' }] };
      if (sql.startsWith('UPDATE sellers SET status=')) {
        return {
          rows: [{
            id: params[1],
            shopName: 'Patan Weaves',
            ownerName: 'Asha Patel',
            email: 'asha@example.test',
            phone: '',
            city: 'Patan',
            state: 'Gujarat',
            status: params[0],
            verified: true
          }]
        };
      }
      if (sql.startsWith('INSERT INTO seller_status_audit')) {
        audit.push(params);
        return { rows: [] };
      }
      throw new Error(`Unexpected SQL in test: ${sql}`);
    },
    release: () => {}
  };
  const baseUrl = await startTestServer(t, { role: 'admin', id: 'admin-1' }, {
    connect: async () => client
  });

  const response = await fetch(`${baseUrl}/api/admin/sellers/seller-1/status`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'approved', reason: 'KYC verified by admin.' })
  });
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.seller.status, 'approved');
  assert.equal(audit.length, 1);
  assert.deepEqual(audit[0], ['seller-1', 'admin-1', 'pending', 'approved', 'KYC verified by admin.']);
});
