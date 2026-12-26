import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import { PLATFORM_TZ } from '../../common/time';

export const DEFAULT_HANDOVER = 'A member of our team will reply to you shortly.';
export type BillingStatus = 'trial' | 'paid' | 'inactive';

/** Not tenant-guarded (it is the tenant): always look it up by its own id. */
@Schema({ collection: 'tenants', timestamps: true })
export class Tenant {
  @Prop({ required: true }) name: string;
  @Prop({ default: '' }) industry: string;
  @Prop({ default: 'active' }) status: 'active' | 'suspended';
  /** The main switch for automatic replies on every channel. */
  @Prop({ default: true }) autoReply: boolean;
  @Prop({ default: PLATFORM_TZ }) timezone: string;
  @Prop({ default: DEFAULT_HANDOVER }) handoverMessage: string;
  @Prop({ default: 0 }) retentionDays: number;
  /** Bumped on every knowledge or AI settings change, which retires cached answers. */
  @Prop({ default: 1 }) knowledgeVersion: number;
  @Prop({ default: 'trial' }) billingStatus: BillingStatus;
  @Prop({ type: Date, default: null }) trialEndsAt: Date | null;
  /** Null: paid without an end. */
  @Prop({ type: Date, default: null }) paidUntil: Date | null;
  @Prop({ type: SchemaTypes.ObjectId, default: null }) planId: Types.ObjectId | null;
  createdAt: Date;
}
export const TenantSchema = SchemaFactory.createForClass(Tenant);
