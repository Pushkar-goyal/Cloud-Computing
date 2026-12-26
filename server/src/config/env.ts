import { execSync } from 'node:child_process';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function resolveCommitSha(): string {
  const fromEnv =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.RENDER_GIT_COMMIT ||
    process.env.COMMIT_SHA ||
    process.env.GIT_COMMIT ||
    '';
  if (fromEnv.trim()) {
    return fromEnv.trim().slice(0, 7);
  }
  try {
    return execSync('git rev-parse --short HEAD', {
      cwd: path.resolve(__dirname, '../../..'),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return 'unknown';
  }
}

export const env = {
  PORT: Number(process.env.PORT ?? 4000),
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  ROLL_NO: (process.env.ROLL_NO ?? '2500320100879').trim(),
  PROBLEM: (process.env.PROBLEM_ID ?? 'Problem 2: CloudWise').trim(),
  COMMIT_SHA: resolveCommitSha(),
  AUTH_SECRET: (process.env.AUTH_SECRET ?? 'cloudwise-25va302-academic-dev-secret').trim(),
  EVALUATOR_EMAIL: (process.env.EVALUATOR_EMAIL ?? 'evaluator@abes.ac.in').trim().toLowerCase(),
  EVALUATOR_PASSWORD: process.env.EVALUATOR_PASSWORD ?? 'CloudWise@2026',
  EVALUATOR_NAME: (process.env.EVALUATOR_NAME ?? 'Hackathon Evaluator').trim(),
  MONGODB_URI: (process.env.MONGODB_URI ?? '').trim(),
  STORAGE_MODE: (process.env.STORAGE_MODE ?? 'auto').toLowerCase() as 'auto' | 'mongo' | 'json',
  JSON_DB_PATH:
    process.env.JSON_DB_PATH ??
    (process.env.VERCEL
      ? path.resolve('/tmp', 'cloudwise-db.json')
      : path.resolve(__dirname, '../../data/cloudwise-db.json')),
};
