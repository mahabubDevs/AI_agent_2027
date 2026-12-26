import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { dayKey, DAY, endOfDay } from '../../common/time';
import { env } from '../../core/config/env';
import { CROSS_TENANT } from '../../core/database/tenant-guard.plugin';
import { currentTenant, runInTenant } from '../../core/database/tenant-context';
import { BillingStatus, Tenant } from '../businesses/tenant.schema';
import { PaymentRequest, SubscriptionEvent, SubscriptionEventType, UsageCounter } from './billing.schemas';
import { Plan } from './plan.schema';

export const isSubscribed = (tenant: Pick<Tenant, 'billingStatus' | 'trialEndsAt' | 'paidUntil'>) =>
  (tenant.billingStatus === 'paid' && (!tenant.paidUntil || tenant.paidUntil.getTime() > Date.now())) || (tenant.billingStatus === 'trial' && (tenant.trialEndsAt?.getTime() ?? 0) > Date.now());

/** Null: no end, or not subscribed. */
export const validUntil = (tenant: Pick<Tenant, 'billingStatus' | 'trialEndsAt' | 'paidUntil'>) =>
  ({ trial: tenant.trialEndsAt, paid: tenant.paidUntil ?? null, inactive: null })[tenant.billingStatus];

@Injectable()
export class BillingService {
  constructor(
    @InjectModel(Plan.name) private readonly plans: Model<Plan>,
    @InjectModel(PaymentRequest.name) private readonly payments: Model<PaymentRequest>,
    @InjectModel(SubscriptionEvent.name) private readonly events: Model<SubscriptionEvent>,
    @InjectModel(UsageCounter.name) private readonly counters: Model<UsageCounter>,
    @InjectModel(Tenant.name) private readonly tenants: Model<Tenant>,
  ) {}

  async startTrial(tenantId: string) {
    await this.tenants.updateOne({ _id: tenantId }, { $set: { billingStatus: 'trial', trialEndsAt: new Date(Date.now() + env.trialDays * DAY) } });
    await this.event(tenantId, 'trial_started');
  }

  private async event(tenantId: unknown, type: SubscriptionEventType) {
    await runInTenant(tenantId, () => this.events.create({ type }));
  }

  async planOf(tenant: { planId: Types.ObjectId | null }) {
    return tenant.planId ? this.plans.findById(tenant.planId).lean() : null;
  }

  /** Counts one use against a limit. False once the limit is reached. */
  async consume(period: string, limit: number): Promise<boolean> {
    if (limit === 0) return false;
    try {
      await this.counters.updateOne({ period, count: { $lt: limit } }, { $inc: { count: 1 } }, { upsert: true });
      return true;
    } catch (error: any) {
      if (error.code !== 11000) throw error;
      // Either the limit is reached, or two first uses raced; the second update tells them apart.
      const retry = await this.counters.updateOne({ period, count: { $lt: limit } }, { $inc: { count: 1 } });
      return retry.modifiedCount === 1;
    }
  }

  /** Plan limit on automatic replies this month. */
  async consumeReply(): Promise<boolean> {
    const tenant = await this.tenants.findById(currentTenant()).lean();
    const plan = tenant && (await this.planOf(tenant));
    if (!plan?.maxRepliesPerMonth) return true;
    return this.consume(`replies:${dayKey(new Date(), tenant!.timezone).slice(0, 7)}`, plan.maxRepliesPerMonth);
  }

  async overview() {
    const tenant = await this.tenants.findById(currentTenant()).lean();
    const month = dayKey(new Date(), tenant!.timezone).slice(0, 7);
    const used = await this.counters.findOne({ period: `replies:${month}` }).lean();
    return {
      status: tenant!.billingStatus,
      validUntil: validUntil(tenant!),
      active: isSubscribed(tenant!),
      plan: await this.planOf(tenant!),
      repliesThisMonth: used?.count ?? 0,
      plans: await this.plans.find({ active: true }).sort({ priceMonthly: 1 }).lean(),
      requests: await this.payments.find().sort({ createdAt: -1 }).limit(20).lean(),
    };
  }

