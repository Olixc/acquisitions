import 'dotenv/config';

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import logger from './logger.js';

if (!process.env.DATABASE_URL) {
  logger.error('DATABASE_URL is not defined in environment variables');
  throw new Error('DATABASE_URL is required');
}

// Configure connection with pooling options
const sql = neon(process.env.DATABASE_URL, {
  fetchConnectionCache: true,
  fullResults: false,
});

const db = drizzle(sql, {
  logger: process.env.NODE_ENV === 'development',
});

export { db, sql };
