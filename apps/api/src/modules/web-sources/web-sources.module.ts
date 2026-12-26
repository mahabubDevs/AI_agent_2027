import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BusinessesModule } from '../businesses/businesses.module';
import { ChannelsModule } from '../channels/channels.module';
import { MetaClient } from '../channels/meta.client';
import { PagePostsService } from './page-posts.service';
import { ReaderClient } from './reader.client';
import { ReadingService } from './reading.service';
import { WebPage, WebPageSchema, WebSource, WebSourceSchema } from './web-source.schema';
import { WebSourcesController } from './web-sources.controller';
import { WebSourcesService } from './web-sources.service';

@Module({
  imports: [
    BusinessesModule, ChannelsModule,
    MongooseModule.forFeature([{ name: WebSource.name, schema: WebSourceSchema }, { name: WebPage.name, schema: WebPageSchema }]),
  ],
  controllers: [WebSourcesController],
  providers: [WebSourcesService, ReadingService, ReaderClient, PagePostsService, MetaClient],
  exports: [WebSourcesService],
})
export class WebSourcesModule {}
