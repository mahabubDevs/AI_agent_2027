import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DAY, daysAgo } from '../../common/time';
import { runInTenant } from '../../core/database/tenant-context';
import { CROSS_TENANT } from '../../core/database/tenant-guard.plugin';
import { AiRequestLog } from '../ai/ai.schemas';
import { BillingService } from '../billing/billing.service';
import { Tenant } from '../businesses/tenant.schema';
import { Contact, Conversation, Message } from '../conversations/conversation.schemas';
import { BusinessDailyStats, COUNTERS, Counters, PlatformDailyStats } from './stats.schemas';

const empty = (): Counters => Object.fromEntries(COUNTERS.map((c) => [c, 0])) as Counters;

/** Rebuilds the daily totals from the underlying logs, so the two always agree. */
@Injectable()
export class StatsService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(StatsService.name);
  private timer?: NodeJS.Timeout;

  constructor(
    @InjectModel(Message.name) private readonly messages: Model<Message>,
    @InjectModel(Conversation.name) private readonly conversations: Model<Conversation>,
    @InjectModel(Contact.name) private readonly contacts: Model<Contact>,
    @InjectModel(AiRequestLog.name) private readonly aiLogs: Model<AiRequestLog>,
    @InjectModel(Tenant.name) private readonly tenants: Model<Tenant>,
    @InjectModel(BusinessDailyStats.name) private readonly daily: Model<BusinessDailyStats>,
    @InjectModel(PlatformDailyStats.name) private readonly platform: Model<PlatformDailyStats>,
    private readonly billing: BillingService,
  ) {}

  // Every 2 minutes keeps the dashboards well inside the 5 minute target.
  onApplicationBootstrap() {
    this.timer = setInterval(() => void this.maintain(), 120_000);
  }

  onApplicationShutdown() {
    clearInterval(this.timer);
  }

  async maintain() {
    try {
      await this.billing.expireSubscriptions();
      await this.applyRetention();
      await this.refresh();
    } catch (error: any) {
      this.logger.error(error.message);
    }
  }

  /** Recomputes recent days; abandoned inquiries only show up 48 hours later. */
  async refresh(days = 4) {
    const wanted = Array.from({ length: days }, (_, i) => daysAgo(i));
    for (const day of wanted) {
      const active = await this.messages.distinct('tenantId', { day }).setOptions(CROSS_TENANT);
      for (const tenantId of active) await runInTenant(tenantId, () => this.computeDay(day));
      await this.computePlatform(day);
    }
  }

  private async computeDay(day: string) {
    const totals = empty();
    const byChannel: Record<string, number> = {};
    const messages = await this.messages.find({ day }, { body: 0 }).lean();
    const contacts = new Set<string>(), fresh = new Set<string>(), returning = new Set<string>(), interested = new Set<string>();
    const inquiries: typeof messages = [];
    for (const m of messages) {
      const contact = String(m.contactId);
      if (m.direction === 'in') {
        totals.received++;
        contacts.add(contact);
        if (m.newContact) fresh.add(contact);
        if (m.returning) returning.add(contact);
        if (m.handover) totals.handovers++;
        if (m.intent === 'product' || m.intent === 'price') inquiries.push(m);
        if (m.intent === 'product') totals.productInquiries++;
        if (m.intent === 'price') totals.priceInquiries++;
        if (m.intent === 'order') totals.orderIntents++;
        if (m.intent && m.intent !== 'other') interested.add(contact);
      } else if (m.status === 'failed') {
        totals.failed++;
      } else if (m.status === 'sent') {
        const kind = { ai: 'aiReplies', cache: 'cachedReplies', faq: 'faqReplies', human: 'humanReplies' } as const;
        const counter = kind[m.source as keyof typeof kind];
        if (!counter) continue;
        totals[counter]++;
        byChannel[m.via] = (byChannel[m.via] ?? 0) + 1;
        if (m.source === 'ai' && m.responseMs !== undefined) {
          totals.responseMsTotal += m.responseMs;
          totals.responseCount++;
        }
      }
    }
    for (const inquiry of inquiries) {
      if (Date.now() - inquiry.createdAt.getTime() < 2 * DAY) continue;
      const followedUp = await this.messages.exists({
        conversationId: inquiry.conversationId, direction: 'in', createdAt: { $gt: inquiry.createdAt },
      });
      if (!followedUp) totals.abandonedInquiries++;
    }
    for (const log of await this.aiLogs.find({ day }).lean()) {
      totals.apiRequests++;
      totals.inputTokens += log.inputTokens;
      totals.outputTokens += log.outputTokens;
      totals.estimatedCost += log.estimatedCost ?? 0;
    }
    Object.assign(totals, {
      uniqueContacts: contacts.size, newContacts: fresh.size, returningContacts: returning.size, interested: interested.size,
    });
    await this.daily.updateOne({ day }, { $set: { ...totals, byChannel } }, { upsert: true, strict: false });
  }

  private async computePlatform(day: string) {
    const rows = (await this.daily.find({ day }, null, CROSS_TENANT).lean()) as unknown as Counters[];
    const totals = empty();
    for (const row of rows) for (const c of COUNTERS) totals[c] += row[c] ?? 0;
    const activeBusinesses = rows.filter((r) => r.aiReplies + r.cachedReplies + r.faqReplies > 0).length;
    await this.platform.updateOne({ day }, { $set: { ...totals, activeBusinesses } }, { upsert: true, strict: false });
  }

  private async applyRetention() {
    const limited = await this.tenants.find({ retentionDays: { $gt: 0 } }, { retentionDays: 1 }).lean();
    for (const tenant of limited) {
      const before = new Date(Date.now() - tenant.retentionDays * DAY);
      await runInTenant(tenant._id, async () => {
        await this.messages.deleteMany({ createdAt: { $lt: before } });
        const old = await this.conversations.find({ lastInboundAt: { $lt: before } }, { _id: 1 }).lean();
        await this.conversations.deleteMany({ _id: { $in: old.map((c) => c._id) } });
        await this.contacts.deleteMany({ lastSeenAt: { $lt: before } });
      });
    }
  }
}
