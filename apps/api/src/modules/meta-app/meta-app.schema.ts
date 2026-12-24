import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { NULLABLE_STRING, TENANT } from '../../core/database/schema';

/** A business's own Meta app: the address Meta calls, and the secret that signs those calls. */
@Schema({ collection: 'meta_apps', timestamps: true })
export class MetaApp {
  @Prop(TENANT) tenantId: Types.ObjectId;
  /** Random part of the webhook address. It tells us whose secret to check. */
  @Prop({ required: true, unique: true }) webhookKey: string;
  @Prop({ required: true }) verifyToken: string;
  @Prop(NULLABLE_STRING) sealedSecret: string | null;
}
export const MetaAppSchema = SchemaFactory.createForClass(MetaApp);
MetaAppSchema.index({ tenantId: 1 }, { unique: true });
