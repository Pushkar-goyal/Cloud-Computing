import { Router } from 'express';
import { env } from '../config/env.js';
import type { CloudWiseRepository } from '../db/repository.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export function buildHealthPayload(repo: CloudWiseRepository) {
  return {
    status: 'ok',
    service: 'cloudwise-api',
    roll_no: env.ROLL_NO,
    problem: env.PROBLEM,
    commit: env.COMMIT_SHA,
    academicSimulation: true,
    storageBackend: repo.backendName,
    timestamp: new Date().toISOString(),
  };
}

export function createHealthRoutes(repo: CloudWiseRepository): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json(buildHealthPayload(repo));
  });

  router.get(
    '/dashboard',
    asyncHandler(async (_req, res) => {
      const stats = await repo.getDashboardStats();
      res.json(stats);
    })
  );

  return router;
}
