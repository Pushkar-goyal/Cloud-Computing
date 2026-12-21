import type {
  DeploymentAdvisorInput,
  DeploymentAdvisorResult,
  DeploymentModel,
  RuleContribution,
} from '../db/types.js';

const DEPLOYMENT_PROFILES: Record<
  DeploymentModel,
  {
    summary: string;
    reasons: string[];
    tradeOffs: string[];
  }
> = {
  'Public Cloud': {
    summary:
      'Resources are owned and operated by a third-party cloud provider and shared logically across tenants over the internet.',
    reasons: [
      'Lowest upfront capital expenditure with pay-per-use operational billing',
      'Near-instant elastic scalability across regions and availability zones',
      'Ideal for agile startups, public-facing web apps, and variable demand',
    ],
    tradeOffs: [
      'Multi-tenant shared physical infrastructure may not satisfy strict regulatory isolation rules',
      'Less direct physical control over hardware, hypervisors, and network egress',
      'Long-term steady high utilization can cost more than owned private hardware',
    ],
  },
  'Private Cloud': {
    summary:
      'Dedicated cloud infrastructure operated exclusively for a single organization, either on-premises or in an isolated hosted environment.',
    reasons: [
      'Maximum isolation, governance, and data sovereignty for confidential or regulated data',
      'Full hardware, network, and compliance customization',
      'Predictable performance without noisy-neighbor interference',
    ],
    tradeOffs: [
      'Highest capital and operational expenditure for hardware, cooling, and specialized admins',
      'Limited elasticity compared to hyperscale public clouds',
      'Slower procurement cycle when expanding capacity',
    ],
  },
  'Hybrid Cloud': {
    summary:
      'Combines private infrastructure (for sensitive or legacy systems) with public cloud (for elastic spikes and modern services).',
    reasons: [
      'Keeps regulated data on private infrastructure while bursting workloads to public cloud',
      'Enables phased modernization for enterprises with legacy on-premises systems',
      'Balances security compliance with elastic scalability and cost flexibility',
    ],
    tradeOffs: [
      'Higher architectural complexity: requires secure VPN/dedicated interconnects and unified IAM',
      'Dual-environment operations demand broader tooling and monitoring expertise',
      'Cross-environment data transfer costs and latency must be carefully managed',
    ],
  },
  'Community Cloud': {
    summary:
      'Shared infrastructure provisioned for exclusive use by a group of organizations with common compliance, mission, or research requirements.',
    reasons: [
      'Splits capital and compliance costs across partner institutions or agencies',
      'Enforces shared governance policies aligned with industry or academic consortium needs',
      'Offers stronger isolation than generic public cloud at lower cost than solo private cloud',
    ],
    tradeOffs: [
      'Governance decisions require coordination among multiple member organizations',
      'Smaller ecosystem of managed services compared to major public clouds',
      'Shared capacity planning still requires quotas and fair-use agreements',
    ],
  },
};

function addContribution(
  scores: Record<DeploymentModel, number>,
  breakdown: RuleContribution[],
  factor: string,
  selectedOption: string,
  points: Record<DeploymentModel, number>,
  rationale: string
) {
  scores['Public Cloud'] += points['Public Cloud'];
  scores['Private Cloud'] += points['Private Cloud'];
  scores['Hybrid Cloud'] += points['Hybrid Cloud'];
  scores['Community Cloud'] += points['Community Cloud'];
  breakdown.push({
    factor,
    selectedOption,
    rationale,
    points: { ...points },
  });
}

