'use strict';

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { createPool, describeDatabaseError } = require('./db');

async function migrate(pool) {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const mobilePushMigration = fs.readFileSync(
    path.join(__dirname, 'migrations', '2026-12-23-mobile-push.sql'),
    'utf8'
  );
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(761134912)');
    await client.query(schema);
    await client.query(mobilePushMigration);
    await client.query('COMMIT');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      throw new AggregateError([error, rollbackError], 'Migration failed and rollback could not complete.');
    }
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  (async () => {
    let pool;
    try {
      pool = createPool();
      await migrate(pool);
      console.log('Database schema is up to date.');
    } catch (error) {
      console.error('Database migration failed:', describeDatabaseError(error));
      process.exitCode = 1;
    } finally {
      if (pool) await pool.end();
    }
  })();
}

module.exports = { migrate };
