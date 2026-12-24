import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { runInTenant } from '../../core/database/tenant-context';
import { CROSS_TENANT } from '../../core/database/tenant-guard.plugin';
import { Message } from '../conversations/conversation.schemas';
import { MAX_ATTEMPTS, PipelineService } from './pipeline.service';

const STALE_MS = 5 * 60_000;
/** Longer than a minute, so a per-minute AI limit has passed. */
const RETRY_LATER_MS = 65_000;

@Injectable()
export class WorkerService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(WorkerService.name);
  private running = false;
  private loops: Promise<void>[] = [];

  constructor(
    @InjectModel(Message.name) private readonly messages: Model<Message>,
    private readonly pipeline: PipelineService,
  ) {}

  onApplicationBootstrap() {
    this.running = true;
    this.loops = Array.from({ length: 5 }, () => this.loop());
  }

  async onApplicationShutdown() {
    this.running = false;
    await Promise.all(this.loops);
  }

  private async loop() {
    while (this.running) {
      const worked = await this.runNext().catch((error) => (this.logger.error(error.message), false));
      if (!worked) await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }

  /** Businesses with fewer running jobs go first, so one busy business cannot starve the rest. */
  private async claim() {
    await this.messages.updateMany(
      { jobState: 'running', lockedAt: { $lt: new Date(Date.now() - STALE_MS) } }, { $set: { jobState: 'queued' } }).setOptions(CROSS_TENANT);
    const busy = await this.messages.find({ jobState: 'running' }, { tenantId: 1, conversationId: 1 }, CROSS_TENANT).lean();
    const ready: Record<string, unknown> = { jobState: 'queued', runAt: { $lte: new Date() }, conversationId: { $nin: busy.map((b) => b.conversationId) } };
    for (const filter of [{ ...ready, tenantId: { $nin: busy.map((b) => b.tenantId) } }, ready]) {
      try {
        const job = await this.messages.findOneAndUpdate(
          filter, { $set: { jobState: 'running', lockedAt: new Date() }, $inc: { attempts: 1 } },
          { sort: { runAt: 1 }, returnDocument: 'after', ...CROSS_TENANT }).lean();
        if (job) return job;
      } catch (error: any) {
        if (error.code !== 11000) throw error; // another loop took this conversation
      }
    }
    return null;
  }

  private async runNext(): Promise<boolean> {
    const job = await this.claim();
    if (!job) return false;
    await runInTenant(job.tenantId, async () => {
      const update = (set: Partial<Message>) => this.messages.updateOne({ _id: job._id }, { $set: set });
      try {
        await this.pipeline.process(job._id, job.attempts);
        await update({ jobState: 'done' });
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'Unknown error';
        this.logger.warn(`message ${job._id} attempt ${job.attempts} failed: ${reason}`);
        if (job.attempts < MAX_ATTEMPTS) {
          await update({ jobState: 'queued', runAt: new Date(Date.now() + (job.attempts === 1 ? 5000 : RETRY_LATER_MS)) });
        } else {
          await update({ jobState: 'dead' });
          await this.pipeline.giveUp(job._id, reason);
        }
      }
    });
    return true;
  }
}
