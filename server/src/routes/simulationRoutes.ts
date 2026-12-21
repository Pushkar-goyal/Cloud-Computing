import { Router } from 'express';
import type { CloudWiseRepository } from '../db/repository.js';
import { asyncHandler, HttpError } from '../middleware/errorHandler.js';
import {
  autoScalingInputSchema,
  createSimulationRecordSchema,
  paginationQuerySchema,
  updateSimulationSchema,
} from '../schemas/validation.js';
import {
  DEFAULT_24H_WORKLOAD,
  runAutoScalingSimulation,
} from '../services/autoScalingEngine.js';
import { calculateMonthlyCost } from '../services/costCalculatorService.js';
import { mergeRateCardOverride } from '../services/rateCardService.js';

export function createSimulationRoutes(repo: CloudWiseRepository): Router {
  const router = Router();

  router.get('/workload/default', (_req, res) => {
    res.json({
      workload: DEFAULT_24H_WORKLOAD,
      description:
        'Deterministic 24-hour diurnal workload simulating a university/SaaS platform with morning ramp, daytime peak, and evening spike.',
    });
  });

  router.post(
    '/autoscaling',
    asyncHandler(async (req, res) => {
      const parsed = autoScalingInputSchema.parse(req.body);
      const baseRateCard = parsed.rateCardId
        ? (await repo.getRateCardById(parsed.rateCardId)) ?? (await repo.getActiveRateCard())
        : await repo.getActiveRateCard();
      const effectiveRateCard = mergeRateCardOverride(baseRateCard, parsed.rateCardOverride);

      const autoScalingResult = runAutoScalingSimulation(
        {
          minInstances: parsed.minInstances,
          maxInstances: parsed.maxInstances,
          initialInstances: parsed.initialInstances,
          scaleUpCpuThreshold: parsed.scaleUpCpuThreshold,
          scaleDownCpuThreshold: parsed.scaleDownCpuThreshold,
          cooldownHours: parsed.cooldownHours,
          instanceVcpu: parsed.instanceVcpu,
          instanceRamGb: parsed.instanceRamGb,
          instanceStorageGb: parsed.instanceStorageGb,
          sharedDatabases: parsed.sharedDatabases,
          sharedPlatformApps: parsed.sharedPlatformApps,
          simulationSpeed: parsed.simulationSpeed,
        },
        effectiveRateCard,
        parsed.workload
      );

      let savedSimulation = null;
      let savedResult = null;

      if (parsed.saveToHistory) {
        const avgConfig = {
          label: 'Auto-Scaled Average Capacity',
          vcpu: Math.max(
            1,
            Math.round(autoScalingResult.summary.avgInstances * parsed.instanceVcpu)
          ),
          ramGb: Math.round(autoScalingResult.summary.avgInstances * parsed.instanceRamGb),
          storageGb: Math.round(
            autoScalingResult.summary.avgInstances * parsed.instanceStorageGb
          ),
          dataTransferGb: Math.round(
            (autoScalingResult.summary.totalRequestsHandled * 30 * 0.002)
          ),
          databaseInstances: parsed.sharedDatabases,
          platformApps: parsed.sharedPlatformApps,
        };
        const costBreakdown = calculateMonthlyCost(avgConfig, effectiveRateCard);

        savedSimulation = await repo.createSimulation({
          name:
            parsed.name ||
            `24h Auto-Scaling (${parsed.minInstances}–${parsed.maxInstances} inst)`,
          notes:
            parsed.notes ||
            `Thresholds: up > ${parsed.scaleUpCpuThreshold}%, down < ${parsed.scaleDownCpuThreshold}%, cooldown ${parsed.cooldownHours}h.`,
          source: 'auto_scaling',
          rateCardId: effectiveRateCard.id,
          rateCardSnapshot: effectiveRateCard,
          config: avgConfig,
          costBreakdown,
          autoScalingParams: autoScalingResult.params,
          hasAutoScalingResult: true,
        });

        savedResult = await repo.saveSimulationResult({
          simulationId: savedSimulation.id,
          autoScaling: autoScalingResult,
        });
      }

      res.json({
        autoScaling: autoScalingResult,
        savedSimulation,
        savedResult,
      });
    })
  );

  // History CRUD for Simulations
  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const query = paginationQuerySchema.parse(req.query);
      const list = await repo.listSimulations(query);
      res.json(list);
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const sim = await repo.getSimulationById(String(req.params.id));
      if (!sim) throw new HttpError(404, 'Simulation not found.');
      const result = await repo.getSimulationResultBySimulationId(sim.id);
      res.json({ simulation: sim, autoScalingResult: result });
    })
  );

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const parsed = createSimulationRecordSchema.parse(req.body);
      const rateCard = parsed.rateCardId
        ? (await repo.getRateCardById(parsed.rateCardId)) ?? (await repo.getActiveRateCard())
        : await repo.getActiveRateCard();

      // Backend authoritatively computes billing — never trusts frontend totals
      const costBreakdown = calculateMonthlyCost(parsed.config, rateCard);

      const sim = await repo.createSimulation({
        name: parsed.name,
        notes: parsed.notes ?? '',
        source: parsed.autoScalingParams ? 'combined' : 'cost_calculator',
        rateCardId: rateCard.id,
        rateCardSnapshot: rateCard,
        config: parsed.config,
        costBreakdown,
        serviceModel: parsed.serviceModel,
        deploymentModel: parsed.deploymentModel,
        autoScalingParams: parsed.autoScalingParams,
        hasAutoScalingResult: Boolean(parsed.autoScalingParams),
      });

      let savedResult = null;
      if (parsed.autoScalingParams) {
        const autoScaling = runAutoScalingSimulation(parsed.autoScalingParams, rateCard);
        savedResult = await repo.saveSimulationResult({
          simulationId: sim.id,
          autoScaling,
        });
      }

      res.status(201).json({ simulation: sim, autoScalingResult: savedResult });
    })
  );

  router.put(
    '/:id',
    asyncHandler(async (req, res) => {
      const parsed = updateSimulationSchema.parse(req.body);
      const updated = await repo.updateSimulation(String(req.params.id), parsed);
      if (!updated) throw new HttpError(404, 'Simulation not found.');
      res.json(updated);
    })
  );

  router.delete(
    '/:id',
    asyncHandler(async (req, res) => {
      const deleted = await repo.deleteSimulation(String(req.params.id));
      if (!deleted) throw new HttpError(404, 'Simulation not found.');
      res.json({ deleted: true, id: req.params.id });
    })
  );

  return router;
}
