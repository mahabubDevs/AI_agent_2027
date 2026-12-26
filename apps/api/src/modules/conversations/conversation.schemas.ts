import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import { NULLABLE_STRING, REF, TENANT } from '../../core/database/schema';
import type { Via } from '../channels/channel.schema';

@Schema({ collection: 'business_contacts' })
export class Contact {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) channelType: string;
  @Prop({ required: true }) externalUserId: string;
  @Prop(NULLABLE_STRING) name: string | null;
  @Prop({ required: true }) firstSeenAt: Date;
  @Prop({ required: true }) lastSeenAt: Date;
}
export const ContactSchema = SchemaFactory.createForClass(Contact);
ContactSchema.index({ tenantId: 1, channelType: 1, externalUserId: 1 }, { unique: true });

@Schema({ collection: 'conversations', timestamps: true })
export class Conversation {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop(REF) channelId: Types.ObjectId;
  @Prop(REF) contactId: Types.ObjectId;
  @Prop({ required: true, type: String }) via: Via;
  /** The customer for direct messages, the comment for comment threads. */
  @Prop({ required: true }) threadId: string;
  @Prop({ type: String, default: 'ai' }) mode: 'ai' | 'human';
  @Prop(NULLABLE_STRING) handoverReason: string | null;
  /** Waiting only for something technical, so the AI tries again with the customer's next message. */
  @Prop({ default: false }) autoResume: boolean;
  @Prop({ required: true }) lastInboundAt: Date;
}
export const ConversationSchema = SchemaFactory.createForClass(Conversation);
ConversationSchema.index({ tenantId: 1, channelId: 1, via: 1, threadId: 1 }, { unique: true });

export type Source = 'customer' | 'faq' | 'cache' | 'ai' | 'human' | 'system';
export type Intent = 'product' | 'price' | 'order' | 'other';

/**
 * Customer and reply history. An inbound message is also its own queue entry (jobState),
 * so storing it and queuing it happen in one atomic write.
 */
@Schema({ collection: 'customer_interactions', timestamps: true })
export class Message {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop(REF) conversationId: Types.ObjectId;
  @Prop(REF) contactId: Types.ObjectId;
  @Prop({ required: true, type: String }) via: Via;
  @Prop({ required: true }) day: string;
  @Prop({ required: true, type: String }) direction: 'in' | 'out';
  @Prop({ required: true, type: String }) source: Source;
  @Prop({ required: true }) body: string;
  @Prop({ type: String }) externalId?: string;
  @Prop({ type: SchemaTypes.ObjectId }) replyTo?: Types.ObjectId;
  @Prop({ required: true, type: String }) status: 'received' | 'pending' | 'sent' | 'failed';
  @Prop(NULLABLE_STRING) error: string | null;
  @Prop({ type: String }) intent?: Intent;
  @Prop({ default: false }) newContact: boolean;
  @Prop({ default: false }) returning: boolean;
  @Prop({ default: false }) handover: boolean;
  /** Time from receiving the question to sending this reply. */
  @Prop({ type: Number }) responseMs?: number;
  @Prop({ type: String }) jobState?: 'queued' | 'running' | 'done' | 'dead';
  @Prop({ type: Date }) runAt?: Date;
  @Prop({ type: Date }) lockedAt?: Date;
  @Prop({ default: 0 }) attempts: number;
  createdAt: Date;
}
export const MessageSchema = SchemaFactory.createForClass(Message);
// A repeated webhook delivery cannot create a second message or a second reply.
MessageSchema.index({ tenantId: 1, via: 1, externalId: 1 }, { unique: true, partialFilterExpression: { externalId: { $type: 'string' } } });
MessageSchema.index({ tenantId: 1, replyTo: 1 }, { unique: true, partialFilterExpression: { replyTo: { $type: 'objectId' } } });
// One running job per conversation keeps replies in order.
MessageSchema.index({ conversationId: 1 }, { unique: true, partialFilterExpression: { jobState: 'running' }, name: 'one_running_job' });
MessageSchema.index({ jobState: 1, runAt: 1 });
MessageSchema.index({ tenantId: 1, conversationId: 1, createdAt: 1 });
MessageSchema.index({ tenantId: 1, day: 1 });
