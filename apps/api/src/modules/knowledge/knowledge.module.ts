import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DocumentsModule } from '../documents/documents.module';
import { FaqsModule } from '../faqs/faqs.module';
import { ProductsModule } from '../products/products.module';
import { CachedAnswer, CachedAnswerSchema } from './answer-cache.schema';
import { KnowledgeService } from './knowledge.service';

@Module({
  imports: [ProductsModule, FaqsModule, DocumentsModule, MongooseModule.forFeature([{ name: CachedAnswer.name, schema: CachedAnswerSchema }])],
  providers: [KnowledgeService],
  exports: [KnowledgeService],
})
export class KnowledgeModule {}
