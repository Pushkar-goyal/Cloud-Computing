import type { RateCardDoc } from '../db/types.js';

export const DEFAULT_ABES_RATE_CARD_VALUES = {
  name: 'ABES Cloud Rate Card',
  description:
    'Fictional academic simulation rate card created for CloudWise coursework. Values are illustrative and do NOT represent real cloud provider market pricing.',
  currency: 'INR' as const,
  cpuRatePerVcpuMonth: 250,
  ramRatePerGbMonth: 100,
  storageRatePerGbMonth: 5,
  dataTransferRatePerGb: 2,
  databaseRatePerInstanceMonth: 500,
  platformRatePerAppMonth: 300,
};

export const HOURS_PER_MONTH = 720; // 30 days × 24 hours (explicit academic billing basis)

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundRate(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000;
}

export function mergeRateCardOverride(
  base: RateCardDoc,
  override?: Partial<{
    name: string;
    description: string;
    currency: 'INR';
    cpuRatePerVcpuMonth: number;
    ramRatePerGbMonth: number;
    storageRatePerGbMonth: number;
    dataTransferRatePerGb: number;
    databaseRatePerInstanceMonth: number;
    platformRatePerAppMonth: number;
  }>
): RateCardDoc {
  if (!override) return base;
  return {
    ...base,
    name: override.name ?? `${base.name} (Custom Preview)`,
    description: override.description ?? base.description,
    currency: 'INR',
    cpuRatePerVcpuMonth: override.cpuRatePerVcpuMonth ?? base.cpuRatePerVcpuMonth,
    ramRatePerGbMonth: override.ramRatePerGbMonth ?? base.ramRatePerGbMonth,
    storageRatePerGbMonth: override.storageRatePerGbMonth ?? base.storageRatePerGbMonth,
    dataTransferRatePerGb: override.dataTransferRatePerGb ?? base.dataTransferRatePerGb,
    databaseRatePerInstanceMonth:
      override.databaseRatePerInstanceMonth ?? base.databaseRatePerInstanceMonth,
    platformRatePerAppMonth: override.platformRatePerAppMonth ?? base.platformRatePerAppMonth,
  };
}
