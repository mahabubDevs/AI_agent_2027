import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { NULLABLE_STRING, TENANT } from '../../core/database/schema';

export type AnnouncementKind = 'offers' | 'updates';

/** An offer or a piece of company news. Days are YYYY-MM-DD in the business's time zone, both included. */
@Schema({ collection: 'announcements', timestamps: true })
export class Announcement {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true, type: String }) kind: AnnouncementKind;
  @Prop({ required: true }) title: string;
  @Prop({ required: true }) details: string;
  @Prop(NULLABLE_STRING) startsOn: string | null;
  @Prop(NULLABLE_STRING) endsOn: string | null;
}
export const AnnouncementSchema = SchemaFactory.createForClass(Announcement);
AnnouncementSchema.index({ tenantId: 1, kind: 1 });
