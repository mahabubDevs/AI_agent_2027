import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { TENANT } from '../../core/database/schema';

@Schema({ collection: 'alerts', timestamps: true })
export class Alert {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) code: string;
  @Prop({ required: true }) message: string;
  @Prop({ type: Date, default: null }) resolvedAt: Date | null;
}
export const AlertSchema = SchemaFactory.createForClass(Alert);
AlertSchema.index({ tenantId: 1, code: 1 }, { unique: true, partialFilterExpression: { resolvedAt: null } });
