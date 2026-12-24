import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import { TENANT } from '../../core/database/schema';

export const COUNTERS = [
  'received', 'aiReplies', 'cachedReplies', 'faqReplies', 'humanReplies', 'failed', 'handovers',
  'apiRequests', 'inputTokens', 'outputTokens', 'estimatedCost', 'responseMsTotal', 'responseCount',
  'uniqueContacts', 'newContacts', 'returningContacts',
  'interested', 'productInquiries', 'priceInquiries', 'orderIntents', 'abandonedInquiries',
] as const;
export type Counters = Record<(typeof COUNTERS)[number], number>;

/** Numbers only, no message text: this is all the Super Admin dashboard reads. */
@Schema({ collection: 'business_daily_stats', timestamps: true, strict: false })
export class BusinessDailyStats {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) day: string;
  @Prop({ type: SchemaTypes.Mixed, default: {} }) byChannel: Record<string, number>;
}
export const BusinessDailyStatsSchema = SchemaFactory.createForClass(BusinessDailyStats);
BusinessDailyStatsSchema.index({ tenantId: 1, day: 1 }, { unique: true });

@Schema({ collection: 'platform_daily_stats', timestamps: true, strict: false })
export class PlatformDailyStats {
  @Prop({ required: true, unique: true }) day: string;
}
export const PlatformDailyStatsSchema = SchemaFactory.createForClass(PlatformDailyStats);
