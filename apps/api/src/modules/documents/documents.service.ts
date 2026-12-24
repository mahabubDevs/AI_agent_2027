import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TenantCrud } from '../../common/crud/tenant-crud';
import { BusinessesService } from '../businesses/businesses.service';
import { KnowledgeDocument } from './document.schema';

@Injectable()
export class DocumentsService extends TenantCrud<KnowledgeDocument> {
  constructor(@InjectModel(KnowledgeDocument.name) model: Model<KnowledgeDocument>, private readonly businesses: BusinessesService) {
    super(model, { title: 1 });
  }

  protected changed() {
    return this.businesses.knowledgeChanged();
  }
}
