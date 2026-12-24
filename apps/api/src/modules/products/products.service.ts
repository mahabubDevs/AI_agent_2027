import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TenantCrud } from '../../common/crud/tenant-crud';
import { BusinessesService } from '../businesses/businesses.service';
import { Product } from './product.schema';

@Injectable()
export class ProductsService extends TenantCrud<Product> {
  constructor(@InjectModel(Product.name) model: Model<Product>, private readonly businesses: BusinessesService) {
    super(model, { name: 1 });
  }

  protected changed() {
    return this.businesses.knowledgeChanged();
  }
}
