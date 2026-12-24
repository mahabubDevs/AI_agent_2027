import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { REF, TENANT } from '../../core/database/schema';

@Schema({ collection: 'payment_requests', timestamps: true })
export class PaymentRequest {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop(REF) planId: Types.ObjectId;
  @Prop({ required: true }) method: string;
  @Prop({ required: true }) reference: string;
  @Prop({ default: 'pending' }) status: 'pending' | 'approved' | 'rejected';
}
export const PaymentRequestSchema = SchemaFactory.createForClass(PaymentRequest);

export type SubscriptionEventType = 'trial_started' | 'converted' | 'trial_expired' | 'cancelled' | 'reactivated';

/** History behind the conversion and churn rates. */
@Schema({ collection: 'subscription_events', timestamps: { createdAt: true, updatedAt: false } })
export class SubscriptionEvent {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true, type: String }) type: SubscriptionEventType;
  createdAt: Date;
}
export const SubscriptionEventSchema = SchemaFactory.createForClass(SubscriptionEvent);

/** One counter per business and period, so limits hold under parallel requests. */
@Schema({ collection: 'usage_counters' })
export class UsageCounter {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) period: string;
  @Prop({ default: 0 }) count: number;
}
export const UsageCounterSchema = SchemaFactory.createForClass(UsageCounter);
UsageCounterSchema.index({ tenantId: 1, period: 1 }, { unique: true });
