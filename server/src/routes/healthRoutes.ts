import { Router } from 'express';
import type { CloudWiseRepository } from '../db/repository.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export function createHealthRoutes(repo: CloudWiseRepository): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'cloudwise-api',
      academicSimulation: true,
      storageBackend: repo.backendName,
      timestamp: new Date().toISOString(),
    });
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
