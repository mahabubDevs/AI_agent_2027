import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import { TENANT } from '../../core/database/schema';

@Schema({ collection: 'audit_log', timestamps: { createdAt: true, updatedAt: false } })
export class AuditLog {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) actorId: string;
  @Prop({ required: true }) actorRole: string;
  @Prop({ required: true }) action: string;
  @Prop({ type: SchemaTypes.Mixed, default: {} }) detail: object;
}
export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ tenantId: 1, createdAt: -1 });
