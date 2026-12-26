import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AnnouncementsModule } from '../announcements/announcements.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { DocumentsModule } from '../documents/documents.module';
import { FaqsModule } from '../faqs/faqs.module';
import { ProductsModule } from '../products/products.module';
import { WebSourcesModule } from '../web-sources/web-sources.module';
import { CachedAnswer, CachedAnswerSchema } from './answer-cache.schema';
import { KnowledgeService } from './knowledge.service';
import { LearnedController } from './learned.controller';
import { LearnedService } from './learned.service';

@Module({
  imports: [
    ProductsModule, FaqsModule, DocumentsModule, AnnouncementsModule, BusinessesModule, WebSourcesModule,
    MongooseModule.forFeature([{ name: CachedAnswer.name, schema: CachedAnswerSchema }]),
  ],
  controllers: [LearnedController],
  providers: [KnowledgeService, LearnedService],
  exports: [KnowledgeService, LearnedService],
})
export class KnowledgeModule {}
