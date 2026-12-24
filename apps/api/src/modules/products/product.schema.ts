import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { TENANT } from '../../core/database/schema';

@Schema({ collection: 'products', timestamps: true })
export class Product {
  @Prop(TENANT) tenantId: Types.ObjectId;
  @Prop({ required: true }) name: string;
  @Prop({ default: '' }) description: string;
  @Prop({ type: Number, default: null }) price: number | null;
  @Prop({ default: 'BDT' }) currency: string;
  @Prop({ default: true }) available: boolean;
}
export const ProductSchema = SchemaFactory.createForClass(Product);
ProductSchema.index({ tenantId: 1, name: 1 });
