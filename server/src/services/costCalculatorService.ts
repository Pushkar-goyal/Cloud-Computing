import type {
  CostCalculationResult,
  CostLineItem,
  RateCardDoc,
  ResourceConfig,
} from '../db/types.js';
import { HOURS_PER_MONTH, roundCurrency } from './rateCardService.js';

/**
 * Authoritative ABES Cloud Cost Calculator formula:
 * Monthly Cost =
 *   (vCPU × CPU Rate) +
 *   (RAM × RAM Rate) +
 *   (Storage × Storage Rate) +
 *   (Data Transfer × Transfer Rate) +
 *   (Database Instances × Database Rate) +
 *   (Platform Applications × Platform Rate)
 */
export function calculateMonthlyCost(
  config: ResourceConfig,
  rateCard: RateCardDoc
): CostCalculationResult {
  const rawItems = [
    {
      key: 'vcpu',
      label: 'Virtual CPU',
      quantity: config.vcpu,
      unit: 'vCPU',
      rate: rateCard.cpuRatePerVcpuMonth,
      subtotal: roundCurrency(config.vcpu * rateCard.cpuRatePerVcpuMonth),
    },
    {
      key: 'ram',
      label: 'Memory (RAM)',
      quantity: config.ramGb,
      unit: 'GB',
      rate: rateCard.ramRatePerGbMonth,
      subtotal: roundCurrency(config.ramGb * rateCard.ramRatePerGbMonth),
    },
    {
      key: 'storage',
      label: 'Block Storage',
      quantity: config.storageGb,
      unit: 'GB',
      rate: rateCard.storageRatePerGbMonth,
      subtotal: roundCurrency(config.storageGb * rateCard.storageRatePerGbMonth),
    },
    {
      key: 'transfer',
      label: 'Data Transfer',
      quantity: config.dataTransferGb,
      unit: 'GB',
      rate: rateCard.dataTransferRatePerGb,
      subtotal: roundCurrency(config.dataTransferGb * rateCard.dataTransferRatePerGb),
    },
    {
      key: 'database',
      label: 'Managed Database',
      quantity: config.databaseInstances,
      unit: 'instance',
      rate: rateCard.databaseRatePerInstanceMonth,
      subtotal: roundCurrency(config.databaseInstances * rateCard.databaseRatePerInstanceMonth),
    },
    {
      key: 'platform',
      label: 'Platform Service',
      quantity: config.platformApps,
      unit: 'app',
      rate: rateCard.platformRatePerAppMonth,
      subtotal: roundCurrency(config.platformApps * rateCard.platformRatePerAppMonth),
    },
  ];

  const monthlyTotal = roundCurrency(
    rawItems.reduce((sum, item) => sum + item.subtotal, 0)
  );

  const items: CostLineItem[] = rawItems.map((item) => ({
    ...item,
    percentageOfTotal:
      monthlyTotal > 0 ? roundCurrency((item.subtotal / monthlyTotal) * 100) : 0,
  }));

  const annualEstimate = roundCurrency(monthlyTotal * 12);
  const hourlyEstimate = roundCurrency(monthlyTotal / HOURS_PER_MONTH);

  const formulaSummary =
    `(${config.vcpu} × ₹${rateCard.cpuRatePerVcpuMonth}) + ` +
    `(${config.ramGb} × ₹${rateCard.ramRatePerGbMonth}) + ` +
    `(${config.storageGb} × ₹${rateCard.storageRatePerGbMonth}) + ` +
    `(${config.dataTransferGb} × ₹${rateCard.dataTransferRatePerGb}) + ` +
    `(${config.databaseInstances} × ₹${rateCard.databaseRatePerInstanceMonth}) + ` +
    `(${config.platformApps} × ₹${rateCard.platformRatePerAppMonth}) = ₹${monthlyTotal.toFixed(2)}`;

  return {
    currency: 'INR',
    rateCardId: rateCard.id,
    rateCardName: rateCard.name,
    isFictionalAcademic: true,
    hoursPerMonth: HOURS_PER_MONTH,
    config,
    items,
    monthlyTotal,
    annualEstimate,
    hourlyEstimate,
    formulaSummary,
  };
}

export function compareConfigurations(
  configurations: Array<ResourceConfig & { label: string }>,
  rateCard: RateCardDoc
) {
  const results = configurations.map((cfg) => ({
    label: cfg.label,
    calculation: calculateMonthlyCost(cfg, rateCard),
  }));

  const sortedByCost = [...results].sort(
    (a, b) => a.calculation.monthlyTotal - b.calculation.monthlyTotal
  );
  const lowestCost = sortedByCost[0]?.calculation.monthlyTotal ?? 0;
  const highestCost = sortedByCost[sortedByCost.length - 1]?.calculation.monthlyTotal ?? 0;

  return {
    rateCardId: rateCard.id,
    rateCardName: rateCard.name,
    currency: 'INR' as const,
    lowestCostLabel: sortedByCost[0]?.label ?? '',
    highestCostLabel: sortedByCost[sortedByCost.length - 1]?.label ?? '',
    maxMonthlySpread: roundCurrency(highestCost - lowestCost),
    items: results.map((entry) => ({
      ...entry,
      deltaFromLowest: roundCurrency(entry.calculation.monthlyTotal - lowestCost),
      percentAboveLowest:
        lowestCost > 0
          ? roundCurrency(((entry.calculation.monthlyTotal - lowestCost) / lowestCost) * 100)
          : 0,
    })),
  };
}
