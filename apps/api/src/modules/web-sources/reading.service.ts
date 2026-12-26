/** Reads websites and Pages again when they are due. Slow websites do not hold up Pages. */
import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { setTimeout as sleep } from 'node:timers/promises';
import { Model } from 'mongoose';
import { runInTenant } from '../../core/database/tenant-context';
import { CROSS_TENANT } from '../../core/database/tenant-guard.plugin';
import { WebSource, WebSourceKind } from './web-source.schema';
import { WebSourcesService } from './web-sources.service';

const CHECK_MS = 3000;
const STALE_MS = 15 * 60_000;

@Injectable()
export class ReadingService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(ReadingService.name);
  private readonly stop = new AbortController();
  private loops: Promise<void>[] = [];

  constructor(@InjectModel(WebSource.name) private readonly sources: Model<WebSource>, private readonly web: WebSourcesService) {}

  onApplicationBootstrap() {
    this.loops = [this.loop('website'), this.loop('facebook')];
  }

  async onApplicationShutdown() {
    this.stop.abort();
    await Promise.all(this.loops);
  }

  private async loop(kind: WebSourceKind) {
    while (!this.stop.signal.aborted) {
      try {
        const source = await this.claim(kind);
        if (source) {
          await runInTenant(source.tenantId, () => this.web.refresh(source, this.stop.signal));
          continue;
        }
      } catch (error) {
        this.logger.error((error as Error).message);
      }
      await sleep(CHECK_MS, undefined, { signal: this.stop.signal }).catch(() => {});
    }
  }

  private claim(kind: WebSourceKind) {
    const now = new Date();
    return this.sources.findOneAndUpdate(
      { kind, nextReadAt: { $lte: now }, $or: [{ lockedAt: null }, { lockedAt: { $lt: new Date(now.getTime() - STALE_MS) } }] },
      { $set: { lockedAt: now, status: 'reading' } }, { sort: { nextReadAt: 1 }, returnDocument: 'after', ...CROSS_TENANT }).lean();
  }
}
