import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'plans', timestamps: true })
export class Plan {
  @Prop({ required: true }) name: string;
  @Prop({ required: true }) priceMonthly: number;
  @Prop({ default: 'BDT' }) currency: string;
  /** 0 means no limit. */
  @Prop({ default: 0 }) maxChannels: number;
  @Prop({ default: 0 }) maxRepliesPerMonth: number;
  /** Empty means the business chooses freely. */
  @Prop({ type: [String], default: [] }) allowedProviders: string[];
  @Prop({ type: [String], default: [] }) allowedModels: string[];
  @Prop({ default: true }) active: boolean;
}
export const PlanSchema = SchemaFactory.createForClass(Plan);
