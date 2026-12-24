import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'node:crypto';
import { Model } from 'mongoose';
import { env } from '../../core/config/env';
import { open, seal } from '../../core/security/crypto';
import { MetaClient } from '../channels/meta.client';
import { AppCredentials, registerWebhook } from '../channels/webhook-registration';
import { PlatformApp } from './platform-app.schema';

const OWNER = 'platform';
const random = () => randomBytes(18).toString('hex');

@Injectable()
export class PlatformAppService {
  constructor(@InjectModel(PlatformApp.name) private readonly apps: Model<PlatformApp>, private readonly meta: MetaClient) {}

  private async record() {
    await this.apps.updateOne({ key: 'default' }, { $setOnInsert: { webhookKey: random(), verifyToken: random() } }, { upsert: true });
    return (await this.apps.findOne({ key: 'default' }).lean())!;
  }

  get redirectUri() {
    return env.publicUrl ? `${env.publicUrl}/api/facebook/callback` : null;
  }

  async view() {
    const app = await this.record();
    return { appId: app.appId, name: app.name, configId: app.configId, hasSecret: !!app.sealedSecret, redirectUri: this.redirectUri };
  }

  /** For calls to Meta only. The secret must never be returned to a client. Null until everything is set. */
  async credentials(): Promise<(AppCredentials & { appId: string; configId: string | null }) | null> {
    const app = await this.record();
    if (!app.appId || !app.sealedSecret || !env.publicUrl) return null;
    return {
      appId: app.appId, configId: app.configId, secret: open(app.sealedSecret, OWNER),
      webhookPath: `/api/webhooks/meta/${app.webhookKey}`, verifyToken: app.verifyToken,
    };
  }

  /** Saves the app only when Meta confirms the ID and secret belong together, then enters the webhook in it. */
  async save(input: { appId: string; appSecret?: string; configId: string | null }): Promise<{ warning?: string }> {
    const old = await this.record();
    const secret = input.appSecret ?? (old.appId === input.appId && old.sealedSecret ? open(old.sealedSecret, OWNER) : null);
    if (!secret) throw new BadRequestException('Enter the App Secret of this app');
    const app = await this.meta.ask(`${input.appId}?fields=id,name`, `${input.appId}|${secret}`);
    if (!app.ok) throw new BadRequestException(`Meta did not accept this App ID and secret: ${app.error}`);
    await this.apps.updateOne({ key: 'default' }, {
      $set: { appId: input.appId, name: String(app.json.name), configId: input.configId, sealedSecret: seal(secret, OWNER) },
    });
    const saved = await this.credentials();
    if (!saved) return { warning: 'Saved, but PUBLIC_URL is not set on the server, so businesses cannot use it yet.' };
    try {
      await registerWebhook(this.meta, saved.appId, env.publicUrl!, saved);
    } catch (error) {
      return { warning: `Saved, but the webhook is not set: ${(error as Error).message}` };
    }
    if (await this.redirectRefused(saved)) {
      return { warning: 'Saved, but Facebook does not accept the redirect address yet. Do step 1 in your Meta app, then press this button again.' };
    }
    return {};
  }

  /** Meta checks the redirect address before the code, so a made-up code shows whether the address is allowed. */
  private async redirectRefused(app: { appId: string; secret: string }) {
    const query = new URLSearchParams({ client_id: app.appId, client_secret: app.secret, redirect_uri: this.redirectUri!, code: 'check' });
    return (await this.meta.ask(`oauth/access_token?${query}`, `${app.appId}|${app.secret}`)).code === 191;
  }

  async byWebhookKey(webhookKey: string) {
    const app = await this.apps.findOne({ webhookKey }).lean();
    if (!app) return null;
    return { tenantId: null, verifyToken: app.verifyToken, appSecret: app.sealedSecret ? open(app.sealedSecret, OWNER) : null };
  }
}
