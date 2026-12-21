import { z } from 'zod';

export const rateCardInputSchema = z.object({
  name: z.string().trim().min(2).max(100).default('ABES Cloud Rate Card'),
  description: z
    .string()
    .trim()
    .max(500)
    .default('Fictional academic simulation rate card. Not real market pricing.'),
  currency: z.literal('INR').default('INR'),
  cpuRatePerVcpuMonth: z.number().finite().positive().max(1_000_000),
  ramRatePerGbMonth: z.number().finite().positive().max(1_000_000),
  storageRatePerGbMonth: z.number().finite().nonnegative().max(100_000),
  dataTransferRatePerGb: z.number().finite().nonnegative().max(100_000),
  databaseRatePerInstanceMonth: z.number().finite().nonnegative().max(10_000_000),
  platformRatePerAppMonth: z.number().finite().nonnegative().max(10_000_000),
});

export const resourceConfigSchema = z.object({
  label: z.string().trim().min(1).max(100).optional(),
  vcpu: z.number().int().min(1).max(1024),
  ramGb: z.number().finite().min(0.5).max(16384),
  storageGb: z.number().finite().min(0).max(1_000_000),
  dataTransferGb: z.number().finite().min(0).max(10_000_000),
  databaseInstances: z.number().int().min(0).max(500),
  platformApps: z.number().int().min(0).max(500),
});

export const costCalculationRequestSchema = z.object({
  config: resourceConfigSchema,
  rateCardId: z.string().trim().min(1).optional(),
  rateCardOverride: rateCardInputSchema.partial().optional(),
});

export const costCompareRequestSchema = z.object({
  configurations: z.array(resourceConfigSchema.extend({ label: z.string().trim().min(1).max(80) })).min(2).max(6),
  rateCardId: z.string().trim().min(1).optional(),
  rateCardOverride: rateCardInputSchema.partial().optional(),
});

export const serviceAdvisorInputSchema = z.object({
  projectName: z.string().trim().min(1).max(120).optional(),
  applicationType: z.enum([
    'custom_backend',
    'web_app',
    'cms_or_productivity',
    'ecommerce',
    'analytics_ml',
    'mobile_api',
  ]),
  expectedUsers: z.number().int().min(1).max(100_000_000),
  infrastructureControl: z.enum(['full', 'moderate', 'minimal']),
  technicalExpertise: z.enum(['high', 'medium', 'low']),
  maintenancePreference: z.enum(['self_managed', 'shared', 'fully_managed']),
  scalabilityRequirement: z.enum(['high_custom', 'automatic', 'standard']),
  budgetCategory: z.enum(['low', 'medium', 'high']),
  securityRequirements: z.enum(['strict_custom', 'standard_compliant', 'basic']),
  saveToHistory: z.boolean().optional().default(true),
});

export const deploymentAdvisorInputSchema = z.object({
  projectName: z.string().trim().min(1).max(120).optional(),
  securityNeeds: z.enum(['low', 'medium', 'high', 'critical']),
  budget: z.enum(['low', 'medium', 'high']),
  dataSensitivity: z.enum(['public', 'internal', 'confidential', 'regulated']),
  infrastructureControl: z.enum(['minimal', 'moderate', 'full']),
  scalability: z.enum(['low', 'moderate', 'high', 'elastic']),
  organizationalRequirements: z.enum([
    'startup_agile',
    'enterprise_legacy',
    'consortium_shared',
    'government_research',
    'standard_business',
  ]),
  saveToHistory: z.boolean().optional().default(true),
});

export const hourlyWorkloadPointSchema = z.object({
  hour: z.number().int().min(0).max(23),
  incomingRequests: z.number().int().min(0).max(1_000_000),
  baseCpuDemand: z.number().finite().min(0).max(5000),
  baseMemoryDemand: z.number().finite().min(0).max(5000),
});

export const autoScalingInputSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    notes: z.string().trim().max(1000).optional(),
    minInstances: z.number().int().min(1).max(50),
    maxInstances: z.number().int().min(1).max(100),
    initialInstances: z.number().int().min(1).max(100),
    scaleUpCpuThreshold: z.number().finite().min(40).max(98),
    scaleDownCpuThreshold: z.number().finite().min(5).max(70),
    cooldownHours: z.number().int().min(1).max(6).default(2),
    instanceVcpu: z.number().int().min(1).max(64).default(2),
    instanceRamGb: z.number().finite().min(1).max(256).default(4),
    instanceStorageGb: z.number().finite().min(10).max(2000).default(20),
    sharedDatabases: z.number().int().min(0).max(50).default(1),
    sharedPlatformApps: z.number().int().min(0).max(50).default(0),
    simulationSpeed: z.enum(['0.5x', '1x', '2x', '4x']).default('1x'),
    rateCardId: z.string().trim().min(1).optional(),
    rateCardOverride: rateCardInputSchema.partial().optional(),
    workload: z.array(hourlyWorkloadPointSchema).length(24).optional(),
    saveToHistory: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.maxInstances < data.minInstances) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxInstances'],
        message: 'Maximum instances must be greater than or equal to minimum instances.',
      });
    }
    if (data.initialInstances < data.minInstances || data.initialInstances > data.maxInstances) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['initialInstances'],
        message: 'Initial instances must be between minimum and maximum instances.',
      });
    }
    if (data.scaleDownCpuThreshold >= data.scaleUpCpuThreshold) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scaleDownCpuThreshold'],
        message: 'Scale-down CPU threshold must be lower than scale-up CPU threshold.',
      });
    }
  });

export const saveConfigurationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional().default(''),
  config: resourceConfigSchema,
  rateCardId: z.string().trim().min(1).optional(),
});

export const updateSimulationSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  notes: z.string().trim().max(1000).optional(),
  serviceModel: z.enum(['IaaS', 'PaaS', 'SaaS']).optional(),
  deploymentModel: z
    .enum(['Public Cloud', 'Private Cloud', 'Hybrid Cloud', 'Community Cloud'])
    .optional(),
});

export const createSimulationRecordSchema = z.object({
  name: z.string().trim().min(2).max(120),
  notes: z.string().trim().max(1000).optional().default(''),
  config: resourceConfigSchema,
  rateCardId: z.string().trim().min(1).optional(),
  serviceModel: z.enum(['IaaS', 'PaaS', 'SaaS']).optional(),
  deploymentModel: z
    .enum(['Public Cloud', 'Private Cloud', 'Hybrid Cloud', 'Community Cloud'])
    .optional(),
  autoScalingParams: z
    .object({
      minInstances: z.number().int().min(1).max(50),
      maxInstances: z.number().int().min(1).max(100),
      initialInstances: z.number().int().min(1).max(100),
      scaleUpCpuThreshold: z.number().finite().min(40).max(98),
      scaleDownCpuThreshold: z.number().finite().min(5).max(70),
      cooldownHours: z.number().int().min(1).max(6).default(2),
      instanceVcpu: z.number().int().min(1).max(64).default(2),
      instanceRamGb: z.number().finite().min(1).max(256).default(4),
      instanceStorageGb: z.number().finite().min(10).max(2000).default(20),
      sharedDatabases: z.number().int().min(0).max(50).default(1),
      sharedPlatformApps: z.number().int().min(0).max(50).default(0),
      simulationSpeed: z.enum(['0.5x', '1x', '2x', '4x']).default('1x'),
    })
    .optional(),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional().default(''),
});
