'use strict';

require('dotenv').config();
const { createPool, describeDatabaseError } = require('./db');
const { migrate } = require('./migrate');
const { createApp } = require('./app');

async function start() {
  let pool;
  try {
    pool = createPool();
    await migrate(pool);
    const app = createApp(pool);
    const port = Number(process.env.PORT || 1000);
    const server = app.listen(port, () => {
      console.log(`PatolaHaat server listening on port ${port}.`);
    });
    const shutdown = () => server.close(() => pool.end().then(() => process.exit(0)));
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Server startup failed:', describeDatabaseError(error));
    if (pool) await pool.end();
    process.exitCode = 1;
  }
}

start();
