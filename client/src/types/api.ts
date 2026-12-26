export type ServiceModel = 'IaaS' | 'PaaS' | 'SaaS';
export type DeploymentModel =
  | 'Public Cloud'
  | 'Private Cloud'
  | 'Hybrid Cloud'
  | 'Community Cloud';

export interface RateCardDoc {
  id: string;
  name: string;
  description: string;
  currency: 'INR';
  cpuRatePerVcpuMonth: number;
  ramRatePerGbMonth: number;
  storageRatePerGbMonth: number;
  dataTransferRatePerGb: number;
  databaseRatePerInstanceMonth: number;
  platformRatePerAppMonth: number;
  isDefault: boolean;
  isFictionalAcademic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceConfig {
  label?: string;
  vcpu: number;
  ramGb: number;
  storageGb: number;
  dataTransferGb: number;
  databaseInstances: number;
  platformApps: number;
}

export interface CostLineItem {
  key: string;
  label: string;
  quantity: number;
  unit: string;
  rate: number;
  subtotal: number;
  percentageOfTotal: number;
}

export interface CostCalculationResult {
  currency: 'INR';
  rateCardId: string;
  rateCardName: string;
  isFictionalAcademic: true;
  hoursPerMonth: number;
  config: ResourceConfig;
  items: CostLineItem[];
  monthlyTotal: number;
  annualEstimate: number;
  hourlyEstimate: number;
  formulaSummary: string;
}

export interface CostComparisonResponse {
  rateCardId: string;
  rateCardName: string;
  currency: 'INR';
  lowestCostLabel: string;
  highestCostLabel: string;
  maxMonthlySpread: number;
  items: Array<{
    label: string;
    calculation: CostCalculationResult;
    deltaFromLowest: number;
    percentAboveLowest: number;
  }>;
}

export interface RuleContribution {
  factor: string;
  selectedOption: string;
  rationale: string;
  points: Record<string, number>;
}

export interface ServiceAdvisorInput {
  projectName?: string;
  applicationType:
    | 'custom_backend'
    | 'web_app'
    | 'cms_or_productivity'
    | 'ecommerce'
    | 'analytics_ml'
    | 'mobile_api';
  expectedUsers: number;
  infrastructureControl: 'full' | 'moderate' | 'minimal';
  technicalExpertise: 'high' | 'medium' | 'low';
  maintenancePreference: 'self_managed' | 'shared' | 'fully_managed';
  scalabilityRequirement: 'high_custom' | 'automatic' | 'standard';
  budgetCategory: 'low' | 'medium' | 'high';
  securityRequirements: 'strict_custom' | 'standard_compliant' | 'basic';
  saveToHistory?: boolean;
}

export interface ServiceAdvisorResult {
  engineType: 'deterministic_rule_based';
  recommendedModel: ServiceModel;
  scores: Record<ServiceModel, number>;
  confidenceGap: number;
  explanation: string;
  advantages: string[];
  limitations: string[];
  whyNotSelected: Array<{
    model: ServiceModel;
    score: number;
    reasons: string[];
  }>;
  ruleBreakdown: RuleContribution[];
  inputs: ServiceAdvisorInput;
  evaluatedAt: string;
}

export interface DeploymentAdvisorInput {
  projectName?: string;
  securityNeeds: 'low' | 'medium' | 'high' | 'critical';
  budget: 'low' | 'medium' | 'high';
  dataSensitivity: 'public' | 'internal' | 'confidential' | 'regulated';
  infrastructureControl: 'minimal' | 'moderate' | 'full';
  scalability: 'low' | 'moderate' | 'high' | 'elastic';
  organizationalRequirements:
    | 'startup_agile'
    | 'enterprise_legacy'
    | 'consortium_shared'
    | 'government_research'
    | 'standard_business';
  saveToHistory?: boolean;
}

export interface DeploymentAdvisorResult {
  engineType: 'deterministic_rule_based';
  recommendedModel: DeploymentModel;
  scores: Record<DeploymentModel, number>;
  confidenceGap: number;
  explanation: string;
  reasons: string[];
  tradeOffs: string[];
  whyNotSelected: Array<{
    model: DeploymentModel;
    score: number;
    reasons: string[];
  }>;
  ruleBreakdown: RuleContribution[];
  inputs: DeploymentAdvisorInput;
  evaluatedAt: string;
}

export interface HourlyWorkloadPoint {
  hour: number;
  incomingRequests: number;
  baseCpuDemand: number;
  baseMemoryDemand: number;
}

export interface AutoScalingParams {
  minInstances: number;
  maxInstances: number;
  initialInstances: number;
  scaleUpCpuThreshold: number;
  scaleDownCpuThreshold: number;
  cooldownHours: number;
  instanceVcpu: number;
  instanceRamGb: number;
  instanceStorageGb: number;
  sharedDatabases: number;
  sharedPlatformApps: number;
  simulationSpeed: '0.5x' | '1x' | '2x' | '4x';
}

export interface ScalingEvent {
  hour: number;
  hourLabel: string;
  action: 'scale_up' | 'scale_down' | 'suppressed_cooldown' | 'clamped_max' | 'clamped_min';
  fromInstances: number;
  toInstances: number;
  cpuUtilization: number;
  reason: string;
}

export interface HourlySimulationSnapshot {
  hour: number;
  hourLabel: string;
  incomingRequests: number;
  cpuUtilization: number;
  memoryUtilization: number;
  activeInstances: number;
  nextHourInstances: number;
  scaleUpCount: number;
  scaleDownCount: number;
  computeHourlyCost: number;
  sharedOverheadHourlyCost: number;
  hourlyCost: number;
  cumulativeCost: number;
  cooldownRemaining: number;
  lowCpuStreak: number;
  action: 'none' | 'scale_up' | 'scale_down' | 'suppressed_cooldown' | 'clamped_max' | 'clamped_min';
  note: string;
}

export interface AutoScalingSummary {
  total24hComputeCost: number;
  total24hSharedCost: number;
  total24hCost: number;
  projected30DayCost: number;
  staticMaxBaseline24hCost: number;
  staticMinBaseline24hCost: number;
  savingsVsStaticMax: number;
  savingsPercentVsStaticMax: number;
  instanceMonthlyRate: number;
  instanceHourlyRate: number;
  sharedOverheadHourlyRate: number;
  totalScaleUpEvents: number;
  totalScaleDownEvents: number;
  peakCpuUtilization: number;
  avgCpuUtilization: number;
  peakMemoryUtilization: number;
  peakInstances: number;
  avgInstances: number;
  minObservedInstances: number;
  totalRequestsHandled: number;
}

export interface AutoScalingResult {
  params: AutoScalingParams;
  rateCardId: string;
  rateCardName: string;
  workload: HourlyWorkloadPoint[];
  snapshots: HourlySimulationSnapshot[];
  events: ScalingEvent[];
  summary: AutoScalingSummary;
  algorithmNotes: string[];
  simulatedAt: string;
}

export interface SavedConfigurationDoc {
  id: string;
  name: string;
  description: string;
  config: ResourceConfig;
  rateCardId: string;
  costSnapshot: CostCalculationResult;
  createdAt: string;
  updatedAt: string;
}

export interface RecommendationHistoryDoc {
  id: string;
  type: 'service' | 'deployment';
  projectName: string;
  inputs: ServiceAdvisorInput | DeploymentAdvisorInput;
  result: ServiceAdvisorResult | DeploymentAdvisorResult;
  createdAt: string;
}

export interface SimulationDoc {
  id: string;
  name: string;
  notes: string;
  source: 'cost_calculator' | 'auto_scaling' | 'combined' | 'manual';
  rateCardId: string;
  rateCardSnapshot: RateCardDoc;
  config: ResourceConfig;
  costBreakdown: CostCalculationResult;
  serviceModel?: ServiceModel;
  deploymentModel?: DeploymentModel;
  autoScalingParams?: AutoScalingParams;
  hasAutoScalingResult: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SimulationResultDoc {
  id: string;
  simulationId: string;
  autoScaling: AutoScalingResult;
  createdAt: string;
}

export interface DashboardStats {
  totalSimulations: number;
  totalConfigurations: number;
  totalRecommendations: number;
  averageMonthlyCost: number;
  latestMonthlyCost: number;
  latestSimulation: SimulationDoc | null;
  recentSimulations: SimulationDoc[];
  activeRateCard: RateCardDoc;
  storageBackend: 'mongodb' | 'local_json';
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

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

export interface ComparisonMatrixResponse {
  serviceModels: Array<{
    model: ServiceModel;
    fullName: string;
    managedByProvider: string;
    managedByUser: string;
    controlLevel: string;
    maintenanceEffort: string;
    timeToDeploy: string;
    bestFor: string;
    exampleUseCases: string;
    costModel: string;
    relativeCostScore: number;
    controlScore: number;
    easeScore: number;
    scalabilityScore: number;
  }>;
  deploymentModels: Array<{
    model: DeploymentModel;
    ownership: string;
    tenancy: string;
    securityProfile: string;
    capex: string;
    opex: string;
    scalability: string;
    control: string;
    bestFor: string;
    keyTradeOff: string;
    securityScore: number;
    costEfficiencyScore: number;
    scalabilityScore: number;
    controlScore: number;
  }>;
}

export interface HealthResponse {
  status: string;
  service: string;
  roll_no: string;
  problem: string;
  commit: string;
  academicSimulation: boolean;
  storageBackend: 'mongodb' | 'local_json';
  timestamp: string;
}

export type UserRole = 'evaluator' | 'student';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}
