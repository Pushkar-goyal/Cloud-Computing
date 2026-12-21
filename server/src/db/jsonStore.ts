import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { DEFAULT_ABES_RATE_CARD_VALUES } from '../services/rateCardService.js';
import type { CloudWiseRepository, DashboardStats, PaginationParams } from './repository.js';
import type {
  PaginatedResponse,
  RateCardDoc,
  RecommendationHistoryDoc,
  SavedConfigurationDoc,
  SimulationDoc,
  SimulationResultDoc,
} from './types.js';

interface JsonDatabaseShape {
  rateCards: RateCardDoc[];
  savedConfigurations: SavedConfigurationDoc[];
  simulations: SimulationDoc[];
  simulationResults: SimulationResultDoc[];
  recommendationHistory: RecommendationHistoryDoc[];
}

function paginate<T>(items: T[], page: number, limit: number): PaginatedResponse<T> {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
  };
}

export class JsonStoreRepository implements CloudWiseRepository {
  readonly backendName = 'local_json' as const;
  private filePath: string;
  private data: JsonDatabaseShape = {
    rateCards: [],
    savedConfigurations: [],
    simulations: [],
    simulationResults: [],
    recommendationHistory: [],
  };

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async init(): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<JsonDatabaseShape>;
      this.data = {
        rateCards: parsed.rateCards ?? [],
        savedConfigurations: parsed.savedConfigurations ?? [],
        simulations: parsed.simulations ?? [],
        simulationResults: parsed.simulationResults ?? [],
        recommendationHistory: parsed.recommendationHistory ?? [],
      };
    } catch {
      await this.persist();
    }

    if (this.data.rateCards.length === 0) {
      const now = new Date().toISOString();
      this.data.rateCards.push({
        id: 'abes-default',
        ...DEFAULT_ABES_RATE_CARD_VALUES,
        isDefault: true,
        isFictionalAcademic: true,
        createdAt: now,
        updatedAt: now,
      });
      await this.persist();
    }
  }

  async close(): Promise<void> {
    // Nothing to close for file-backed repository
  }

  private async persist(): Promise<void> {
    const tempPath = `${this.filePath}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(this.data, null, 2), 'utf-8');
    await fs.rename(tempPath, this.filePath);
  }

  async getActiveRateCard(): Promise<RateCardDoc> {
    const found =
      this.data.rateCards.find((rc) => rc.isDefault) ?? this.data.rateCards[0];
    if (!found) {
      return this.resetDefaultRateCard();
    }
    return found;
  }

  async listRateCards(): Promise<RateCardDoc[]> {
    return [...this.data.rateCards].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }

  async getRateCardById(id: string): Promise<RateCardDoc | null> {
    return this.data.rateCards.find((rc) => rc.id === id) ?? null;
  }

  async updateRateCard(
    id: string,
    patch: Partial<RateCardDoc>
  ): Promise<RateCardDoc | null> {
    const idx = this.data.rateCards.findIndex((rc) => rc.id === id);
    if (idx === -1) return null;
    const updated: RateCardDoc = {
      ...this.data.rateCards[idx],
      ...patch,
      id,
      isFictionalAcademic: true,
      updatedAt: new Date().toISOString(),
    };
    this.data.rateCards[idx] = updated;
    await this.persist();
    return updated;
  }

  async createRateCard(
    data: Omit<RateCardDoc, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<RateCardDoc> {
    const now = new Date().toISOString();
    const doc: RateCardDoc = {
      ...data,
      id: crypto.randomUUID(),
      isFictionalAcademic: true,
      createdAt: now,
      updatedAt: now,
    };
    this.data.rateCards.push(doc);
    await this.persist();
    return doc;
  }

  async resetDefaultRateCard(): Promise<RateCardDoc> {
    const now = new Date().toISOString();
    const existingIdx = this.data.rateCards.findIndex(
      (rc) => rc.id === 'abes-default' || rc.isDefault
    );
    const resetDoc: RateCardDoc = {
      id: existingIdx >= 0 ? this.data.rateCards[existingIdx].id : 'abes-default',
      ...DEFAULT_ABES_RATE_CARD_VALUES,
      isDefault: true,
      isFictionalAcademic: true,
      createdAt: existingIdx >= 0 ? this.data.rateCards[existingIdx].createdAt : now,
      updatedAt: now,
    };
    if (existingIdx >= 0) {
      this.data.rateCards[existingIdx] = resetDoc;
    } else {
      this.data.rateCards.unshift(resetDoc);
    }
    await this.persist();
    return resetDoc;
  }

  async listConfigurations(
    params: PaginationParams
  ): Promise<PaginatedResponse<SavedConfigurationDoc>> {
    const q = (params.search ?? '').toLowerCase();
    const filtered = this.data.savedConfigurations
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return paginate(filtered, params.page, params.limit);
  }

  async createConfiguration(
    data: Omit<SavedConfigurationDoc, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<SavedConfigurationDoc> {
    const now = new Date().toISOString();
    const doc: SavedConfigurationDoc = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    this.data.savedConfigurations.push(doc);
    await this.persist();
    return doc;
  }

  async deleteConfiguration(id: string): Promise<boolean> {
    const before = this.data.savedConfigurations.length;
    this.data.savedConfigurations = this.data.savedConfigurations.filter((c) => c.id !== id);
    if (this.data.savedConfigurations.length === before) return false;
    await this.persist();
    return true;
  }

  async listSimulations(
    params: PaginationParams
  ): Promise<PaginatedResponse<SimulationDoc>> {
    const q = (params.search ?? '').toLowerCase();
    const filtered = this.data.simulations
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.notes.toLowerCase().includes(q) ||
          (s.serviceModel ?? '').toLowerCase().includes(q) ||
          (s.deploymentModel ?? '').toLowerCase().includes(q)
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return paginate(filtered, params.page, params.limit);
  }

  async getSimulationById(id: string): Promise<SimulationDoc | null> {
    return this.data.simulations.find((s) => s.id === id) ?? null;
  }

  async createSimulation(
    data: Omit<SimulationDoc, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<SimulationDoc> {
    const now = new Date().toISOString();
    const doc: SimulationDoc = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    this.data.simulations.push(doc);
    await this.persist();
    return doc;
  }

  async updateSimulation(
    id: string,
    patch: Partial<SimulationDoc>
  ): Promise<SimulationDoc | null> {
    const idx = this.data.simulations.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    const updated: SimulationDoc = {
      ...this.data.simulations[idx],
      ...patch,
      id,
      updatedAt: new Date().toISOString(),
    };
    this.data.simulations[idx] = updated;
    await this.persist();
    return updated;
  }

  async deleteSimulation(id: string): Promise<boolean> {
    const before = this.data.simulations.length;
    this.data.simulations = this.data.simulations.filter((s) => s.id !== id);
    this.data.simulationResults = this.data.simulationResults.filter(
      (r) => r.simulationId !== id
    );
    if (this.data.simulations.length === before) return false;
    await this.persist();
    return true;
  }

  async saveSimulationResult(
    data: Omit<SimulationResultDoc, 'id' | 'createdAt'>
  ): Promise<SimulationResultDoc> {
    const doc: SimulationResultDoc = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.data.simulationResults = this.data.simulationResults.filter(
      (r) => r.simulationId !== data.simulationId
    );
    this.data.simulationResults.push(doc);
    await this.persist();
    return doc;
  }

  async getSimulationResultBySimulationId(
    simulationId: string
  ): Promise<SimulationResultDoc | null> {
    return (
      this.data.simulationResults.find((r) => r.simulationId === simulationId) ??
      null
    );
  }

  async getLatestSimulationResult(): Promise<SimulationResultDoc | null> {
    const sorted = [...this.data.simulationResults].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    return sorted[0] ?? null;
  }

  async listRecommendations(
    params: PaginationParams & { type?: 'service' | 'deployment' }
  ): Promise<PaginatedResponse<RecommendationHistoryDoc>> {
    const q = (params.search ?? '').toLowerCase();
    const filtered = this.data.recommendationHistory
      .filter((r) => !params.type || r.type === params.type)
      .filter((r) => !q || r.projectName.toLowerCase().includes(q))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return paginate(filtered, params.page, params.limit);
  }

  async createRecommendation(
    data: Omit<RecommendationHistoryDoc, 'id' | 'createdAt'>
  ): Promise<RecommendationHistoryDoc> {
    const doc: RecommendationHistoryDoc = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.data.recommendationHistory.push(doc);
    await this.persist();
    return doc;
  }

  async getLatestRecommendation(
    type: 'service' | 'deployment'
  ): Promise<RecommendationHistoryDoc | null> {
    const sorted = this.data.recommendationHistory
      .filter((r) => r.type === type)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return sorted[0] ?? null;
  }

  async deleteRecommendation(id: string): Promise<boolean> {
    const before = this.data.recommendationHistory.length;
    this.data.recommendationHistory = this.data.recommendationHistory.filter(
      (r) => r.id !== id
    );
    if (this.data.recommendationHistory.length === before) return false;
    await this.persist();
    return true;
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const sortedSims = [...this.data.simulations].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    const totalMonthly = sortedSims.reduce(
      (sum, sim) => sum + (sim.costBreakdown?.monthlyTotal ?? 0),
      0
    );
    const averageMonthlyCost =
      sortedSims.length > 0
        ? Math.round((totalMonthly / sortedSims.length) * 100) / 100
        : 0;
    const latestSimulation = sortedSims[0] ?? null;
    const activeRateCard = await this.getActiveRateCard();

    return {
      totalSimulations: sortedSims.length,
      totalConfigurations: this.data.savedConfigurations.length,
      totalRecommendations: this.data.recommendationHistory.length,
      averageMonthlyCost,
      latestMonthlyCost: latestSimulation?.costBreakdown.monthlyTotal ?? 0,
      latestSimulation,
      recentSimulations: sortedSims.slice(0, 5),
      activeRateCard,
      storageBackend: this.backendName,
    };
  }
}
