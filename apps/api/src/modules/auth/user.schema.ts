import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { TENANT } from '../../core/database/schema';

@Schema({ collection: 'users', timestamps: true })
export class User {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true, unique: true }) email: string;
  @Prop({ required: true }) passwordHash: string;
  @Prop({ required: true, type: String }) role: 'business_admin' | 'agent';
  @Prop({ default: true }) active: boolean;
  /** Raised on password change, which signs out older sessions. */
  @Prop({ default: 0 }) tokenVersion: number;
}
export const UserSchema = SchemaFactory.createForClass(User);

@Schema({ collection: 'platform_admins' })
export class PlatformAdmin {
  @Prop({ required: true, unique: true }) email: string;
  @Prop({ required: true }) passwordHash: string;
  @Prop({ default: 0 }) tokenVersion: number;
}
export const PlatformAdminSchema = SchemaFactory.createForClass(PlatformAdmin);
