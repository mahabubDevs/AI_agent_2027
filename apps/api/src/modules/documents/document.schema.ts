import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { TENANT } from '../../core/database/schema';

@Schema({ collection: 'documents', timestamps: true })
export class KnowledgeDocument {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) content: string;
}
export const KnowledgeDocumentSchema = SchemaFactory.createForClass(KnowledgeDocument);
KnowledgeDocumentSchema.index({ tenantId: 1 });
