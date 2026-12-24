import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditModule } from '../audit/audit.module';
import { MetaAppController } from './meta-app.controller';
import { MetaApp, MetaAppSchema } from './meta-app.schema';
import { MetaAppService } from './meta-app.service';

@Module({
  imports: [AuditModule, MongooseModule.forFeature([{ name: MetaApp.name, schema: MetaAppSchema }])],
  controllers: [MetaAppController],
  providers: [MetaAppService],
  exports: [MetaAppService],
})
export class MetaAppModule {}
