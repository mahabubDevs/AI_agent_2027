import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { TENANT } from '../../core/database/schema';

@Schema({ collection: 'answer_cache', timestamps: true })
export class CachedAnswer {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) key: string;
  @Prop({ required: true }) version: number;
  @Prop({ required: true }) answer: string;
  @Prop({ required: true }) intent: string;
}
export const CachedAnswerSchema = SchemaFactory.createForClass(CachedAnswer);
CachedAnswerSchema.index({ tenantId: 1, key: 1 }, { unique: true });
CachedAnswerSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 30 * 24 * 3600 });