export function recommendDeploymentModel(
  input: DeploymentAdvisorInput
): DeploymentAdvisorResult {
  const scores: Record<DeploymentModel, number> = {
    'Public Cloud': 0,
    'Private Cloud': 0,
    'Hybrid Cloud': 0,
    'Community Cloud': 0,
  };
  const breakdown: RuleContribution[] = [];

  // 1. Security Needs
  const securityRules: Record<
    DeploymentAdvisorInput['securityNeeds'],
    { points: Record<DeploymentModel, number>; rationale: string }
  > = {
    low: {
      points: { 'Public Cloud': 4, 'Private Cloud': 0, 'Hybrid Cloud': 1, 'Community Cloud': 1 },
      rationale: 'Low security overhead makes cost-effective Public Cloud the natural fit.',
    },
    medium: {
      points: { 'Public Cloud': 3, 'Private Cloud': 1, 'Hybrid Cloud': 2, 'Community Cloud': 2 },
      rationale: 'Standard IAM, encryption, and TLS controls work cleanly on Public or Hybrid Cloud.',
    },
    high: {
      points: { 'Public Cloud': 1, 'Private Cloud': 3, 'Hybrid Cloud': 3, 'Community Cloud': 2 },
      rationale: 'Elevated security favors isolated Private or segmented Hybrid architectures.',
    },
    critical: {
      points: { 'Public Cloud': 0, 'Private Cloud': 5, 'Hybrid Cloud': 3, 'Community Cloud': 2 },
      rationale: 'Critical security demands single-tenant isolation typical of Private Cloud.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Security Needs',
    input.securityNeeds,
    securityRules[input.securityNeeds].points,
    securityRules[input.securityNeeds].rationale
  );

  // 2. Budget
  const budgetRules: Record<
    DeploymentAdvisorInput['budget'],
    { points: Record<DeploymentModel, number>; rationale: string }
  > = {
    low: {
      points: { 'Public Cloud': 4, 'Private Cloud': 0, 'Hybrid Cloud': 1, 'Community Cloud': 2 },
      rationale: 'Low budgets avoid private data-center CapEx via Public or cost-shared Community Cloud.',
    },
    medium: {
      points: { 'Public Cloud': 2, 'Private Cloud': 1, 'Hybrid Cloud': 3, 'Community Cloud': 3 },
      rationale: 'Medium budgets can support targeted Hybrid setups or shared Community clouds.',
    },
    high: {
      points: { 'Public Cloud': 1, 'Private Cloud': 4, 'Hybrid Cloud': 3, 'Community Cloud': 1 },
      rationale: 'High budgets can fund dedicated Private Cloud infrastructure and specialized staff.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Budget',
    input.budget,
    budgetRules[input.budget].points,
    budgetRules[input.budget].rationale
  );

  // 3. Data Sensitivity
  const sensitivityRules: Record<
    DeploymentAdvisorInput['dataSensitivity'],
    { points: Record<DeploymentModel, number>; rationale: string }
  > = {
    public: {
      points: { 'Public Cloud': 4, 'Private Cloud': 0, 'Hybrid Cloud': 1, 'Community Cloud': 1 },
      rationale: 'Public data requires no physical tenant isolation and thrives in Public Cloud.',
    },
    internal: {
      points: { 'Public Cloud': 3, 'Private Cloud': 1, 'Hybrid Cloud': 2, 'Community Cloud': 2 },
      rationale: 'Internal business data is routinely protected via encryption on Public or Hybrid Cloud.',
    },
    confidential: {
      points: { 'Public Cloud': 0, 'Private Cloud': 3, 'Hybrid Cloud': 4, 'Community Cloud': 2 },
      rationale: 'Confidential records benefit from keeping core storage private while keeping flexible compute.',
    },
    regulated: {
      points: { 'Public Cloud': 0, 'Private Cloud': 4, 'Hybrid Cloud': 3, 'Community Cloud': 3 },
      rationale: 'Strictly regulated datasets favor single-tenant Private or audited Community clouds.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Data Sensitivity',
    input.dataSensitivity,
    sensitivityRules[input.dataSensitivity].points,
    sensitivityRules[input.dataSensitivity].rationale
  );

  // 4. Infrastructure Control
  const controlRules: Record<
    DeploymentAdvisorInput['infrastructureControl'],
    { points: Record<DeploymentModel, number>; rationale: string }
  > = {
    minimal: {
      points: { 'Public Cloud': 4, 'Private Cloud': 0, 'Hybrid Cloud': 1, 'Community Cloud': 1 },
      rationale: 'Minimal infrastructure control aligns with provider-managed Public Cloud.',
    },
    moderate: {
      points: { 'Public Cloud': 2, 'Private Cloud': 1, 'Hybrid Cloud': 3, 'Community Cloud': 3 },
      rationale: 'Moderate governance aligns with Hybrid Cloud or jointly governed Community Cloud.',
    },
    full: {
      points: { 'Public Cloud': 0, 'Private Cloud': 5, 'Hybrid Cloud': 3, 'Community Cloud': 1 },
      rationale: 'Full physical and logical hardware control requires Private Cloud ownership.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Infrastructure Control',
    input.infrastructureControl,
    controlRules[input.infrastructureControl].points,
    controlRules[input.infrastructureControl].rationale
  );

  // 5. Scalability
  const scalabilityRules: Record<
    DeploymentAdvisorInput['scalability'],
    { points: Record<DeploymentModel, number>; rationale: string }
  > = {
    low: {
      points: { 'Public Cloud': 1, 'Private Cloud': 3, 'Hybrid Cloud': 1, 'Community Cloud': 2 },
      rationale: 'Static, predictable capacity reduces the need for massive hyperscale elasticity.',
    },
    moderate: {
      points: { 'Public Cloud': 2, 'Private Cloud': 2, 'Hybrid Cloud': 2, 'Community Cloud': 2 },
      rationale: 'Moderate growth can be accommodated cleanly by any deployment model.',
    },
    high: {
      points: { 'Public Cloud': 3, 'Private Cloud': 0, 'Hybrid Cloud': 4, 'Community Cloud': 1 },
      rationale: 'High variable demand benefits from Public Cloud elasticity or Hybrid cloud-bursting.',
    },
    elastic: {
      points: { 'Public Cloud': 5, 'Private Cloud': 0, 'Hybrid Cloud': 3, 'Community Cloud': 0 },
      rationale: 'Rapid, unpredictable elasticity is the defining strength of Public Cloud.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Scalability',
    input.scalability,
    scalabilityRules[input.scalability].points,
    scalabilityRules[input.scalability].rationale
  );

  // 6. Organizational Requirements
  const orgRules: Record<
    DeploymentAdvisorInput['organizationalRequirements'],
    { points: Record<DeploymentModel, number>; rationale: string }
  > = {
    startup_agile: {
      points: { 'Public Cloud': 5, 'Private Cloud': 0, 'Hybrid Cloud': 1, 'Community Cloud': 0 },
      rationale: 'Startups prioritize speed, zero CapEx, and managed services in Public Cloud.',
    },
    enterprise_legacy: {
      points: { 'Public Cloud': 0, 'Private Cloud': 2, 'Hybrid Cloud': 5, 'Community Cloud': 0 },
      rationale: 'Enterprises with existing data centers and legacy apps gain most from Hybrid Cloud.',
    },
    consortium_shared: {
      points: { 'Public Cloud': 0, 'Private Cloud': 1, 'Hybrid Cloud': 1, 'Community Cloud': 6 },
      rationale: 'Multi-organization consortia share mission and compliance costs in Community Cloud.',
    },
    government_research: {
      points: { 'Public Cloud': 0, 'Private Cloud': 3, 'Hybrid Cloud': 1, 'Community Cloud': 5 },
      rationale: 'Universities, labs, and public agencies commonly adopt audited Community or Private clouds.',
    },
    standard_business: {
      points: { 'Public Cloud': 3, 'Private Cloud': 1, 'Hybrid Cloud': 2, 'Community Cloud': 1 },
      rationale: 'Standard commercial workloads typically achieve the best ROI on Public or Hybrid Cloud.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Organizational Requirements',
    input.organizationalRequirements,
    orgRules[input.organizationalRequirements].points,
    orgRules[input.organizationalRequirements].rationale
  );

  const tieOrder: DeploymentModel[] = [
    'Public Cloud',
    'Hybrid Cloud',
    'Private Cloud',
    'Community Cloud',
  ];
  const ranked = [...tieOrder].sort((a, b) => scores[b] - scores[a]);
  const recommendedModel = ranked[0];
  const runnerUp = ranked[1];
  const confidenceGap = scores[recommendedModel] - scores[runnerUp];
  const profile = DEPLOYMENT_PROFILES[recommendedModel];

  const whyNotSelected = ranked.slice(1).map((model) => {
    const gap = scores[recommendedModel] - scores[model];
    const reasons = [
      `Scored ${scores[model]} points vs ${scores[recommendedModel]} for ${recommendedModel} (${gap} point difference).`,
    ];

    if (model === 'Public Cloud' && (input.dataSensitivity === 'regulated' || input.securityNeeds === 'critical')) {
      reasons.push('Multi-tenant public hosting conflicts with your strict isolation/regulatory requirement.');
    } else if (model === 'Private Cloud' && input.budget === 'low') {
      reasons.push('Dedicated private cloud hardware and operations exceed a low-budget profile.');
    } else if (model === 'Hybrid Cloud' && input.organizationalRequirements === 'startup_agile') {
      reasons.push('Managing two interconnected environments adds unnecessary complexity for an agile startup.');
    } else if (
      model === 'Community Cloud' &&
      input.organizationalRequirements !== 'consortium_shared' &&
      input.organizationalRequirements !== 'government_research'
    ) {
      reasons.push('No shared multi-institution or consortium mandate was specified.');
    } else {
      reasons.push(DEPLOYMENT_PROFILES[model].tradeOffs[0]);
    }

    return { model, score: scores[model], reasons };
  });

  return {
    engineType: 'deterministic_rule_based',
    recommendedModel,
    scores,
    confidenceGap,
    explanation:
      `Using deterministic rule-based scoring (not AI-generated), ${recommendedModel} ranked first ` +
      `with ${scores[recommendedModel]} points (${confidenceGap} point${confidenceGap === 1 ? '' : 's'} ahead of ${runnerUp}). ` +
      `${profile.summary}`,
    reasons: profile.reasons,
    tradeOffs: profile.tradeOffs,
    whyNotSelected,
    ruleBreakdown: breakdown,
    inputs: input,
    evaluatedAt: new Date().toISOString(),
  };
}
