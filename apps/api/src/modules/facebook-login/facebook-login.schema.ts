import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { NULLABLE_STRING, TENANT } from '../../core/database/schema';

/** One "Connect with Facebook" attempt. Removed by the database once it expires. */
@Schema({ collection: 'facebook_logins', timestamps: true })
export class FacebookLogin {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true, unique: true }) stateHash: string;
  /** Ties the attempt to the browser that started it, so nobody else can be led to finish it. */
  @Prop({ required: true }) browserHash: string;
  @Prop({ type: Date, default: null }) usedAt: Date | null;
  @Prop(NULLABLE_STRING) error: string | null;
  /** Pages and their tokens, encrypted. */
  @Prop(NULLABLE_STRING) sealedPages: string | null;
  @Prop({ type: Date, required: true, index: { expires: 0 } }) expiresAt: Date;
}
export const FacebookLoginSchema = SchemaFactory.createForClass(FacebookLogin);
