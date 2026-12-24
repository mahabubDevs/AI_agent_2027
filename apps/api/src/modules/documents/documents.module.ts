import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BusinessesModule } from '../businesses/businesses.module';
import { KnowledgeDocument, KnowledgeDocumentSchema } from './document.schema';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { UploadController } from './upload.controller';

@Module({
  imports: [BusinessesModule, MongooseModule.forFeature([{ name: KnowledgeDocument.name, schema: KnowledgeDocumentSchema }])],
  controllers: [DocumentsController, UploadController],
  providers: [DocumentsService],
  exports: [MongooseModule],
})
export class DocumentsModule {}
