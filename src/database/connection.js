import pg from 'pg';
import { config } from '../config/environment.js';

const { Pool } = pg;

export const pool = new Pool(
  config.db.url
    ? {
        connectionString: config.db.url,
        connectionTimeoutMillis: 1000,
        ...(config.db.ssl ? { ssl: { rejectUnauthorized: false } } : {})
      }
    : {
        host: config.db.host,
        port: config.db.port,
        user: config.db.user,
        password: config.db.password,
        database: config.db.name,
        connectionTimeoutMillis: 1000,
        ...(config.db.ssl ? { ssl: { rejectUnauthorized: false } } : {})
      }
);

// Prevent unhandled error event crash on the pool
pool.on('error', () => {
  // Ignored when running offline / in local storage mode
});

let isPostgresAvailable = config.useLocalStorage ? false : null;

export async function isDatabaseConnected() {
  if (config.useLocalStorage) return false;
  if (isPostgresAvailable !== null) return isPostgresAvailable;
  try {
    const client = await Promise.race([
      pool.connect(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 500))
    ]);
    client.release();
    isPostgresAvailable = true;
    return true;
  } catch {
    isPostgresAvailable = false;
    return false;
  }
}

export const query = async (text, params) => {
  if (config.useLocalStorage || isPostgresAvailable === false) {
    const err = new Error('Database connection disabled or unavailable (local storage active)');
    err.code = 'DB_OFFLINE';
    throw err;
  }
  return pool.query(text, params);
};

export default pool;
