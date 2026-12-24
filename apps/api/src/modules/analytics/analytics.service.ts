import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DAY, dayKey, daysAgo } from '../../common/time';
import { currentTenant, runInTenant } from '../../core/database/tenant-context';
import { CROSS_TENANT } from '../../core/database/tenant-guard.plugin';
import { AiSettings } from '../ai/ai.schemas';
import { SubscriptionEvent } from '../billing/billing.schemas';
import { Tenant } from '../businesses/tenant.schema';
import { Channel } from '../channels/channel.schema';
import { Conversation, Message, Source } from '../conversations/conversation.schemas';
import { BusinessDailyStats, COUNTERS, Counters, PlatformDailyStats } from './stats.schemas';

const count = <T>(items: T[], key: (item: T) => string) =>
  items.reduce<Record<string, number>>((acc, i) => ((acc[key(i)] = (acc[key(i)] ?? 0) + 1), acc), {});

const sum = (rows: any[]) => Object.fromEntries(
  COUNTERS.map((c) => [c, rows.reduce((total, r) => total + (r[c] ?? 0), 0)])) as Counters;

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(BusinessDailyStats.name) private readonly daily: Model<BusinessDailyStats>,
    @InjectModel(PlatformDailyStats.name) private readonly platform: Model<PlatformDailyStats>,
    @InjectModel(Tenant.name) private readonly tenants: Model<Tenant>,
    @InjectModel(Channel.name) private readonly channels: Model<Channel>,
    @InjectModel(SubscriptionEvent.name) private readonly events: Model<SubscriptionEvent>,
    @InjectModel(AiSettings.name) private readonly aiSettings: Model<AiSettings>,
    @InjectModel(Message.name) private readonly messages: Model<Message>,
    @InjectModel(Conversation.name) private readonly conversations: Model<Conversation>,
  ) {}

  /** Live counters for the business home page. */
  async today() {
    const { timezone } = (await this.tenants.findById(currentTenant()).lean())!;
    const day = dayKey(new Date(), timezone);
    const sent = (source: Source) => this.messages.countDocuments({ day, source, status: 'sent' });
    return {
      received: await this.messages.countDocuments({ day, direction: 'in' }),
      aiReplies: await sent('ai'),
      cachedReplies: await sent('cache'),
      faqReplies: await sent('faq'),
      failed: await this.messages.countDocuments({ day, status: 'failed' }),
      waiting: await this.conversations.countDocuments({ mode: 'human' }),
    };
  }


  /** Daily rows and totals for the business in context. */
  async business(days: number) {
    const rows = await this.daily.find({ day: { $gte: daysAgo(days - 1) } }, { _id: 0, tenantId: 0 }).sort({ day: -1 }).lean();
    const totals = sum(rows);
    const byChannel: Record<string, number> = {};
    for (const row of rows) for (const [via, n] of Object.entries(row.byChannel ?? {})) byChannel[via] = (byChannel[via] ?? 0) + n;
    return {
      totals: { ...totals, averageAiMs: totals.responseCount ? Math.round(totals.responseMsTotal / totals.responseCount) : 0 },
      byChannel,
      days: rows,
    };
  }

  async businessForAdmin(tenantId: string, days: number) {
    const tenant = await this.tenants.findById(tenantId).lean();
    if (!tenant) throw new NotFoundException();
    return runInTenant(tenantId, async () => {
      const ai = await this.aiSettings.findOne({}, { provider: 1, model: 1 }).lean();
      return {
        profile: {
          name: tenant.name, industry: tenant.industry, status: tenant.status, billingStatus: tenant.billingStatus,
          registeredAt: tenant.createdAt, provider: ai?.provider ?? null, model: ai?.model ?? null,
        },
        ...(await this.business(days)),
      };
    });
  }

  private async growth(periodDays: number) {
    const since = new Date(Date.now() - periodDays * DAY);
    const events = await this.events.find({}, null, CROSS_TENANT).sort({ createdAt: 1 }).lean();
    const inPeriod = (type: string) => events.filter((e) => e.type === type && e.createdAt >= since).length;
    const paidAtStart = new Set<string>();
    for (const e of events.filter((e) => e.createdAt < since)) {
      if (e.type === 'converted' || e.type === 'reactivated') paidAtStart.add(String(e.tenantId));
      if (e.type === 'cancelled') paidAtStart.delete(String(e.tenantId));
    }
    const converted = inPeriod('converted');
    const ended = converted + inPeriod('trial_expired');
    const cancelled = events.filter((e) => e.type === 'cancelled' && e.createdAt >= since && paidAtStart.has(String(e.tenantId))).length;
    return {
      conversionRate: ended ? converted / ended : null,
      churnRate: paidAtStart.size ? cancelled / paidAtStart.size : null,
    };
  }

  async platformDashboard() {
    const tenants = await this.tenants.find({}, { name: 1, industry: 1, status: 1, billingStatus: 1, createdAt: 1 }).lean();
    const channels = await this.channels.find({ active: true }, { type: 1, tenantId: 1 }, CROSS_TENANT).lean();
    const today = daysAgo(0);
    const stats = (await this.platform.findOne({ day: today }).lean()) as any;
    const recent = await this.daily.find({ day: { $gte: daysAgo(29) } }, { tenantId: 1, aiReplies: 1, cachedReplies: 1, faqReplies: 1 }, CROSS_TENANT).lean() as any[];
    const replied = new Set(recent.filter((r) => r.aiReplies + r.cachedReplies + r.faqReplies > 0).map((r) => String(r.tenantId)));
    const registrations = (length: number) => count(tenants, (t) => dayKey(t.createdAt).slice(0, length));
    const weekStart = (date: Date) => dayKey(new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * DAY));
    return {
      today: {
        totalBusinesses: tenants.length,
        activeToday: stats?.activeBusinesses ?? 0,
        replies: (stats?.aiReplies ?? 0) + (stats?.cachedReplies ?? 0) + (stats?.faqReplies ?? 0),
        uniqueCustomers: stats?.uniqueContacts ?? 0,
        facebookPages: channels.filter((c) => c.type === 'facebook').length,
        whatsappNumbers: channels.filter((c) => c.type === 'whatsapp').length,
      },
      businesses: {
        inactive30Days: tenants.filter((t) => !replied.has(String(t._id))).length,
        suspended: tenants.filter((t) => t.status === 'suspended').length,
        ...count(tenants, (t) => t.billingStatus),
      },
      growth: await this.growth(30),
      registrations: {
        byDay: registrations(10),
        byWeek: count(tenants, (t) => weekStart(t.createdAt)),
        byMonth: registrations(7),
      },
      byIndustry: count(tenants, (t) => t.industry || 'Not set'),
      byChannel: count(channels, (c) => c.type),
      days: await this.platform.find({ day: { $gte: daysAgo(29) } }, { _id: 0 }).sort({ day: -1 }).lean(),
    };
  }
}
