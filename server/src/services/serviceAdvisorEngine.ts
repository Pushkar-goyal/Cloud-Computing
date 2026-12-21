import type {
  RuleContribution,
  ServiceAdvisorInput,
  ServiceAdvisorResult,
  ServiceModel,
} from '../db/types.js';

const MODEL_PROFILES: Record<
  ServiceModel,
  {
    summary: string;
    advantages: string[];
    limitations: string[];
    tradeOffNote: string;
  }
> = {
  IaaS: {
    summary:
      'Infrastructure as a Service provides virtualized compute, networking, and storage with maximum OS- and runtime-level control.',
    advantages: [
      'Full control over operating system, kernel parameters, custom networking, and security agents',
      'Best fit for custom architectures, legacy workloads, specialized ML pipelines, and strict compliance boundaries',
      'Avoids vendor runtime lock-in by letting teams run any container, VM image, or custom stack',
    ],
    limitations: [
      'Highest operational overhead: team must patch OS, manage firewalls, backups, and scaling scripts',
      'Requires stronger cloud infrastructure and DevOps expertise',
      'Longer setup time from empty VM to production application',
    ],
    tradeOffNote:
      'Greater flexibility and infrastructure control come at the cost of higher maintenance responsibility and expertise demands.',
  },
  PaaS: {
    summary:
      'Platform as a Service abstracts servers, OS patching, and scaling infrastructure so teams deploy application code and APIs directly.',
    advantages: [
      'Faster development and deployment velocity without managing virtual machines or OS patches',
      'Built-in auto-scaling, TLS, CI/CD hooks, and managed runtime environments',
      'Strong balance between custom application logic and low operational toil',
    ],
    limitations: [
      'Less control over low-level OS configuration, kernel tuning, and custom network topologies',
      'Potential platform lock-in for proprietary buildpacks, serverless triggers, or managed add-ons',
      'Can become more expensive than raw IaaS at extreme steady-state scale',
    ],
    tradeOffNote:
      'Optimizes developer productivity by trading away low-level infrastructure access.',
  },
  SaaS: {
    summary:
      'Software as a Service delivers ready-to-use, vendor-hosted applications accessible via browser or client with minimal technical maintenance.',
    advantages: [
      'Fastest time-to-value with zero server, runtime, or patching responsibilities',
      'Predictable subscription-based cost structure suitable for lean teams and standard workflows',
      'Vendor handles high availability, backups, uptime SLAs, and baseline security updates',
    ],
    limitations: [
      'Very limited customization beyond provided configuration panels and APIs',
      'Data residency, exportability, and vendor pricing changes are controlled by the provider',
      'Unsuitable for deeply custom backend software or proprietary compute workloads',
    ],
    tradeOffNote:
      'Minimizes maintenance and required expertise, but restricts architectural customization.',
  },
};

function addContribution(
  scores: Record<ServiceModel, number>,
  breakdown: RuleContribution[],
  factor: string,
  selectedOption: string,
  points: Record<ServiceModel, number>,
  rationale: string
) {
  scores.IaaS += points.IaaS;
  scores.PaaS += points.PaaS;
  scores.SaaS += points.SaaS;
  breakdown.push({
    factor,
    selectedOption,
    rationale,
    points: { ...points },
  });
}

