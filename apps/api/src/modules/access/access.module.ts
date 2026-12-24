import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditModule } from '../audit/audit.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { ConversationsModule } from '../conversations/conversations.module';
import { DocumentsModule } from '../documents/documents.module';
import { AccessRequest, AccessRequestSchema } from './access-request.schema';
import { AccessController } from './access.controller';
import { AccessService } from './access.service';
import { AdminAccessController } from './admin-access.controller';

@Module({
  imports: [
    AuditModule, BusinessesModule, ConversationsModule, DocumentsModule,
    MongooseModule.forFeature([{ name: AccessRequest.name, schema: AccessRequestSchema }]),
  ],
  controllers: [AccessController, AdminAccessController],
  providers: [AccessService],
})
export class AccessModule {}
