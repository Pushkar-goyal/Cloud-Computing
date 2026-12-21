import { Router } from 'express';
import type { CloudWiseRepository } from '../db/repository.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import { rateCardInputSchema } from '../schemas/validation.js';
import { DEFAULT_ABES_RATE_CARD_VALUES } from '../services/rateCardService.js';

export function createRateCardRoutes(repo: CloudWiseRepository): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      const active = await repo.getActiveRateCard();
      const all = await repo.listRateCards();
      res.json({
        active,
        rateCards: all,
        defaults: DEFAULT_ABES_RATE_CARD_VALUES,
        disclaimer:
          'All rates are fictional academic simulation values (ABES Cloud Rate Card) and NOT real market prices.',
      });
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const card = await repo.getRateCardById(String(req.params.id));
      if (!card) throw new HttpError(404, 'Rate card not found.');
      res.json(card);
    })
  );

  router.put(
    '/:id',
    asyncHandler(async (req, res) => {
      const parsed = rateCardInputSchema.partial().parse(req.body);
      const updated = await repo.updateRateCard(String(req.params.id), parsed);
      if (!updated) throw new HttpError(404, 'Rate card not found.');
      res.json(updated);
    })
  );

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const parsed = rateCardInputSchema.parse(req.body);
      const created = await repo.createRateCard({
        ...parsed,
        isDefault: false,
        isFictionalAcademic: true,
      });
      res.status(201).json(created);
    })
  );

  router.post(
    '/reset',
    asyncHandler(async (_req, res) => {
      const reset = await repo.resetDefaultRateCard();
      res.json(reset);
    })
  );

  return router;
}
