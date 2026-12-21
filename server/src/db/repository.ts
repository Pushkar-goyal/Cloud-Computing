import type {
  PaginatedResponse,
  RateCardDoc,
  RecommendationHistoryDoc,
  SavedConfigurationDoc,
  SimulationDoc,
  SimulationResultDoc,
} from './types.js';

export interface PaginationParams {
  page: number;
  limit: number;
  search?: string;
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

export interface CloudWiseRepository {
  readonly backendName: 'mongodb' | 'local_json';
  init(): Promise<void>;
  close(): Promise<void>;

  // Rate Cards
  getActiveRateCard(): Promise<RateCardDoc>;
  listRateCards(): Promise<RateCardDoc[]>;
  getRateCardById(id: string): Promise<RateCardDoc | null>;
  updateRateCard(id: string, patch: Partial<RateCardDoc>): Promise<RateCardDoc | null>;
  createRateCard(data: Omit<RateCardDoc, 'id' | 'createdAt' | 'updatedAt'>): Promise<RateCardDoc>;
  resetDefaultRateCard(): Promise<RateCardDoc>;

  // Saved Configurations
  listConfigurations(params: PaginationParams): Promise<PaginatedResponse<SavedConfigurationDoc>>;
  createConfiguration(
    data: Omit<SavedConfigurationDoc, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<SavedConfigurationDoc>;
  deleteConfiguration(id: string): Promise<boolean>;

  // Simulations
  listSimulations(params: PaginationParams): Promise<PaginatedResponse<SimulationDoc>>;
  getSimulationById(id: string): Promise<SimulationDoc | null>;
  createSimulation(data: Omit<SimulationDoc, 'id' | 'createdAt' | 'updatedAt'>): Promise<SimulationDoc>;
  updateSimulation(id: string, patch: Partial<SimulationDoc>): Promise<SimulationDoc | null>;
  deleteSimulation(id: string): Promise<boolean>;

  // Simulation Results (24h auto-scaling snapshots)
  saveSimulationResult(
    data: Omit<SimulationResultDoc, 'id' | 'createdAt'>
  ): Promise<SimulationResultDoc>;
  getSimulationResultBySimulationId(simulationId: string): Promise<SimulationResultDoc | null>;
  getLatestSimulationResult(): Promise<SimulationResultDoc | null>;

  // Recommendation History
  listRecommendations(
    params: PaginationParams & { type?: 'service' | 'deployment' }
  ): Promise<PaginatedResponse<RecommendationHistoryDoc>>;
  createRecommendation(
    data: Omit<RecommendationHistoryDoc, 'id' | 'createdAt'>
  ): Promise<RecommendationHistoryDoc>;
  getLatestRecommendation(type: 'service' | 'deployment'): Promise<RecommendationHistoryDoc | null>;
  deleteRecommendation(id: string): Promise<boolean>;

  // Dashboard
  getDashboardStats(): Promise<DashboardStats>;
}
