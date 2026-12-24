import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MetaClient } from '../channels/meta.client';
import { PlatformAppController } from './platform-app.controller';
import { PlatformApp, PlatformAppSchema } from './platform-app.schema';
import { PlatformAppService } from './platform-app.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: PlatformApp.name, schema: PlatformAppSchema }])],
  controllers: [PlatformAppController],
  providers: [PlatformAppService, MetaClient],
  exports: [PlatformAppService],
})
export class PlatformAppModule {}
