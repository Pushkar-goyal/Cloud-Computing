import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { RateCardDoc } from '../src/db/types.js';
import {
  calculateMonthlyCost,
  compareConfigurations,
} from '../src/services/costCalculatorService.js';
import { DEFAULT_ABES_RATE_CARD_VALUES } from '../src/services/rateCardService.js';

const testRateCard: RateCardDoc = {
  id: 'abes-default',
  ...DEFAULT_ABES_RATE_CARD_VALUES,
  isDefault: true,
  isFictionalAcademic: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('ABES Cloud Cost Calculator', () => {
  it('computes exact monthly, annual, and itemized totals using default ABES rates', () => {
    const result = calculateMonthlyCost(
      {
        vcpu: 4,
        ramGb: 8,
        storageGb: 100,
        dataTransferGb: 250,
        databaseInstances: 2,
        platformApps: 1,
      },
      testRateCard
    );

    // 4*250 + 8*100 + 100*5 + 250*2 + 2*500 + 1*300 = 1000 + 800 + 500 + 500 + 1000 + 300 = 4100
    assert.equal(result.monthlyTotal, 4100);
    assert.equal(result.annualEstimate, 49200);
    assert.equal(result.items.length, 6);
    assert.equal(result.items[0].subtotal, 1000);
    assert.equal(result.items[1].subtotal, 800);
    assert.equal(result.items[2].subtotal, 500);
    assert.equal(result.items[3].subtotal, 500);
    assert.equal(result.items[4].subtotal, 1000);
    assert.equal(result.items[5].subtotal, 300);
  });

  it('handles zero optional resources accurately', () => {
    const result = calculateMonthlyCost(
      {
        vcpu: 1,
        ramGb: 1,
        storageGb: 0,
        dataTransferGb: 0,
        databaseInstances: 0,
        platformApps: 0,
      },
      testRateCard
    );
    assert.equal(result.monthlyTotal, 350);
    assert.equal(result.annualEstimate, 4200);
    assert.equal(result.hourlyEstimate, 0.49);
  });

  it('reflects custom edited rate cards immediately', () => {
    const customCard: RateCardDoc = {
      ...testRateCard,
      cpuRatePerVcpuMonth: 300,
      ramRatePerGbMonth: 150,
    };
    const result = calculateMonthlyCost(
      {
        vcpu: 2,
        ramGb: 4,
        storageGb: 20,
        dataTransferGb: 50,
        databaseInstances: 1,
        platformApps: 0,
      },
      customCard
    );
    // 2*300 + 4*150 + 20*5 + 50*2 + 1*500 + 0 = 600 + 600 + 100 + 100 + 500 = 1900
    assert.equal(result.monthlyTotal, 1900);
  });

  it('compares multiple configurations and calculates exact spread', () => {
    const comparison = compareConfigurations(
      [
        {
          label: 'Starter',
          vcpu: 2,
          ramGb: 4,
          storageGb: 40,
          dataTransferGb: 100,
          databaseInstances: 1,
          platformApps: 1,
        },
        {
          label: 'Scale',
          vcpu: 8,
          ramGb: 16,
          storageGb: 200,
          dataTransferGb: 500,
          databaseInstances: 2,
          platformApps: 2,
        },
      ],
      testRateCard
    );

    // Starter: 500 + 400 + 200 + 200 + 500 + 300 = 2100
    // Scale: 2000 + 1600 + 1000 + 1000 + 1000 + 600 = 7200
    assert.equal(comparison.lowestCostLabel, 'Starter');
    assert.equal(comparison.highestCostLabel, 'Scale');
    assert.equal(comparison.maxMonthlySpread, 5100);
    assert.equal(comparison.items[0].deltaFromLowest, 0);
    assert.equal(comparison.items[1].deltaFromLowest, 5100);
  });
});
