import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { TENANT } from '../../core/database/schema';

@Schema({ collection: 'access_requests', timestamps: true })
export class AccessRequest {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) adminId: string;
  @Prop({ required: true }) reason: string;
  @Prop({ default: 'pending' }) status: 'pending' | 'approved' | 'denied' | 'revoked';
  @Prop({ type: Date, default: null }) expiresAt: Date | null;
}
export const AccessRequestSchema = SchemaFactory.createForClass(AccessRequest);
