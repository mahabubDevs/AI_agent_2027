import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { NULLABLE_STRING, TENANT } from '../../core/database/schema';

export type ChannelType = 'facebook' | 'whatsapp';
export type CommentMode = 'off' | 'public' | 'private';
/** The route a message came in by. */
export type Via = 'messenger' | 'comment' | 'whatsapp';

@Schema({ collection: 'channels', timestamps: true })
export class Channel {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true, type: String }) type: ChannelType;
  @Prop({ required: true }) externalId: string;
  @Prop({ required: true }) name: string;
  @Prop(NULLABLE_STRING) sealedToken: string | null;
  /** Connected with the platform's own Meta app instead of the business's. */
  @Prop({ default: false }) viaPlatform: boolean;
  /** Automatic replies to direct messages. */
  @Prop({ default: true }) automation: boolean;
  @Prop({ type: String, default: 'off' }) commentMode: CommentMode;
  /** What comment replies go back to when they are switched on again. */
  @Prop({ type: String }) lastCommentMode?: CommentMode;
  @Prop({ default: true }) active: boolean;
}
export const ChannelSchema = SchemaFactory.createForClass(Channel);
// One live owner per Page or number.
ChannelSchema.index({ type: 1, externalId: 1 }, { unique: true, partialFilterExpression: { active: true } });
