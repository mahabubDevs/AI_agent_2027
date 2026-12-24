import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditModule } from '../audit/audit.module';
import { ChannelsModule } from '../channels/channels.module';
import { MetaClient } from '../channels/meta.client';
import { PlatformAppModule } from '../platform-app/platform-app.module';
import { FacebookLoginController } from './facebook-login.controller';
import { FacebookLogin, FacebookLoginSchema } from './facebook-login.schema';
import { FacebookLoginService } from './facebook-login.service';

@Module({
  imports: [AuditModule, ChannelsModule, PlatformAppModule, MongooseModule.forFeature([{ name: FacebookLogin.name, schema: FacebookLoginSchema }])],
  controllers: [FacebookLoginController],
  providers: [FacebookLoginService, MetaClient],
})
export class FacebookLoginModule {}
