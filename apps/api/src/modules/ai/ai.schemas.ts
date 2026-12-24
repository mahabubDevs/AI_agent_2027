import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { NULLABLE_STRING, TENANT } from '../../core/database/schema';

@Schema({ collection: 'tenant_ai_providers', timestamps: true })
export class AiSettings {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) provider: string;
  @Prop({ required: true }) model: string;
  @Prop(NULLABLE_STRING) baseUrl: string | null;
  @Prop({ type: Number, default: null }) temperature: number | null;
  @Prop({ required: true }) maxTokens: number;
  @Prop({ required: true }) timeoutMs: number;
  @Prop({ required: true }) dailyLimit: number;
}
export const AiSettingsSchema = SchemaFactory.createForClass(AiSettings);
AiSettingsSchema.index({ tenantId: 1 }, { unique: true });

@Schema({ collection: 'tenant_ai_credentials', timestamps: true })
export class AiCredential {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) sealedKey: string;
  @Prop({ required: true }) last4: string;
}
export const AiCredentialSchema = SchemaFactory.createForClass(AiCredential);
AiCredentialSchema.index({ tenantId: 1 }, { unique: true });

@Schema({ collection: 'ai_request_logs', timestamps: true })
export class AiRequestLog {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) day: string;
  @Prop({ required: true }) provider: string;
  @Prop({ required: true }) model: string;
  @Prop({ default: 'pending' }) status: string;
  @Prop({ default: 0 }) latencyMs: number;
  @Prop({ default: 0 }) inputTokens: number;
  @Prop({ default: 0 }) outputTokens: number;
  /** Null when the Super Admin has set no price for the model. */
  @Prop({ type: Number, default: null }) estimatedCost: number | null;
}
export const AiRequestLogSchema = SchemaFactory.createForClass(AiRequestLog);
AiRequestLogSchema.index({ tenantId: 1, day: 1 });

/** Listed prices in USD per million tokens, kept by the Super Admin. */
@Schema({ collection: 'model_prices' })
export class ModelPrice {
  @Prop({ required: true }) provider: string;
  @Prop({ required: true }) model: string;
  @Prop({ required: true }) inputPerMillion: number;
  @Prop({ required: true }) outputPerMillion: number;
}
export const ModelPriceSchema = SchemaFactory.createForClass(ModelPrice);
ModelPriceSchema.index({ provider: 1, model: 1 }, { unique: true });
