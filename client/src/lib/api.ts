import type {
  AuthResponse,
  AuthUser,
  AutoScalingParams,
  AutoScalingResult,
  CloudWiseReportPayload,
  ComparisonMatrixResponse,
  CostCalculationResult,
  CostComparisonResponse,
  DashboardStats,
  DeploymentAdvisorInput,
  DeploymentAdvisorResult,
  HealthResponse,
  HourlyWorkloadPoint,
  PaginatedResponse,
  RateCardDoc,
  RecommendationHistoryDoc,
  ResourceConfig,
  SavedConfigurationDoc,
  ServiceAdvisorInput,
  ServiceAdvisorResult,
  SimulationDoc,
  SimulationResultDoc,
} from '../types/api';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'cloudwise_auth_token';

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.error === 'string') {
        message = data.error;
      } else if (typeof data?.message === 'string') {
        message = data.message;
      }
      if (Array.isArray(data?.details) && data.details.length > 0) {
        const detailMsg = data.details
          .map((d: { path?: string; message?: string }) => `${d.path ? `${d.path}: ` : ''}${d.message ?? ''}`)
          .join('; ');
        if (detailMsg) message = `${message} (${detailMsg})`;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<HealthResponse>('/health'),
  dashboard: () => request<DashboardStats>('/dashboard'),

  // Auth / Evaluator Login
  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  register: (payload: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request<{ user: AuthUser }>('/auth/me'),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),

  // Rate Cards
  getRateCards: () =>
    request<{
      active: RateCardDoc;
      rateCards: RateCardDoc[];
      defaults: Omit<RateCardDoc, 'id' | 'isDefault' | 'isFictionalAcademic' | 'createdAt' | 'updatedAt'>;
      disclaimer: string;
    }>('/rate-cards'),
  updateRateCard: (id: string, patch: Partial<RateCardDoc>) =>
    request<RateCardDoc>(`/rate-cards/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  createRateCard: (payload: {
    name: string;
    description: string;
    currency: 'INR';
    cpuRatePerVcpuMonth: number;
    ramRatePerGbMonth: number;
    storageRatePerGbMonth: number;
    dataTransferRatePerGb: number;
    databaseRatePerInstanceMonth: number;
    platformRatePerAppMonth: number;
  }) =>
    request<RateCardDoc>('/rate-cards', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resetRateCard: () =>
    request<RateCardDoc>('/rate-cards/reset', {
      method: 'POST',
    }),

  // Advisors
  recommendServiceModel: (input: ServiceAdvisorInput) =>
    request<{ result: ServiceAdvisorResult; savedRecord: RecommendationHistoryDoc | null }>(
      '/advisors/service-model',
      { method: 'POST', body: JSON.stringify(input) }
    ),
  recommendDeploymentModel: (input: DeploymentAdvisorInput) =>
    request<{ result: DeploymentAdvisorResult; savedRecord: RecommendationHistoryDoc | null }>(
      '/advisors/deployment-model',
      { method: 'POST', body: JSON.stringify(input) }
    ),
  getComparisonMatrix: () => request<ComparisonMatrixResponse>('/advisors/comparison-matrix'),
  getAdvisorHistory: (type?: 'service' | 'deployment', limit = 20) => {
    const params = new URLSearchParams({ page: '1', limit: String(limit) });
    if (type) params.set('type', type);
    return request<PaginatedResponse<RecommendationHistoryDoc>>(`/advisors/history?${params}`);
  },
  deleteAdvisorHistory: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/advisors/history/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Cost Calculator
  calculateCost: (payload: {
    config: ResourceConfig;
    rateCardId?: string;
    rateCardOverride?: Partial<RateCardDoc>;
  }) =>
    request<{ calculation: CostCalculationResult; rateCard: RateCardDoc }>('/costs/calculate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  compareCosts: (payload: {
    configurations: Array<ResourceConfig & { label: string }>;
    rateCardId?: string;
  }) =>
    request<CostComparisonResponse>('/costs/compare', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listConfigurations: (limit = 20) =>
    request<PaginatedResponse<SavedConfigurationDoc>>(`/costs/configurations?page=1&limit=${limit}`),
  saveConfiguration: (payload: {
    name: string;
    description?: string;
    config: ResourceConfig;
    rateCardId?: string;
  }) =>
    request<SavedConfigurationDoc>('/costs/configurations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteConfiguration: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/costs/configurations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Auto-Scaling & Simulations
  getDefaultWorkload: () =>
    request<{ workload: HourlyWorkloadPoint[]; description: string }>('/simulations/workload/default'),
  runAutoScaling: (
    payload: AutoScalingParams & {
      name?: string;
      notes?: string;
      rateCardId?: string;
      workload?: HourlyWorkloadPoint[];
      saveToHistory?: boolean;
    }
  ) =>
    request<{
      autoScaling: AutoScalingResult;
      savedSimulation: SimulationDoc | null;
      savedResult: SimulationResultDoc | null;
    }>('/simulations/autoscaling', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listSimulations: (page = 1, limit = 20, search = '') => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set('search', search);
    return request<PaginatedResponse<SimulationDoc>>(`/simulations?${params}`);
  },
  getSimulation: (id: string) =>
    request<{ simulation: SimulationDoc; autoScalingResult: SimulationResultDoc | null }>(
      `/simulations/${encodeURIComponent(id)}`
    ),
  createSimulation: (payload: {
    name: string;
    notes?: string;
    config: ResourceConfig;
    rateCardId?: string;
    serviceModel?: 'IaaS' | 'PaaS' | 'SaaS';
    deploymentModel?: 'Public Cloud' | 'Private Cloud' | 'Hybrid Cloud' | 'Community Cloud';
  }) =>
    request<{ simulation: SimulationDoc; autoScalingResult: SimulationResultDoc | null }>(
      '/simulations',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  deleteSimulation: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/simulations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Reports
  getLatestReport: () => request<CloudWiseReportPayload>('/reports/latest'),
  getReportBySimulation: (simulationId: string) =>
    request<CloudWiseReportPayload>(`/reports/${encodeURIComponent(simulationId)}`),
};
