import { Router } from 'express';
import type { CloudWiseRepository } from '../db/repository.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import {
  costCalculationRequestSchema,
  costCompareRequestSchema,
  paginationQuerySchema,
  saveConfigurationSchema,
} from '../schemas/validation.js';
import {
  calculateMonthlyCost,
  compareConfigurations,
} from '../services/costCalculatorService.js';
import { mergeRateCardOverride } from '../services/rateCardService.js';

export function createCostRoutes(repo: CloudWiseRepository): Router {
  const router = Router();

  router.post(
    '/calculate',
    asyncHandler(async (req, res) => {
      const parsed = costCalculationRequestSchema.parse(req.body);
      const baseRateCard = parsed.rateCardId
        ? (await repo.getRateCardById(parsed.rateCardId)) ?? (await repo.getActiveRateCard())
        : await repo.getActiveRateCard();

      const effectiveRateCard = mergeRateCardOverride(baseRateCard, parsed.rateCardOverride);
      const calculation = calculateMonthlyCost(parsed.config, effectiveRateCard);
      res.json({
        calculation,
        rateCard: effectiveRateCard,
      });
    })
  );

  router.post(
    '/compare',
    asyncHandler(async (req, res) => {
      const parsed = costCompareRequestSchema.parse(req.body);
      const baseRateCard = parsed.rateCardId
        ? (await repo.getRateCardById(parsed.rateCardId)) ?? (await repo.getActiveRateCard())
        : await repo.getActiveRateCard();
      const effectiveRateCard = mergeRateCardOverride(baseRateCard, parsed.rateCardOverride);
      const comparison = compareConfigurations(parsed.configurations, effectiveRateCard);
      res.json(comparison);
    })
  );

  router.get(
    '/configurations',
    asyncHandler(async (req, res) => {
      const query = paginationQuerySchema.parse(req.query);
      const data = await repo.listConfigurations(query);
      res.json(data);
    })
  );

  router.post(
    '/configurations',
    asyncHandler(async (req, res) => {
      const parsed = saveConfigurationSchema.parse(req.body);
      const rateCard = parsed.rateCardId
        ? (await repo.getRateCardById(parsed.rateCardId)) ?? (await repo.getActiveRateCard())
        : await repo.getActiveRateCard();
      // Authoritative backend recomputation
      const costSnapshot = calculateMonthlyCost(parsed.config, rateCard);
      const saved = await repo.createConfiguration({
        name: parsed.name,
        description: parsed.description ?? '',
        config: parsed.config,
        rateCardId: rateCard.id,
        costSnapshot,
      });
      res.status(201).json(saved);
    })
  );

  router.delete(
    '/configurations/:id',
    asyncHandler(async (req, res) => {
      const deleted = await repo.deleteConfiguration(String(req.params.id));
      if (!deleted) throw new HttpError(404, 'Saved configuration not found.');
      res.json({ deleted: true, id: req.params.id });
    })
  );

  return router;
}
