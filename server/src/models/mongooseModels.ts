import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['student', 'instructor', 'admin'], default: 'student' },
  },
  { timestamps: true }
);

const RateCardSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    currency: { type: String, enum: ['INR'], default: 'INR' },
    cpuRatePerVcpuMonth: { type: Number, required: true },
    ramRatePerGbMonth: { type: Number, required: true },
    storageRatePerGbMonth: { type: Number, required: true },
    dataTransferRatePerGb: { type: Number, required: true },
    databaseRatePerInstanceMonth: { type: Number, required: true },
    platformRatePerAppMonth: { type: Number, required: true },
    isDefault: { type: Boolean, default: false, index: true },
    isFictionalAcademic: { type: Boolean, default: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false }
);

const SavedConfigurationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    config: { type: Schema.Types.Mixed, required: true },
    rateCardId: { type: String, required: true },
    costSnapshot: { type: Schema.Types.Mixed, required: true },
    createdAt: { type: String, required: true, index: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false }
);

const SimulationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    notes: { type: String, default: '' },
    source: {
      type: String,
      enum: ['cost_calculator', 'auto_scaling', 'combined', 'manual'],
      required: true,
    },
    rateCardId: { type: String, required: true },
    rateCardSnapshot: { type: Schema.Types.Mixed, required: true },
    config: { type: Schema.Types.Mixed, required: true },
    costBreakdown: { type: Schema.Types.Mixed, required: true },
    serviceModel: { type: String, enum: ['IaaS', 'PaaS', 'SaaS'] },
    deploymentModel: {
      type: String,
      enum: ['Public Cloud', 'Private Cloud', 'Hybrid Cloud', 'Community Cloud'],
    },
    autoScalingParams: { type: Schema.Types.Mixed },
    hasAutoScalingResult: { type: Boolean, default: false },
    createdAt: { type: String, required: true, index: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false }
);

const SimulationResultSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    simulationId: { type: String, required: true, unique: true, index: true },
    autoScaling: { type: Schema.Types.Mixed, required: true },
    createdAt: { type: String, required: true, index: true },
  },
  { versionKey: false }
);

const RecommendationHistorySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['service', 'deployment'], required: true, index: true },
    projectName: { type: String, required: true },
    inputs: { type: Schema.Types.Mixed, required: true },
    result: { type: Schema.Types.Mixed, required: true },
    createdAt: { type: String, required: true, index: true },
  },
  { versionKey: false }
);

export const UserModel = mongoose.models.User ?? mongoose.model('User', UserSchema);
export const RateCardModel =
  mongoose.models.RateCard ?? mongoose.model('RateCard', RateCardSchema);
export const SavedConfigurationModel =
  mongoose.models.SavedConfiguration ??
  mongoose.model('SavedConfiguration', SavedConfigurationSchema);
export const SimulationModel =
  mongoose.models.Simulation ?? mongoose.model('Simulation', SimulationSchema);
export const SimulationResultModel =
  mongoose.models.SimulationResult ??
  mongoose.model('SimulationResult', SimulationResultSchema);
export const RecommendationHistoryModel =
  mongoose.models.RecommendationHistory ??
  mongoose.model('RecommendationHistory', RecommendationHistorySchema);
