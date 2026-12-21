import { Router } from 'express';
import type { CloudWiseRepository } from '../db/repository.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import {
  deploymentAdvisorInputSchema,
  paginationQuerySchema,
  serviceAdvisorInputSchema,
} from '../schemas/validation.js';
import {
  DEPLOYMENT_MODEL_COMPARISON,
  SERVICE_MODEL_COMPARISON,
} from '../services/comparisonService.js';
import { recommendDeploymentModel } from '../services/deploymentAdvisorEngine.js';
import { recommendServiceModel } from '../services/serviceAdvisorEngine.js';

export function createAdvisorRoutes(repo: CloudWiseRepository): Router {
  const router = Router();

  router.post(
    '/service-model',
    asyncHandler(async (req, res) => {
      const input = serviceAdvisorInputSchema.parse(req.body);
      const result = recommendServiceModel(input);

      let savedRecord = null;
      if (input.saveToHistory) {
        savedRecord = await repo.createRecommendation({
          type: 'service',
          projectName: input.projectName || `Service Advisory (${result.recommendedModel})`,
          inputs: input,
          result,
        });
      }

      res.json({ result, savedRecord });
    })
  );

  router.post(
    '/deployment-model',
    asyncHandler(async (req, res) => {
      const input = deploymentAdvisorInputSchema.parse(req.body);
      const result = recommendDeploymentModel(input);

      let savedRecord = null;
      if (input.saveToHistory) {
        savedRecord = await repo.createRecommendation({
          type: 'deployment',
          projectName: input.projectName || `Deployment Advisory (${result.recommendedModel})`,
          inputs: input,
          result,
        });
      }

      res.json({ result, savedRecord });
    })
  );

  router.get(
    '/comparison-matrix',
    asyncHandler(async (_req, res) => {
      res.json({
        serviceModels: SERVICE_MODEL_COMPARISON,
        deploymentModels: DEPLOYMENT_MODEL_COMPARISON,
      });
    })
  );

  router.get(
    '/history',
    asyncHandler(async (req, res) => {
      const query = paginationQuerySchema.parse(req.query);
      const typeParam =
        req.query.type === 'service' || req.query.type === 'deployment'
          ? req.query.type
          : undefined;
      const list = await repo.listRecommendations({
        ...query,
        type: typeParam,
      });
      res.json(list);
    })
  );

  router.delete(
    '/history/:id',
    asyncHandler(async (req, res) => {
      const deleted = await repo.deleteRecommendation(String(req.params.id));
      if (!deleted) throw new HttpError(404, 'Recommendation record not found.');
      res.json({ deleted: true, id: req.params.id });
    })
  );

  return router;
}
