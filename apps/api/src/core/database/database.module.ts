import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { env } from '../config/env';
import { tenantGuard } from './tenant-guard.plugin';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      useFactory: () => ({
        uri: env.mongoUrl,
        serverSelectionTimeoutMS: 5000,
        connectionFactory: (connection: Connection) => {
          connection.plugin(tenantGuard);
          return connection;
        },
      }),
    }),
  ],
})
export class DatabaseModule {}
