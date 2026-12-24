import 'reflect-metadata';
import { env } from './core/config/env';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function main() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true, logger: ['error', 'warn'] });
  app.useBodyParser('json', { limit: '1mb' });
  // The proxy in front runs on this machine, so rate limits see the visitor's own address.
  app.set('trust proxy', 'loopback');
  app.use(helmet());
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  await app.listen(env.port, '127.0.0.1');
  console.log(`API listening on http://localhost:${env.port}/api`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
