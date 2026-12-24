import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { NULLABLE_STRING } from '../../core/database/schema';

/** The platform's own Meta app, shared by every business that uses "Connect with Facebook". One record. */
@Schema({ collection: 'platform_meta_app', timestamps: true })
export class PlatformApp {
  @Prop({ default: 'default', unique: true }) key: string;
  @Prop(NULLABLE_STRING) appId: string | null;
  @Prop(NULLABLE_STRING) name: string | null;
  /** Only for apps that use Facebook Login for Business. */
  @Prop(NULLABLE_STRING) configId: string | null;
  @Prop(NULLABLE_STRING) sealedSecret: string | null;
  @Prop({ required: true }) webhookKey: string;
  @Prop({ required: true }) verifyToken: string;
}
export const PlatformAppSchema = SchemaFactory.createForClass(PlatformApp);
