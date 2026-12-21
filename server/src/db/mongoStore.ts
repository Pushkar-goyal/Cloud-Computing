import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  RateCardModel,
  RecommendationHistoryModel,
  SavedConfigurationModel,
  SimulationModel,
  SimulationResultModel,
} from '../models/mongooseModels.js';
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

function stripMongoFields<T>(doc: Record<string, unknown> | null): T | null {
  if (!doc) return null;
  const { _id: _ignore, __v: _ignoreV, ...rest } = doc;
  return rest as T;
}

export class MongoStoreRepository implements CloudWiseRepository {
  readonly backendName = 'mongodb' as const;
  private uri: string;

  constructor(uri: string) {
    this.uri = uri;
  }

  async init(): Promise<void> {
    await mongoose.connect(this.uri, {
      serverSelectionTimeoutMS: 5000,
    });
    const count = await RateCardModel.countDocuments();
    if (count === 0) {
      const now = new Date().toISOString();
      await RateCardModel.create({
        id: 'abes-default',
        ...DEFAULT_ABES_RATE_CARD_VALUES,
        isDefault: true,
        isFictionalAcademic: true,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  async close(): Promise<void> {
    await mongoose.disconnect();
  }

  async getActiveRateCard(): Promise<RateCardDoc> {
    const doc =
      (await RateCardModel.findOne({ isDefault: true }).lean()) ??
      (await RateCardModel.findOne().sort({ updatedAt: -1 }).lean());
    if (!doc) {
      return this.resetDefaultRateCard();
    }
    return stripMongoFields<RateCardDoc>(doc as Record<string, unknown>)!;
  }

  async listRateCards(): Promise<RateCardDoc[]> {
    const docs = await RateCardModel.find().sort({ updatedAt: -1 }).lean();
    return docs.map((d) => stripMongoFields<RateCardDoc>(d as Record<string, unknown>)!);
  }

  async getRateCardById(id: string): Promise<RateCardDoc | null> {
    const doc = await RateCardModel.findOne({ id }).lean();
    return stripMongoFields<RateCardDoc>(doc as Record<string, unknown> | null);
  }

  async updateRateCard(
    id: string,
    patch: Partial<RateCardDoc>
  ): Promise<RateCardDoc | null> {
    const updated = await RateCardModel.findOneAndUpdate(
      { id },
      { ...patch, id, isFictionalAcademic: true, updatedAt: new Date().toISOString() },
      { new: true }
    ).lean();
    return stripMongoFields<RateCardDoc>(updated as Record<string, unknown> | null);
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
    await RateCardModel.create(doc);
    return doc;
  }

  async resetDefaultRateCard(): Promise<RateCardDoc> {
    const now = new Date().toISOString();
    const existing = await RateCardModel.findOne({
      $or: [{ id: 'abes-default' }, { isDefault: true }],
    }).lean();
    const id = existing ? (existing as unknown as RateCardDoc).id : 'abes-default';
    const createdAt = existing ? (existing as unknown as RateCardDoc).createdAt : now;
    const resetDoc: RateCardDoc = {
      id,
      ...DEFAULT_ABES_RATE_CARD_VALUES,
      isDefault: true,
      isFictionalAcademic: true,
      createdAt,
      updatedAt: now,
    };
    await RateCardModel.findOneAndUpdate({ id }, resetDoc, { upsert: true, new: true });
    return resetDoc;
  }

  async listConfigurations(
    params: PaginationParams
  ): Promise<PaginatedResponse<SavedConfigurationDoc>> {
    const filter = params.search
      ? {
          $or: [
            { name: { $regex: params.search, $options: 'i' } },
            { description: { $regex: params.search, $options: 'i' } },
          ],
        }
      : {};
    const total = await SavedConfigurationModel.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / params.limit));
    const safePage = Math.min(params.page, totalPages);
    const docs = await SavedConfigurationModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * params.limit)
      .limit(params.limit)
      .lean();
    return {
      items: docs.map((d) =>
        stripMongoFields<SavedConfigurationDoc>(d as Record<string, unknown>)!
      ),
      pagination: { page: safePage, limit: params.limit, total, totalPages },
    };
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
    await SavedConfigurationModel.create(doc);
    return doc;
  }

  async deleteConfiguration(id: string): Promise<boolean> {
    const result = await SavedConfigurationModel.deleteOne({ id });
    return result.deletedCount > 0;
  }

  async listSimulations(
    params: PaginationParams
  ): Promise<PaginatedResponse<SimulationDoc>> {
    const filter = params.search
      ? {
          $or: [
            { name: { $regex: params.search, $options: 'i' } },
            { notes: { $regex: params.search, $options: 'i' } },
            { serviceModel: { $regex: params.search, $options: 'i' } },
            { deploymentModel: { $regex: params.search, $options: 'i' } },
          ],
        }
      : {};
    const total = await SimulationModel.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / params.limit));
    const safePage = Math.min(params.page, totalPages);
    const docs = await SimulationModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * params.limit)
      .limit(params.limit)
      .lean();
    return {
      items: docs.map((d) => stripMongoFields<SimulationDoc>(d as Record<string, unknown>)!),
      pagination: { page: safePage, limit: params.limit, total, totalPages },
    };
  }

  async getSimulationById(id: string): Promise<SimulationDoc | null> {
    const doc = await SimulationModel.findOne({ id }).lean();
    return stripMongoFields<SimulationDoc>(doc as Record<string, unknown> | null);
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
    await SimulationModel.create(doc);
    return doc;
  }

  async updateSimulation(
    id: string,
    patch: Partial<SimulationDoc>
  ): Promise<SimulationDoc | null> {
    const doc = await SimulationModel.findOneAndUpdate(
      { id },
      { ...patch, id, updatedAt: new Date().toISOString() },
      { new: true }
    ).lean();
    return stripMongoFields<SimulationDoc>(doc as Record<string, unknown> | null);
  }

  async deleteSimulation(id: string): Promise<boolean> {
    const res = await SimulationModel.deleteOne({ id });
    await SimulationResultModel.deleteMany({ simulationId: id });
    return res.deletedCount > 0;
  }

  async saveSimulationResult(
    data: Omit<SimulationResultDoc, 'id' | 'createdAt'>
  ): Promise<SimulationResultDoc> {
    const doc: SimulationResultDoc = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    await SimulationResultModel.findOneAndUpdate(
      { simulationId: data.simulationId },
      doc,
      { upsert: true, new: true }
    );
    return doc;
  }

  async getSimulationResultBySimulationId(
    simulationId: string
  ): Promise<SimulationResultDoc | null> {
    const doc = await SimulationResultModel.findOne({ simulationId }).lean();
    return stripMongoFields<SimulationResultDoc>(doc as Record<string, unknown> | null);
  }

  async getLatestSimulationResult(): Promise<SimulationResultDoc | null> {
    const doc = await SimulationResultModel.findOne().sort({ createdAt: -1 }).lean();
    return stripMongoFields<SimulationResultDoc>(doc as Record<string, unknown> | null);
  }

  async listRecommendations(
    params: PaginationParams & { type?: 'service' | 'deployment' }
  ): Promise<PaginatedResponse<RecommendationHistoryDoc>> {
    const filter: Record<string, unknown> = {};
    if (params.type) filter.type = params.type;
    if (params.search) filter.projectName = { $regex: params.search, $options: 'i' };

    const total = await RecommendationHistoryModel.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / params.limit));
    const safePage = Math.min(params.page, totalPages);
    const docs = await RecommendationHistoryModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * params.limit)
      .limit(params.limit)
      .lean();
    return {
      items: docs.map((d) =>
        stripMongoFields<RecommendationHistoryDoc>(d as Record<string, unknown>)!
      ),
      pagination: { page: safePage, limit: params.limit, total, totalPages },
    };
  }

  async createRecommendation(
    data: Omit<RecommendationHistoryDoc, 'id' | 'createdAt'>
  ): Promise<RecommendationHistoryDoc> {
    const doc: RecommendationHistoryDoc = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    await RecommendationHistoryModel.create(doc);
    return doc;
  }

  async getLatestRecommendation(
    type: 'service' | 'deployment'
  ): Promise<RecommendationHistoryDoc | null> {
    const doc = await RecommendationHistoryModel.findOne({ type })
      .sort({ createdAt: -1 })
      .lean();
    return stripMongoFields<RecommendationHistoryDoc>(doc as Record<string, unknown> | null);
  }

  async deleteRecommendation(id: string): Promise<boolean> {
    const res = await RecommendationHistoryModel.deleteOne({ id });
    return res.deletedCount > 0;
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const [totalSimulations, totalConfigurations, totalRecommendations, allSims, activeRateCard] =
      await Promise.all([
        SimulationModel.countDocuments(),
        SavedConfigurationModel.countDocuments(),
        RecommendationHistoryModel.countDocuments(),
        SimulationModel.find().sort({ createdAt: -1 }).lean(),
        this.getActiveRateCard(),
      ]);

    const sims = allSims.map((d) =>
      stripMongoFields<SimulationDoc>(d as Record<string, unknown>)!
    );
    const totalMonthly = sims.reduce(
      (sum, sim) => sum + (sim.costBreakdown?.monthlyTotal ?? 0),
      0
    );
    const averageMonthlyCost =
      sims.length > 0 ? Math.round((totalMonthly / sims.length) * 100) / 100 : 0;
    const latestSimulation = sims[0] ?? null;

    return {
      totalSimulations,
      totalConfigurations,
      totalRecommendations,
      averageMonthlyCost,
      latestMonthlyCost: latestSimulation?.costBreakdown.monthlyTotal ?? 0,
      latestSimulation,
      recentSimulations: sims.slice(0, 5),
      activeRateCard,
      storageBackend: this.backendName,
    };
  }
}
