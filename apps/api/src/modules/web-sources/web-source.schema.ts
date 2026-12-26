import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import { NULLABLE_STRING, REF, TENANT } from '../../core/database/schema';

export type WebSourceKind = 'website' | 'facebook';

/** A website or connected Page whose public text is the last place the AI looks. */
@Schema({ collection: 'web_sources', timestamps: true })
export class WebSource {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true, type: String }) kind: WebSourceKind;
  /** The website's address, or the id of the connected channel. */
  @Prop({ required: true }) address: string;
  @Prop({ required: true }) name: string;
  @Prop({ type: String, default: 'waiting' }) status: 'waiting' | 'reading' | 'ready' | 'failed';
  @Prop(NULLABLE_STRING) error: string | null;
  /** Identifies the text that was read. It changes when the text does. */
  @Prop({ default: '' }) contentHash: string;
  @Prop({ type: Date, default: null }) readAt: Date | null;
  @Prop({ type: Date, required: true }) nextReadAt: Date;
  @Prop({ type: Date, default: null }) lockedAt: Date | null;
}
export const WebSourceSchema = SchemaFactory.createForClass(WebSource);
WebSourceSchema.index({ tenantId: 1, address: 1 }, { unique: true });
WebSourceSchema.index({ kind: 1, nextReadAt: 1 });

@Schema({ collection: 'web_pages', timestamps: true })
export class WebPage {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ ...REF, type: SchemaTypes.ObjectId }) sourceId: Types.ObjectId;
  @Prop({ default: '' }) url: string;
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) content: string;
}
export const WebPageSchema = SchemaFactory.createForClass(WebPage);
WebPageSchema.index({ tenantId: 1, sourceId: 1 });
