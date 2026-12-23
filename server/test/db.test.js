'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { describeDatabaseError } = require('../db');
const { migrate } = require('../migrate');
const { seed } = require('../seed');

test('database connection diagnostics explain refused connections without exposing connection details', () => {
  const error = new AggregateError([
    Object.assign(new Error('connect ECONNREFUSED ::1:5432'), { code: 'ECONNREFUSED' }),
    Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5432'), { code: 'ECONNREFUSED' })
  ]);
  const message = describeDatabaseError(error);

  assert.match(message, /PostgreSQL refused the connection/);
  assert.doesNotMatch(message, /postgres:\/\/|password/i);
});

test('migration runs in a transaction and releases its connection after commit', async () => {
  const calls = [];
  let released = false;
  const pool = {
    connect: async () => ({
      query: async (sql) => {
        calls.push(sql);
        return { rows: [] };
      },
      release: () => { released = true; }
    })
  };

  await migrate(pool);

  assert.equal(calls[0], 'BEGIN');
  assert.match(calls[1], /pg_advisory_xact_lock/);
  assert.match(calls[2], /CREATE TABLE IF NOT EXISTS sellers/);
  assert.match(calls[3], /CREATE TABLE IF NOT EXISTS push_device_tokens/);
  assert.equal(calls[calls.length - 1], 'COMMIT');
  assert.equal(released, true);
});

test('migration rolls back and releases its connection when schema execution fails', async () => {
  const calls = [];
  let released = false;
  const failure = new Error('schema failure');
  const pool = {
    connect: async () => ({
      query: async (sql) => {
        calls.push(sql);
        if (sql.includes('CREATE TABLE IF NOT EXISTS sellers')) throw failure;
        return { rows: [] };
      },
      release: () => { released = true; }
    })
  };

  await assert.rejects(migrate(pool), (error) => error === failure);

  assert.equal(calls[calls.length - 1], 'ROLLBACK');
  assert.equal(released, true);
});

test('seed requires private demo passwords before opening a database connection', async () => {
  const keys = ['DEMO_ADMIN_PASSWORD', 'DEMO_SELLER_PASSWORD', 'DEMO_CUSTOMER_PASSWORD'];
  const previous = keys.map((key) => process.env[key]);
  let connected = false;
  keys.forEach((key) => { delete process.env[key]; });

  try {
    await assert.rejects(
      seed({ connect: async () => { connected = true; } }),
      /Set DEMO_ADMIN_PASSWORD, DEMO_SELLER_PASSWORD, and DEMO_CUSTOMER_PASSWORD/
    );
    assert.equal(connected, false);
  } finally {
    keys.forEach((key, index) => {
      if (previous[index] === undefined) delete process.env[key];
      else process.env[key] = previous[index];
    });
  }
});
