import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { HourlyWorkloadPoint, RateCardDoc } from '../src/db/types.js';
import {
  DEFAULT_24H_WORKLOAD,
  runAutoScalingSimulation,
} from '../src/services/autoScalingEngine.js';
import { DEFAULT_ABES_RATE_CARD_VALUES } from '../src/services/rateCardService.js';

const testRateCard: RateCardDoc = {
  id: 'abes-default',
  ...DEFAULT_ABES_RATE_CARD_VALUES,
  isDefault: true,
  isFictionalAcademic: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('24-Hour Auto-Scaling Engine', () => {
  const defaultParams = {
    minInstances: 2,
    maxInstances: 8,
    initialInstances: 2,
    scaleUpCpuThreshold: 70,
    scaleDownCpuThreshold: 30,
    cooldownHours: 2,
    instanceVcpu: 2,
    instanceRamGb: 4,
    instanceStorageGb: 20,
    sharedDatabases: 1,
    sharedPlatformApps: 0,
    simulationSpeed: '1x' as const,
  };

  it('is 100% deterministic for identical configurations', () => {
    const runA = runAutoScalingSimulation(defaultParams, testRateCard);
    const runB = runAutoScalingSimulation(defaultParams, testRateCard);

    assert.equal(runA.snapshots.length, 24);
    assert.deepEqual(runA.snapshots, runB.snapshots);
    assert.deepEqual(runA.events, runB.events);
    assert.deepEqual(runA.summary, runB.summary);
  });

  it('never breaches minimum or maximum instance boundaries', () => {
    const result = runAutoScalingSimulation(
      { ...defaultParams, minInstances: 2, maxInstances: 4, initialInstances: 2 },
      testRateCard
    );

    for (const snap of result.snapshots) {
      assert.ok(snap.activeInstances >= 2, `Hour ${snap.hour} dropped below min`);
      assert.ok(snap.activeInstances <= 4, `Hour ${snap.hour} exceeded max`);
    }
    assert.ok(result.events.some((e) => e.action === 'clamped_max'));
  });

  it('respects cooldown period and avoids rapid oscillation', () => {
    const result = runAutoScalingSimulation(
      { ...defaultParams, cooldownHours: 3 },
      testRateCard
    );

    const scalingActions = result.events.filter(
      (e) => e.action === 'scale_up' || e.action === 'scale_down'
    );
    for (let i = 1; i < scalingActions.length; i++) {
      const gap = scalingActions[i].hour - scalingActions[i - 1].hour;
      assert.ok(
        gap > 3,
        `Cooldown violated: events at hour ${scalingActions[i - 1].hour} and ${scalingActions[i].hour}`
      );
    }
  });

  it('requires sustained low CPU for cooldownHours before scaling down', () => {
    const lowWorkload: HourlyWorkloadPoint[] = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      incomingRequests: 50,
      baseCpuDemand: 20, // very low across 4 instances -> 5% CPU
      baseMemoryDemand: 30,
    }));

    const result = runAutoScalingSimulation(
      {
        ...defaultParams,
        minInstances: 1,
        maxInstances: 6,
        initialInstances: 4,
        cooldownHours: 2,
      },
      testRateCard,
      lowWorkload
    );

    // First hour should NOT scale down because streak is only 1/2
    assert.equal(result.snapshots[0].action, 'none');
    assert.equal(result.snapshots[0].lowCpuStreak, 1);
    // Second hour completes the 2-hour streak and triggers scale_down
    assert.equal(result.snapshots[1].action, 'scale_down');
    assert.equal(result.snapshots[1].nextHourInstances, 3);
  });

  it('accumulates hourly costs accurately and computes savings vs static max', () => {
    const result = runAutoScalingSimulation(defaultParams, testRateCard, DEFAULT_24H_WORKLOAD);
    const sumHourly = result.snapshots.reduce((acc, s) => acc + s.hourlyCost, 0);
    assert.ok(Math.abs(sumHourly - result.summary.total24hCost) < 0.05);
    assert.equal(
      result.snapshots[23].cumulativeCost,
      result.summary.total24hCost
    );
    assert.ok(result.summary.total24hCost < result.summary.staticMaxBaseline24hCost);
    assert.ok(result.summary.savingsVsStaticMax > 0);
  });
});
