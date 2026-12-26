import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CROSS_TENANT } from '../../core/database/tenant-guard.plugin';
import { validUntil } from '../billing/billing.service';
import { AiSettings } from '../ai/ai.schemas';
import { Tenant } from '../businesses/tenant.schema';
import { Channel } from '../channels/channel.schema';

/** Account details only. Nothing here reads messages, documents or keys. */
@Injectable()
export class AdminBusinessesService {
  constructor(
    @InjectModel(Tenant.name) private readonly tenants: Model<Tenant>,
    @InjectModel(Channel.name) private readonly channels: Model<Channel>,
    @InjectModel(AiSettings.name) private readonly aiSettings: Model<AiSettings>,
  ) {}

  async list() {
    const tenants = await this.tenants.find().sort({ createdAt: -1 }).lean();
    const settings = new Map((await this.aiSettings.find({}, { tenantId: 1, provider: 1, model: 1 }, CROSS_TENANT).lean())
      .map((s) => [String(s.tenantId), s]));
    const channels = await this.channels.find({ active: true }, { tenantId: 1 }, CROSS_TENANT).lean();
    return tenants.map((t) => ({
      _id: t._id, name: t.name, industry: t.industry, status: t.status, createdAt: t.createdAt,
      billingStatus: t.billingStatus, planId: t.planId, validUntil: validUntil(t),
      provider: settings.get(String(t._id))?.provider ?? null,
      model: settings.get(String(t._id))?.model ?? null,
      channels: channels.filter((c) => String(c.tenantId) === String(t._id)).length,
    }));
  }

  async setStatus(id: string, status: Tenant['status']) {
    const result = await this.tenants.updateOne({ _id: id }, { $set: { status } });
    if (!result.matchedCount) throw new NotFoundException();
  }
}
