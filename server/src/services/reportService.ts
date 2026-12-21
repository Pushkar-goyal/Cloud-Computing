import type {
  RecommendationHistoryDoc,
  RateCardDoc,
  SimulationDoc,
  SimulationResultDoc,
} from '../db/types.js';

export interface CloudWiseReportPayload {
  generatedAt: string;
  title: string;
  disclaimer: string;
  simulation: SimulationDoc | null;
  autoScalingResult: SimulationResultDoc | null;
  latestServiceRecommendation: RecommendationHistoryDoc | null;
  latestDeploymentRecommendation: RecommendationHistoryDoc | null;
  rateCard: RateCardDoc;
  finalSummary: string;
}

export function buildReportPayload(params: {
  simulation: SimulationDoc | null;
  autoScalingResult: SimulationResultDoc | null;
  latestServiceRecommendation: RecommendationHistoryDoc | null;
  latestDeploymentRecommendation: RecommendationHistoryDoc | null;
  rateCard: RateCardDoc;
}): CloudWiseReportPayload {
  const parts: string[] = [];

  if (params.latestServiceRecommendation) {
    const res = params.latestServiceRecommendation.result as { recommendedModel?: string };
    parts.push(`Recommended service model: ${res.recommendedModel ?? 'N/A'}.`);
  }
  if (params.latestDeploymentRecommendation) {
    const res = params.latestDeploymentRecommendation.result as { recommendedModel?: string };
    parts.push(`Recommended deployment model: ${res.recommendedModel ?? 'N/A'}.`);
  }
  if (params.simulation) {
    parts.push(
      `Simulated monthly bill (${params.simulation.rateCardSnapshot.name}): ₹${params.simulation.costBreakdown.monthlyTotal.toFixed(2)} ` +
        `(Annual estimate: ₹${params.simulation.costBreakdown.annualEstimate.toFixed(2)}).`
    );
  }
  if (params.autoScalingResult) {
    const s = params.autoScalingResult.autoScaling.summary;
    parts.push(
      `24-hour auto-scaling cost: ₹${s.total24hCost.toFixed(2)} ` +
        `(${s.totalScaleUpEvents} scale-up, ${s.totalScaleDownEvents} scale-down events; ` +
        `saved ₹${s.savingsVsStaticMax.toFixed(2)} or ${s.savingsPercentVsStaticMax}% vs static max capacity).`
    );
  }

  if (parts.length === 0) {
    parts.push(
      'Run the Service Advisor, Deployment Advisor, Cost Calculator, or 24-Hour Auto-Scaling Simulator to populate a full advisory report.'
    );
  }

  return {
    generatedAt: new Date().toISOString(),
    title: params.simulation
      ? `CloudWise Report — ${params.simulation.name}`
      : 'CloudWise Advisory Summary Report',
    disclaimer:
      'Academic simulation using the fictional ABES Cloud Rate Card. All billing values are illustrative and do NOT represent real market prices.',
    simulation: params.simulation,
    autoScalingResult: params.autoScalingResult,
    latestServiceRecommendation: params.latestServiceRecommendation,
    latestDeploymentRecommendation: params.latestDeploymentRecommendation,
    rateCard: params.rateCard,
    finalSummary: parts.join(' '),
  };
}
