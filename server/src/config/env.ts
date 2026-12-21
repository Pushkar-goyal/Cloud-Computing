import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const env = {
  PORT: Number(process.env.PORT ?? 4000),
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  MONGODB_URI: (process.env.MONGODB_URI ?? '').trim(),
  STORAGE_MODE: (process.env.STORAGE_MODE ?? 'auto').toLowerCase() as 'auto' | 'mongo' | 'json',
  JSON_DB_PATH:
    process.env.JSON_DB_PATH ??
    (process.env.VERCEL
      ? path.resolve('/tmp', 'cloudwise-db.json')
      : path.resolve(__dirname, '../../data/cloudwise-db.json')),
};
