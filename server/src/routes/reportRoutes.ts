import { Router } from 'express';
import type { CloudWiseRepository } from '../db/repository.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import { buildReportPayload } from '../services/reportService.js';

export function createReportRoutes(repo: CloudWiseRepository): Router {
  const router = Router();

  router.get(
    '/latest',
    asyncHandler(async (_req, res) => {
      const [simList, latestService, latestDeployment, activeRateCard, latestResult] =
        await Promise.all([
          repo.listSimulations({ page: 1, limit: 1 }),
          repo.getLatestRecommendation('service'),
          repo.getLatestRecommendation('deployment'),
          repo.getActiveRateCard(),
          repo.getLatestSimulationResult(),
        ]);

      const simulation = simList.items[0] ?? null;
      const autoScalingResult = simulation
        ? (await repo.getSimulationResultBySimulationId(simulation.id)) ?? latestResult
        : latestResult;

      const report = buildReportPayload({
        simulation,
        autoScalingResult,
        latestServiceRecommendation: latestService,
        latestDeploymentRecommendation: latestDeployment,
        rateCard: simulation?.rateCardSnapshot ?? activeRateCard,
      });

      res.json(report);
    })
  );

  router.get(
    '/:simulationId',
    asyncHandler(async (req, res) => {
      const simulation = await repo.getSimulationById(String(req.params.simulationId));
      if (!simulation) throw new HttpError(404, 'Simulation not found for report.');

      const [autoScalingResult, latestService, latestDeployment] = await Promise.all([
        repo.getSimulationResultBySimulationId(simulation.id),
        repo.getLatestRecommendation('service'),
        repo.getLatestRecommendation('deployment'),
      ]);

      const report = buildReportPayload({
        simulation,
        autoScalingResult,
        latestServiceRecommendation: latestService,
        latestDeploymentRecommendation: latestDeployment,
        rateCard: simulation.rateCardSnapshot,
      });

      res.json(report);
    })
  );

  return router;
}