export function recommendServiceModel(
  input: ServiceAdvisorInput
): ServiceAdvisorResult {
  const scores: Record<ServiceModel, number> = { IaaS: 0, PaaS: 0, SaaS: 0 };
  const breakdown: RuleContribution[] = [];

  // 1. Application Type
  const appTypeRules: Record<
    ServiceAdvisorInput['applicationType'],
    { points: Record<ServiceModel, number>; rationale: string }
  > = {
    custom_backend: {
      points: { IaaS: 4, PaaS: 2, SaaS: 0 },
      rationale: 'Custom backends often need tailored runtime/network stacks (favors IaaS, then PaaS).',
    },
    web_app: {
      points: { IaaS: 1, PaaS: 4, SaaS: 1 },
      rationale: 'Standard web applications map cleanly onto managed PaaS runtimes with fast deployments.',
    },
    cms_or_productivity: {
      points: { IaaS: 0, PaaS: 1, SaaS: 5 },
      rationale: 'CMS, email, CRM, and productivity tools are usually best consumed as turnkey SaaS.',
    },
    ecommerce: {
      points: { IaaS: 1, PaaS: 3, SaaS: 3 },
      rationale: 'E-commerce can use either managed PaaS storefronts or turnkey SaaS commerce suites.',
    },
    analytics_ml: {
      points: { IaaS: 4, PaaS: 2, SaaS: 0 },
      rationale: 'Analytics and ML workloads frequently require custom GPUs, libraries, and data pipelines.',
    },
    mobile_api: {
      points: { IaaS: 1, PaaS: 4, SaaS: 1 },
      rationale: 'Mobile APIs benefit from managed scaling, TLS, and rapid iteration offered by PaaS.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Application Type',
    input.applicationType,
    appTypeRules[input.applicationType].points,
    appTypeRules[input.applicationType].rationale
  );

  // 2. Expected Users
  if (input.expectedUsers >= 100_000) {
    addContribution(
      scores,
      breakdown,
      'Expected Users',
      `${input.expectedUsers.toLocaleString()} users (Very Large)`,
      { IaaS: 3, PaaS: 2, SaaS: 0 },
      'High user counts benefit from fine-grained infrastructure tuning and cost control at scale.'
    );
  } else if (input.expectedUsers >= 5_000) {
    addContribution(
      scores,
      breakdown,
      'Expected Users',
      `${input.expectedUsers.toLocaleString()} users (Medium-Large)`,
      { IaaS: 2, PaaS: 3, SaaS: 1 },
      'Growing workloads benefit from PaaS elasticity without immediate low-level ops complexity.'
    );
  } else {
    addContribution(
      scores,
      breakdown,
      'Expected Users',
      `${input.expectedUsers.toLocaleString()} users (Small-Medium)`,
      { IaaS: 0, PaaS: 2, SaaS: 3 },
      'Smaller user bases favor lower operational overhead through SaaS or lightweight PaaS.'
    );
  }

  // 3. Infrastructure Control
  const controlRules: Record<
    ServiceAdvisorInput['infrastructureControl'],
    { points: Record<ServiceModel, number>; rationale: string }
  > = {
    full: {
      points: { IaaS: 5, PaaS: 1, SaaS: 0 },
      rationale: 'Full OS, kernel, and networking control is only exposed by IaaS.',
    },
    moderate: {
      points: { IaaS: 1, PaaS: 4, SaaS: 1 },
      rationale: 'Moderate control over app configuration and scaling aligns directly with PaaS.',
    },
    minimal: {
      points: { IaaS: 0, PaaS: 1, SaaS: 5 },
      rationale: 'Minimal infrastructure control preference strongly favors turnkey SaaS.',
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

  // 4. Technical Expertise
  const expertiseRules: Record<
    ServiceAdvisorInput['technicalExpertise'],
    { points: Record<ServiceModel, number>; rationale: string }
  > = {
    high: {
      points: { IaaS: 4, PaaS: 2, SaaS: 0 },
      rationale: 'Strong DevOps/systems expertise enables teams to operate IaaS effectively.',
    },
    medium: {
      points: { IaaS: 1, PaaS: 4, SaaS: 2 },
      rationale: 'Developer-focused teams with moderate ops skills get the best leverage from PaaS.',
    },
    low: {
      points: { IaaS: 0, PaaS: 1, SaaS: 4 },
      rationale: 'Limited technical staff reduces risk when relying on vendor-managed SaaS.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Technical Expertise',
    input.technicalExpertise,
    expertiseRules[input.technicalExpertise].points,
    expertiseRules[input.technicalExpertise].rationale
  );

  // 5. Maintenance Preference
  const maintenanceRules: Record<
    ServiceAdvisorInput['maintenancePreference'],
    { points: Record<ServiceModel, number>; rationale: string }
  > = {
    self_managed: {
      points: { IaaS: 4, PaaS: 1, SaaS: 0 },
      rationale: 'Self-managing patching, backups, and OS configs maps to IaaS.',
    },
    shared: {
      points: { IaaS: 1, PaaS: 4, SaaS: 1 },
      rationale: 'Shared responsibility (provider runs platform, team runs code) defines PaaS.',
    },
    fully_managed: {
      points: { IaaS: 0, PaaS: 1, SaaS: 5 },
      rationale: 'Fully managed preference removes infrastructure tasks entirely via SaaS.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Maintenance Preference',
    input.maintenancePreference,
    maintenanceRules[input.maintenancePreference].points,
    maintenanceRules[input.maintenancePreference].rationale
  );

  // 6. Scalability Requirement
  const scalabilityRules: Record<
    ServiceAdvisorInput['scalabilityRequirement'],
    { points: Record<ServiceModel, number>; rationale: string }
  > = {
    high_custom: {
      points: { IaaS: 4, PaaS: 2, SaaS: 0 },
      rationale: 'Custom scaling policies, multi-region VPC meshes, and bare compute favor IaaS.',
    },
    automatic: {
      points: { IaaS: 1, PaaS: 4, SaaS: 2 },
      rationale: 'Hands-off automatic horizontal scaling is a flagship PaaS strength.',
    },
    standard: {
      points: { IaaS: 0, PaaS: 2, SaaS: 3 },
      rationale: 'Predictable standard capacity needs are easily handled by SaaS or basic PaaS.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Scalability Requirement',
    input.scalabilityRequirement,
    scalabilityRules[input.scalabilityRequirement].points,
    scalabilityRules[input.scalabilityRequirement].rationale
  );

  // 7. Budget Category
  const budgetRules: Record<
    ServiceAdvisorInput['budgetCategory'],
    { points: Record<ServiceModel, number>; rationale: string }
  > = {
    low: {
      points: { IaaS: 1, PaaS: 2, SaaS: 3 },
      rationale: 'Low budgets reduce hidden ops labor cost by favoring SaaS or small PaaS tiers.',
    },
    medium: {
      points: { IaaS: 2, PaaS: 3, SaaS: 2 },
      rationale: 'Medium budgets can comfortably absorb PaaS productivity premiums or lean IaaS.',
    },
    high: {
      points: { IaaS: 3, PaaS: 2, SaaS: 1 },
      rationale: 'Higher budgets support dedicated engineering staff needed to optimize IaaS.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Budget Category',
    input.budgetCategory,
    budgetRules[input.budgetCategory].points,
    budgetRules[input.budgetCategory].rationale
  );

  // 8. Security Requirements
  const securityRules: Record<
    ServiceAdvisorInput['securityRequirements'],
    { points: Record<ServiceModel, number>; rationale: string }
  > = {
    strict_custom: {
      points: { IaaS: 4, PaaS: 1, SaaS: 0 },
      rationale: 'Strict custom hardening, specialized firewalls, or isolated agents favor IaaS.',
    },
    standard_compliant: {
      points: { IaaS: 1, PaaS: 4, SaaS: 2 },
      rationale: 'Standard compliance controls are typically built into modern PaaS offerings.',
    },
    basic: {
      points: { IaaS: 0, PaaS: 2, SaaS: 3 },
      rationale: 'Basic security needs are cleanly covered by reputable vendor-managed SaaS.',
    },
  };
  addContribution(
    scores,
    breakdown,
    'Security Requirements',
    input.securityRequirements,
    securityRules[input.securityRequirements].points,
    securityRules[input.securityRequirements].rationale
  );

  // Deterministic tie-break order: PaaS -> IaaS -> SaaS (balanced default)
  const tieOrder: ServiceModel[] = ['PaaS', 'IaaS', 'SaaS'];
  const ranked = [...tieOrder].sort((a, b) => scores[b] - scores[a]);
  const recommendedModel = ranked[0];
  const runnerUp = ranked[1];
  const confidenceGap = scores[recommendedModel] - scores[runnerUp];

  const profile = MODEL_PROFILES[recommendedModel];

  const whyNotSelected = ranked.slice(1).map((model) => {
    const gap = scores[recommendedModel] - scores[model];
    const reasons: string[] = [
      `Scored ${scores[model]} points vs ${scores[recommendedModel]} for ${recommendedModel} (${gap} point difference).`,
    ];

    if (model === 'IaaS') {
      if (input.infrastructureControl !== 'full') {
        reasons.push('You did not require full OS/kernel-level infrastructure control.');
      }
      if (input.technicalExpertise === 'low' || input.maintenancePreference !== 'self_managed') {
        reasons.push('Self-managing servers, patching, and network security adds unnecessary operational load.');
      }
    } else if (model === 'PaaS') {
      if (input.infrastructureControl === 'full') {
        reasons.push('PaaS abstracts away low-level OS and network controls you explicitly requested.');
      }
      if (input.maintenancePreference === 'fully_managed' && input.applicationType === 'cms_or_productivity') {
        reasons.push('Building on a platform requires more setup than adopting ready-to-use software.');
      }
    } else if (model === 'SaaS') {
      if (input.applicationType === 'custom_backend' || input.applicationType === 'analytics_ml') {
        reasons.push('Turnkey SaaS cannot run deeply custom backend software or proprietary compute pipelines.');
      }
      if (input.infrastructureControl !== 'minimal') {
        reasons.push('SaaS offers the lowest architectural and configuration control.');
      }
    }

    if (reasons.length < 2) {
      reasons.push(MODEL_PROFILES[model].tradeOffNote);
    }

    return { model, score: scores[model], reasons };
  });

  const explanation =
    `Based on deterministic rule-based scoring (not AI-generated), ${recommendedModel} achieved the highest total ` +
    `(${scores[recommendedModel]} points, leading ${runnerUp} by ${confidenceGap} point${confidenceGap === 1 ? '' : 's'}). ` +
    `${profile.summary}`;

  return {
    engineType: 'deterministic_rule_based',
    recommendedModel,
    scores,
    confidenceGap,
    explanation,
    advantages: profile.advantages,
    limitations: profile.limitations,
    whyNotSelected,
    ruleBreakdown: breakdown,
    inputs: input,
    evaluatedAt: new Date().toISOString(),
  };
}
