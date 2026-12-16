const { Client } = require('pg');
const env = require('../src/config/env');

async function ensureDatabase(dbName) {
  const client = new Client({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: 'postgres',
  });

  await client.connect();
  const res = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
  if (res.rowCount === 0) {
    await client.query(`CREATE DATABASE "${dbName}"`);
    console.log(`Created PostgreSQL database: ${dbName}`);
  } else {
    console.log(`PostgreSQL database already exists: ${dbName}`);
  }
  await client.end();
}

async function main() {
  await ensureDatabase(env.db.name);
  await ensureDatabase(process.env.TEST_DB_NAME || `${env.db.name}_test`);
}

main().catch((err) => {
  console.error('Database setup failed:', err.message);
  process.exit(1);
});
