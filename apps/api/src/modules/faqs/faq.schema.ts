import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { TENANT } from '../../core/database/schema';

@Schema({ collection: 'faqs', timestamps: true })
export class Faq {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) question: string;
  @Prop({ required: true }) answer: string;
  @Prop({ type: [String], default: [] }) keywords: string[];
}
export const FaqSchema = SchemaFactory.createForClass(Faq);
FaqSchema.index({ tenantId: 1 });
