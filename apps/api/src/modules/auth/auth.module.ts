import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { BillingModule } from '../billing/billing.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { AccountController } from './account.controller';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { PlatformAdmin, PlatformAdminSchema, User, UserSchema } from './user.schema';

@Module({
  imports: [
    BusinessesModule,
    BillingModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: PlatformAdmin.name, schema: PlatformAdminSchema },
    ]),
  ],
  controllers: [AuthController, AccountController],
  providers: [AuthService, { provide: APP_GUARD, useClass: AuthGuard }],
  exports: [MongooseModule],
})
export class AuthModule {}
