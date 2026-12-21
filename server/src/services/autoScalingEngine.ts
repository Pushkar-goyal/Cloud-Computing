import type {
  AutoScalingParams,
  AutoScalingResult,
  HourlySimulationSnapshot,
  HourlyWorkloadPoint,
  RateCardDoc,
  ScalingEvent,
} from '../db/types.js';
import { HOURS_PER_MONTH, roundCurrency, roundRate } from './rateCardService.js';

/**
 * Deterministic 24-hour academic workload profile.
 * Produces identical, reproducible results for any given configuration.
 * Represents a university portal / SaaS web platform diurnal load curve.
 */
export const DEFAULT_24H_WORKLOAD: HourlyWorkloadPoint[] = [
  { hour: 0, incomingRequests: 110, baseCpuDemand: 42, baseMemoryDemand: 48 },
  { hour: 1, incomingRequests: 85, baseCpuDemand: 36, baseMemoryDemand: 44 },
  { hour: 2, incomingRequests: 70, baseCpuDemand: 32, baseMemoryDemand: 40 },
  { hour: 3, incomingRequests: 65, baseCpuDemand: 30, baseMemoryDemand: 38 },
  { hour: 4, incomingRequests: 75, baseCpuDemand: 34, baseMemoryDemand: 42 },
  { hour: 5, incomingRequests: 120, baseCpuDemand: 48, baseMemoryDemand: 52 },
  { hour: 6, incomingRequests: 240, baseCpuDemand: 90, baseMemoryDemand: 76 },
  { hour: 7, incomingRequests: 420, baseCpuDemand: 155, baseMemoryDemand: 118 },
  { hour: 8, incomingRequests: 680, baseCpuDemand: 240, baseMemoryDemand: 175 },
  { hour: 9, incomingRequests: 960, baseCpuDemand: 335, baseMemoryDemand: 230 },
  { hour: 10, incomingRequests: 1240, baseCpuDemand: 430, baseMemoryDemand: 295 },
  { hour: 11, incomingRequests: 1380, baseCpuDemand: 475, baseMemoryDemand: 325 },
  { hour: 12, incomingRequests: 1120, baseCpuDemand: 385, baseMemoryDemand: 270 },
  { hour: 13, incomingRequests: 920, baseCpuDemand: 320, baseMemoryDemand: 225 },
  { hour: 14, incomingRequests: 840, baseCpuDemand: 290, baseMemoryDemand: 205 },
  { hour: 15, incomingRequests: 760, baseCpuDemand: 265, baseMemoryDemand: 190 },
  { hour: 16, incomingRequests: 880, baseCpuDemand: 305, baseMemoryDemand: 215 },
  { hour: 17, incomingRequests: 1180, baseCpuDemand: 410, baseMemoryDemand: 280 },
  { hour: 18, incomingRequests: 1420, baseCpuDemand: 495, baseMemoryDemand: 340 },
  { hour: 19, incomingRequests: 1310, baseCpuDemand: 455, baseMemoryDemand: 315 },
  { hour: 20, incomingRequests: 980, baseCpuDemand: 340, baseMemoryDemand: 240 },
  { hour: 21, incomingRequests: 620, baseCpuDemand: 215, baseMemoryDemand: 160 },
  { hour: 22, incomingRequests: 310, baseCpuDemand: 108, baseMemoryDemand: 90 },
  { hour: 23, incomingRequests: 150, baseCpuDemand: 52, baseMemoryDemand: 56 },
];

