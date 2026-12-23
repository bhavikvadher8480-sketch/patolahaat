'use strict';

const { Pool } = require('pg');

function createPool(env = process.env) {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required. Copy .env.example to .env and configure PostgreSQL.');
  }
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    ssl: env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
    max: Number(env.DATABASE_POOL_SIZE || 10),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
  });
  pool.on('error', (error) => {
    console.error('Unexpected PostgreSQL pool error:', describeDatabaseError(error));
  });
  return pool;
}

function describeDatabaseError(error) {
  const errors = error instanceof AggregateError ? error.errors : [error];
  const codes = errors.map((item) => item && item.code).filter(Boolean);

  if (codes.includes('ECONNREFUSED')) {
    return 'PostgreSQL refused the connection. Start the database service and verify the host and port in DATABASE_URL.';
  }
  if (codes.includes('ENOTFOUND') || codes.includes('EAI_AGAIN')) {
    return 'The PostgreSQL host could not be resolved. Verify the host in DATABASE_URL.';
  }
  if (codes.includes('ETIMEDOUT')) {
    return 'The PostgreSQL connection timed out. Verify the host, port, and network access.';
  }
  if (codes.includes('28P01') || codes.includes('28000')) {
    return 'PostgreSQL rejected authentication. Verify the database username and password.';
  }
  if (codes.includes('3D000')) {
    return 'The configured PostgreSQL database does not exist. Create it or correct DATABASE_URL.';
  }

  return (error && error.message) || (codes[0] && `PostgreSQL error (${codes[0]}).`) ||
    (error && error.name) || 'Unknown database error.';
}

module.exports = { createPool, describeDatabaseError };
