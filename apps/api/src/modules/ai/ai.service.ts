import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { dayKey } from '../../common/time';
import { currentTenant } from '../../core/database/tenant-context';
import { open, seal } from '../../core/security/crypto';
import { AlertsService } from '../alerts/alerts.service';
import { BillingService } from '../billing/billing.service';
import { BusinessesService } from '../businesses/businesses.service';
import { complete, ProviderError } from './ai.adapter';
import { AiCredential, AiRequestLog, AiSettings, ModelPrice } from './ai.schemas';
import { providers } from './providers';
import { ChatMessage, Completion, CompletionRequest } from './providers/provider.types';

export type ProviderSettings = Omit<CompletionRequest, 'system' | 'messages'> & { dailyLimit: number };

export class DailyLimitReached extends Error {}
export class NotAllowedByPlan extends Error {}

export interface SettingsInput {
  provider: string; model: string; apiKey?: string; baseUrl: string | null; temperature: number | null;
  maxTokens: number; timeoutMs: number; dailyLimit: number;
}

@Injectable()
export class AiService {
  constructor(
    @InjectModel(AiSettings.name) private readonly settings: Model<AiSettings>,
    @InjectModel(AiCredential.name) private readonly credentials: Model<AiCredential>,
    @InjectModel(AiRequestLog.name) private readonly logs: Model<AiRequestLog>,
    @InjectModel(ModelPrice.name) private readonly prices: Model<ModelPrice>,
    private readonly businesses: BusinessesService,
    private readonly billing: BillingService,
    private readonly alerts: AlertsService,
  ) {}

  private async allowed(provider: string, model: string) {
    const plan = await this.billing.planOf(await this.businesses.current());
    return (!plan?.allowedProviders.length || plan.allowedProviders.includes(provider))
      && (!plan?.allowedModels.length || plan.allowedModels.includes(model));
  }

  async view() {
    const settings = await this.settings.findOne({}, { _id: 0, tenantId: 0 }).lean();
    const credential = await this.credentials.findOne().lean();
    return {
      providers: Object.entries(providers).map(([id, p]) => ({ id, label: p.label, customBaseUrl: p.customBaseUrl })),
      settings,
      maskedKey: credential ? `••••••••${credential.last4}` : null,
    };
  }

  async save(input: SettingsInput) {
    const { apiKey, ...data } = input;
    data.baseUrl = providers[data.provider].customBaseUrl ? data.baseUrl : null;
    if (providers[data.provider].customBaseUrl && !data.baseUrl) throw new BadRequestException('This provider needs a base URL');
    if (!(await this.allowed(data.provider, data.model))) throw new BadRequestException('Your plan does not allow this provider or model');
    const old = await this.settings.findOne().lean();
    // A saved key is only ever sent to the destination it was entered for.
    if (old && !apiKey && (old.provider !== data.provider || old.baseUrl !== data.baseUrl)) await this.credentials.deleteMany({});
    await this.settings.updateOne({}, { $set: data }, { upsert: true });
    if (apiKey) {
      await this.credentials.updateOne({}, { $set: { sealedKey: seal(apiKey, currentTenant()), last4: apiKey.slice(-4) } }, { upsert: true });
    }
    await this.businesses.knowledgeChanged();
  }

  async deleteKey() {
    await this.credentials.deleteMany({});
  }

  /** Decrypts the key just before use. The result must never be logged or returned to a client. */
  async load(): Promise<ProviderSettings | null> {
    const settings = await this.settings.findOne().lean();
    const credential = await this.credentials.findOne().lean();
    if (!settings || !credential) return null;
    return {
      provider: settings.provider, model: settings.model, apiKey: open(credential.sealedKey, currentTenant()),
      baseUrl: settings.baseUrl, temperature: settings.temperature, maxTokens: settings.maxTokens,
      timeoutMs: settings.timeoutMs, dailyLimit: settings.dailyLimit,
    };
  }

  async test() {
    const settings = await this.load();
    if (!settings) return { ok: false, message: 'Save a provider, model and API key first.' };
    try {
      await complete({ ...settings, system: 'This is a connection test.', messages: [{ role: 'user', content: 'Reply with OK.' }] });
    } catch (error) {
      if (error instanceof ProviderError) return { ok: false, message: error.message };
      throw error;
    }
    await this.alerts.resolveCodes('ai_');
    return { ok: true, message: 'Connected. The key and model work.' };
  }

  /** A billed call: checks plan and daily limit, then logs tokens, time and estimated cost. */
  async run(settings: ProviderSettings, system: string, messages: ChatMessage[]): Promise<Completion> {
    if (!(await this.allowed(settings.provider, settings.model))) throw new NotAllowedByPlan();
    const day = dayKey(new Date(), (await this.businesses.current()).timezone);
    if (!(await this.billing.consume(`ai:${day}`, settings.dailyLimit))) throw new DailyLimitReached();
    const log = await this.logs.create({ day, provider: settings.provider, model: settings.model });
    const started = Date.now();
    const finish = (data: Partial<AiRequestLog>) =>
      this.logs.updateOne({ _id: log._id }, { $set: { ...data, latencyMs: Date.now() - started } });
    try {
      const completion = await complete({ ...settings, system, messages });
      const price = await this.prices.findOne({ provider: settings.provider, model: settings.model }).lean();
      await finish({
        status: 'ok', inputTokens: completion.inputTokens, outputTokens: completion.outputTokens,
        estimatedCost: price
          ? (completion.inputTokens * price.inputPerMillion + completion.outputTokens * price.outputPerMillion) / 1e6 : null,
      });
      await this.alerts.resolveCodes('ai_');
      return completion;
    } catch (error) {
      await finish({ status: error instanceof ProviderError ? error.code : 'error' });
      throw error;
    }
  }

  // Super Admin
  listPrices() {
    return this.prices.find().sort({ provider: 1, model: 1 }).lean();
  }

  async savePrice(data: ModelPrice) {
    await this.prices.updateOne({ provider: data.provider, model: data.model }, { $set: data }, { upsert: true });
  }
}