function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, '0')}:00`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Deterministic 24-hour Auto-Scaling Engine
 *
 * Rules:
 * 1. Evaluate CPU utilization = clamp(baseCpuDemand / activeInstances, 4, 100)
 * 2. Compute Memory utilization = clamp(18 + baseMemoryDemand / activeInstances, 18, 99)
 * 3. Compute hourly cost = activeInstances * instanceHourlyRate + sharedOverheadHourlyRate
 * 4. Scale-Up: If CPU > scaleUpCpuThreshold:
 *      - Reset lowCpuStreak = 0
 *      - If activeInstances >= maxInstances: emit clamped_max (no change)
 *      - Else if cooldownRemaining > 0: emit suppressed_cooldown (no change)
 *      - Else: add 1 instance, set cooldownRemaining = cooldownHours
 * 5. Scale-Down: If CPU < scaleDownCpuThreshold:
 *      - Increment lowCpuStreak += 1
 *      - Only attempt scale-down once lowCpuStreak >= cooldownHours
 *      - If activeInstances <= minInstances: emit clamped_min (no change)
 *      - Else if cooldownRemaining > 0: emit suppressed_cooldown (no change)
 *      - Else: remove 1 instance, set cooldownRemaining = cooldownHours, reset lowCpuStreak = 0
 * 6. Deadband (scaleDown <= CPU <= scaleUp): reset lowCpuStreak = 0, no scaling change.
 * 7. Cooldown ticks down by 1 at the end of hours where no scaling action fired.
 */
export function runAutoScalingSimulation(
  params: AutoScalingParams,
  rateCard: RateCardDoc,
  customWorkload?: HourlyWorkloadPoint[]
): AutoScalingResult {
  const workload = (customWorkload ?? DEFAULT_24H_WORKLOAD)
    .slice()
    .sort((a, b) => a.hour - b.hour);

  const instanceMonthlyRate = roundCurrency(
    params.instanceVcpu * rateCard.cpuRatePerVcpuMonth +
      params.instanceRamGb * rateCard.ramRatePerGbMonth +
      params.instanceStorageGb * rateCard.storageRatePerGbMonth
  );
  const instanceHourlyRate = roundRate(instanceMonthlyRate / HOURS_PER_MONTH);

  const sharedMonthlyOverhead = roundCurrency(
    params.sharedDatabases * rateCard.databaseRatePerInstanceMonth +
      params.sharedPlatformApps * rateCard.platformRatePerAppMonth
  );
  const sharedOverheadHourlyRate = roundRate(sharedMonthlyOverhead / HOURS_PER_MONTH);

  let activeInstances = clamp(
    params.initialInstances,
    params.minInstances,
    params.maxInstances
  );
  let cooldownRemaining = 0;
  let lowCpuStreak = 0;
  let cumulativeCost = 0;
  let totalComputeCost = 0;
  let totalSharedCost = 0;
  let totalScaleUpEvents = 0;
  let totalScaleDownEvents = 0;
  let totalRequestsHandled = 0;
  let peakCpu = 0;
  let cpuSum = 0;
  let peakMem = 0;
  let peakInstances = activeInstances;
  let minObservedInstances = activeInstances;
  let instancesSum = 0;

  const snapshots: HourlySimulationSnapshot[] = [];
  const events: ScalingEvent[] = [];

  for (const point of workload) {
    const hourLabel = formatHour(point.hour);
    const cpuUtilization = round1(clamp(point.baseCpuDemand / activeInstances, 4, 100));
    const memoryUtilization = round1(clamp(18 + point.baseMemoryDemand / activeInstances, 18, 99));

    const computeHourlyCost = roundRate(activeInstances * instanceHourlyRate);
    const hourlyCost = roundRate(computeHourlyCost + sharedOverheadHourlyRate);
    totalComputeCost += computeHourlyCost;
    totalSharedCost += sharedOverheadHourlyRate;
    cumulativeCost += hourlyCost;
    totalRequestsHandled += point.incomingRequests;

    peakCpu = Math.max(peakCpu, cpuUtilization);
    cpuSum += cpuUtilization;
    peakMem = Math.max(peakMem, memoryUtilization);
    peakInstances = Math.max(peakInstances, activeInstances);
    minObservedInstances = Math.min(minObservedInstances, activeInstances);
    instancesSum += activeInstances;

    let nextHourInstances = activeInstances;
    let action: HourlySimulationSnapshot['action'] = 'none';
    let note = 'Within target utilization band.';
    let scaledThisHour = false;

    if (cpuUtilization > params.scaleUpCpuThreshold) {
      lowCpuStreak = 0;
      if (activeInstances >= params.maxInstances) {
        action = 'clamped_max';
        note = `CPU ${cpuUtilization}% > ${params.scaleUpCpuThreshold}%, already at max (${params.maxInstances}) instances.`;
        events.push({
          hour: point.hour,
          hourLabel,
          action: 'clamped_max',
          fromInstances: activeInstances,
          toInstances: activeInstances,
          cpuUtilization,
          reason: note,
        });
      } else if (cooldownRemaining > 0) {
        action = 'suppressed_cooldown';
        note = `CPU ${cpuUtilization}% > ${params.scaleUpCpuThreshold}%, scale-up deferred (cooldown: ${cooldownRemaining}h left).`;
        events.push({
          hour: point.hour,
          hourLabel,
          action: 'suppressed_cooldown',
          fromInstances: activeInstances,
          toInstances: activeInstances,
          cpuUtilization,
          reason: note,
        });
      } else {
        nextHourInstances = Math.min(params.maxInstances, activeInstances + 1);
        action = 'scale_up';
        totalScaleUpEvents += 1;
        scaledThisHour = true;
        cooldownRemaining = params.cooldownHours;
        note = `CPU ${cpuUtilization}% exceeded upper threshold (${params.scaleUpCpuThreshold}%). Added 1 instance.`;
        events.push({
          hour: point.hour,
          hourLabel,
          action: 'scale_up',
          fromInstances: activeInstances,
          toInstances: nextHourInstances,
          cpuUtilization,
          reason: note,
        });
      }
    } else if (cpuUtilization < params.scaleDownCpuThreshold) {
      lowCpuStreak += 1;
      if (lowCpuStreak >= params.cooldownHours) {
        if (activeInstances <= params.minInstances) {
          action = 'clamped_min';
          note = `CPU ${cpuUtilization}% < ${params.scaleDownCpuThreshold}% for ${lowCpuStreak}h, already at min (${params.minInstances}) instances.`;
          events.push({
            hour: point.hour,
            hourLabel,
            action: 'clamped_min',
            fromInstances: activeInstances,
            toInstances: activeInstances,
            cpuUtilization,
            reason: note,
          });
        } else if (cooldownRemaining > 0) {
          action = 'suppressed_cooldown';
          note = `CPU ${cpuUtilization}% below lower threshold, scale-down deferred (cooldown: ${cooldownRemaining}h left).`;
          events.push({
            hour: point.hour,
            hourLabel,
            action: 'suppressed_cooldown',
            fromInstances: activeInstances,
            toInstances: activeInstances,
            cpuUtilization,
            reason: note,
          });
        } else {
          nextHourInstances = Math.max(params.minInstances, activeInstances - 1);
          action = 'scale_down';
          totalScaleDownEvents += 1;
          scaledThisHour = true;
          cooldownRemaining = params.cooldownHours;
          lowCpuStreak = 0;
          note = `CPU ${cpuUtilization}% remained below ${params.scaleDownCpuThreshold}% for ${params.cooldownHours}h. Removed 1 instance.`;
          events.push({
            hour: point.hour,
            hourLabel,
            action: 'scale_down',
            fromInstances: activeInstances,
            toInstances: nextHourInstances,
            cpuUtilization,
            reason: note,
          });
        }
      } else {
        note = `CPU ${cpuUtilization}% < ${params.scaleDownCpuThreshold}% (${lowCpuStreak}/${params.cooldownHours}h sustained before scale-down).`;
      }
    } else {
      lowCpuStreak = 0;
    }

    snapshots.push({
      hour: point.hour,
      hourLabel,
      incomingRequests: point.incomingRequests,
      cpuUtilization,
      memoryUtilization,
      activeInstances,
      nextHourInstances,
      scaleUpCount: totalScaleUpEvents,
      scaleDownCount: totalScaleDownEvents,
      computeHourlyCost: roundCurrency(computeHourlyCost),
      sharedOverheadHourlyCost: roundCurrency(sharedOverheadHourlyRate),
      hourlyCost: roundCurrency(hourlyCost),
      cumulativeCost: roundCurrency(cumulativeCost),
      cooldownRemaining,
      lowCpuStreak,
      action,
      note,
    });

    if (!scaledThisHour && cooldownRemaining > 0) {
      cooldownRemaining -= 1;
    }
    activeInstances = nextHourInstances;
  }

  const total24hComputeCost = roundCurrency(totalComputeCost);
  const total24hSharedCost = roundCurrency(totalSharedCost);
  const total24hCost = roundCurrency(cumulativeCost);
  const projected30DayCost = roundCurrency(total24hCost * 30);

  const staticMaxBaseline24hCost = roundCurrency(
    24 * (params.maxInstances * instanceHourlyRate + sharedOverheadHourlyRate)
  );
  const staticMinBaseline24hCost = roundCurrency(
    24 * (params.minInstances * instanceHourlyRate + sharedOverheadHourlyRate)
  );
  const savingsVsStaticMax = roundCurrency(staticMaxBaseline24hCost - total24hCost);
  const savingsPercentVsStaticMax =
    staticMaxBaseline24hCost > 0
      ? round1((savingsVsStaticMax / staticMaxBaseline24hCost) * 100)
      : 0;

  return {
    params,
    rateCardId: rateCard.id,
    rateCardName: rateCard.name,
    workload,
    snapshots,
    events,
    summary: {
      total24hComputeCost,
      total24hSharedCost,
      total24hCost,
      projected30DayCost,
      staticMaxBaseline24hCost,
      staticMinBaseline24hCost,
      savingsVsStaticMax,
      savingsPercentVsStaticMax,
      instanceMonthlyRate,
      instanceHourlyRate,
      sharedOverheadHourlyRate,
      totalScaleUpEvents,
      totalScaleDownEvents,
      peakCpuUtilization: round1(peakCpu),
      avgCpuUtilization: round1(cpuSum / workload.length),
      peakMemoryUtilization: round1(peakMem),
      peakInstances,
      avgInstances: round1(instancesSum / workload.length),
      minObservedInstances,
      totalRequestsHandled,
    },
    algorithmNotes: [
      `Instance base monthly cost = (${params.instanceVcpu} vCPU × ₹${rateCard.cpuRatePerVcpuMonth}) + (${params.instanceRamGb} GB RAM × ₹${rateCard.ramRatePerGbMonth}) + (${params.instanceStorageGb} GB Storage × ₹${rateCard.storageRatePerGbMonth}) = ₹${instanceMonthlyRate.toFixed(2)}/mo.`,
      `Hourly compute rate = ₹${instanceMonthlyRate.toFixed(2)} / ${HOURS_PER_MONTH} hours = ₹${instanceHourlyRate.toFixed(4)}/instance/hr.`,
      `Scale-up triggers when CPU > ${params.scaleUpCpuThreshold}% and cooldown = 0 (clamped at max ${params.maxInstances}).`,
      `Scale-down triggers only after CPU < ${params.scaleDownCpuThreshold}% for ${params.cooldownHours} consecutive hour(s) and cooldown = 0 (clamped at min ${params.minInstances}).`,
      `Cooldown period of ${params.cooldownHours} hour(s) prevents rapid instance oscillation (flapping).`,
    ],
    simulatedAt: new Date().toISOString(),
  };
}