  async requestPlan(data: { planId: string; method: string; reference: string }) {
    if (!(await this.plans.exists({ _id: data.planId, active: true }))) throw new NotFoundException('Plan not found');
    if (await this.payments.exists({ status: 'pending' })) throw new BadRequestException('A payment is already waiting for approval');
    await this.payments.create(data);
  }

  async setStatus(tenantId: string, status: BillingStatus, planId?: string | null) {
    const tenant = await this.tenants.findById(tenantId).lean();
    if (!tenant) throw new NotFoundException();
    // An end that has passed belongs to an earlier period.
    const ended = status === 'paid' && !!tenant.paidUntil && tenant.paidUntil.getTime() <= Date.now();
    await this.tenants.updateOne({ _id: tenantId }, {
      $set: { billingStatus: status, ...(ended && { paidUntil: null }), ...(planId !== undefined && { planId }) },
    });
    if (status === tenant.billingStatus) return;
    if (status === 'paid') {
      const wasCancelled = await runInTenant(tenantId, async () => this.events.exists({ type: 'cancelled' }));
      await this.event(tenantId, wasCancelled ? 'reactivated' : 'converted');
    } else if (status === 'inactive') {
      await this.event(tenantId, tenant.billingStatus === 'paid' ? 'cancelled' : 'trial_expired');
    }
  }

  /** Super Admin sets the last day by hand, without a payment. A stopped business gets its trial back. */
  async setValidUntil(tenantId: string, day: string) {
    const tenant = await this.tenants.findById(tenantId).lean();
    if (!tenant) throw new NotFoundException();
    const until = endOfDay(day, tenant.timezone);
    if (until.getTime() <= Date.now()) throw new BadRequestException('Choose today or a later day');
    if (tenant.billingStatus === 'inactive') await this.setStatus(tenantId, 'trial');
    await this.tenants.updateOne({ _id: tenantId }, { $set: tenant.billingStatus === 'paid' ? { paidUntil: until } : { trialEndsAt: until } });
  }

  async cancel() {
    await this.setStatus(currentTenant(), 'inactive');
  }

  async expireSubscriptions() {
    const passed = { $lte: new Date() };
    const due = await this.tenants.find({ $or: [
      { billingStatus: 'trial', trialEndsAt: passed }, { billingStatus: 'paid', paidUntil: passed },
    ] }, { _id: 1 }).lean();
    for (const tenant of due) await this.setStatus(String(tenant._id), 'inactive');
  }

  // Super Admin
  listPlans() {
    return this.plans.find().sort({ priceMonthly: 1 }).lean();
  }

  async savePlan(data: Partial<Plan>, id?: string) {
    if (!id) return { _id: (await this.plans.create(data))._id };
    if (!(await this.plans.updateOne({ _id: id }, { $set: data })).matchedCount) throw new NotFoundException();
  }

  async listPayments() {
    const requests = await this.payments.find({}, null, CROSS_TENANT).sort({ createdAt: -1 }).limit(200).lean();
    const names = new Map((await this.tenants.find({ _id: { $in: requests.map((r) => r.tenantId) } }, { name: 1 }).lean())
      .map((t) => [String(t._id), t.name]));
    const plans = new Map((await this.plans.find().lean()).map((p) => [String(p._id), p.name]));
    return requests.map((r) => ({ ...r, business: names.get(String(r.tenantId)), plan: plans.get(String(r.planId)) }));
  }

  async decidePayment(id: string, approve: boolean) {
    const request = await this.payments.findOneAndUpdate(
      { _id: id, status: 'pending' }, { $set: { status: approve ? 'approved' : 'rejected' } }, CROSS_TENANT).lean();
    if (!request) throw new NotFoundException();
    if (approve) await this.setStatus(String(request.tenantId), 'paid', String(request.planId));
    return String(request.tenantId);
  }
}
