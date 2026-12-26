import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { TENANT } from '../../core/database/schema';

/** An answer kept so that the same question needs no AI next time. One written by a person is only a suggestion until it is approved. */
@Schema({ collection: 'answer_cache', timestamps: true })
export class CachedAnswer {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) key: string;
  @Prop() question: string;
  @Prop({ required: true }) answer: string;
  @Prop({ required: true }) intent: string;
  /** The state of the business information it was written from. Another state means it is not reused. */
  @Prop() stamp?: string;
  @Prop({ type: String, default: 'ai' }) source: 'ai' | 'human';
  /** The AI said the question stands alone, so it may be reused in the middle of a conversation. */
  @Prop({ default: false }) standsAlone: boolean;
  @Prop({ default: 0 }) reused: number;
  /** The business does not want this one reused. */
  @Prop({ default: false }) blocked: boolean;
  updatedAt: Date;
}
export const CachedAnswerSchema = SchemaFactory.createForClass(CachedAnswer);
CachedAnswerSchema.index({ tenantId: 1, key: 1 }, { unique: true });
CachedAnswerSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 30 * 24 * 3600 });
