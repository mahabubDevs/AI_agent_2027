import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'node:crypto';
import { Model } from 'mongoose';
import { currentTenant } from '../../core/database/tenant-context';
import { CROSS_TENANT } from '../../core/database/tenant-guard.plugin';
import { open, seal } from '../../core/security/crypto';
import { MetaApp } from './meta-app.schema';

const random = () => randomBytes(18).toString('hex');

@Injectable()
export class MetaAppService {
  constructor(@InjectModel(MetaApp.name) private readonly apps: Model<MetaApp>) {}

  /** The business's record, created with fresh address and token on first use. */
  private async own() {
    await this.apps.updateOne({}, { $setOnInsert: { webhookKey: random(), verifyToken: random() } }, { upsert: true });
    return (await this.apps.findOne().lean())!;
  }

  async view() {
    const app = await this.own();
    return { webhookPath: `/api/webhooks/meta/${app.webhookKey}`, verifyToken: app.verifyToken, hasSecret: !!app.sealedSecret };
  }

  async saveSecret(appSecret: string) {
    await this.own();
    await this.apps.updateOne({}, { $set: { sealedSecret: seal(appSecret, currentTenant()) } });
  }

  /** For calls to Meta only. Must never be returned to a client. */
  async secret(): Promise<string | null> {
    const app = await this.own();
    return app.sealedSecret ? open(app.sealedSecret, currentTenant()) : null;
  }

  /** For the webhook, before any tenant is known. The secret must never leave the server. */
  async byWebhookKey(webhookKey: string) {
    const app = await this.apps.findOne({ webhookKey }, null, CROSS_TENANT).lean();
    if (!app) return null;
    const tenantId = String(app.tenantId);
    return { tenantId, verifyToken: app.verifyToken, appSecret: app.sealedSecret ? open(app.sealedSecret, tenantId) : null };
  }
}
