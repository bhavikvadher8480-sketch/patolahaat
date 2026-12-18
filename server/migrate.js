'use strict';

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { createPool } = require('./db');

async function migrate(pool) {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);
}

if (require.main === module) {
  const pool = createPool();
  migrate(pool)
    .then(() => console.log('Database schema is up to date.'))
    .catch((error) => {
      console.error('Database migration failed:', error.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}

module.exports = { migrate };
