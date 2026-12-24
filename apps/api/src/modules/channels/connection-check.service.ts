/** Asks Meta why a connected Page is, or is not, receiving events, and subscribes it if needed. */
import { BadRequestException, Injectable } from '@nestjs/common';
import { MetaAppService } from '../meta-app/meta-app.service';
import { PlatformAppService } from '../platform-app/platform-app.service';
import { ChannelsService } from './channels.service';
import { MetaClient } from './meta.client';
import { AppCredentials, registerWebhook, WEBHOOK_FIELDS, webhookAnswers } from './webhook-registration';

export interface CheckResult { ok: boolean; text: string }
const FIELDS = WEBHOOK_FIELDS;
const missing = (have: string[]) => FIELDS.filter((f) => !have.includes(f));

@Injectable()
export class ConnectionCheckService {
  constructor(
    private readonly channels: ChannelsService,
    private readonly meta: MetaClient,
    private readonly metaApps: MetaAppService,
    private readonly platform: PlatformAppService,
  ) {}

  /** The Meta app behind a Page: the platform's, or the business's own. */
  private async credentials(viaPlatform: boolean): Promise<AppCredentials | null> {
    if (viaPlatform) return this.platform.credentials();
    const secret = await this.metaApps.secret();
    if (!secret) return null;
    const { webhookPath, verifyToken } = await this.metaApps.view();
    return { secret, webhookPath, verifyToken };
  }

  /** Enters the webhook in the business's own Meta app, then checks everything. */
  async setUpWebhook(id: string, address: string): Promise<CheckResult[]> {
    const { channel, token } = await this.channels.openPage(id);
    if (channel.viaPlatform) return this.check(id); // the platform's webhook is not the business's to change
    const own = await this.credentials(false);
    if (!own) throw new BadRequestException('Save your App Secret first');
    const app = await this.meta.ask('app?fields=id,name', token);
    if (!app.ok) throw new BadRequestException(`The Page access token does not work: ${app.error}`);
    // A Meta app has one Page webhook, so this would cut off everybody who uses the platform's app.
    if (String(app.json.id) === (await this.platform.credentials())?.appId) {
      throw new BadRequestException('This Page uses the platform\'s Meta app. Press "Connect with Facebook" instead.');
    }
    await registerWebhook(this.meta, String(app.json.id), address, own);
    return this.check(id);
  }

  async check(id: string): Promise<CheckResult[]> {
    const { channel, token } = await this.channels.openPage(id);
    const app = await this.meta.ask('app?fields=id,name', token);
    if (!app.ok) return [{ ok: false, text: `The Page access token does not work: ${app.error}` }];
    const { id: appId, name } = app.json;
    return [
      { ok: true, text: `The access token works. It belongs to the Meta app "${name}".` },
      ...(await this.checkWebhook(String(appId), name, await this.credentials(channel.viaPlatform))),
      ...(await this.checkPage(channel.externalId, String(appId), token)),
    ];
  }

  private async checkWebhook(appId: string, name: string, own: AppCredentials | null): Promise<CheckResult[]> {
    if (!own) return [{ ok: false, text: 'No App Secret is saved.' }];
    const answer = await this.meta.ask(`${appId}/subscriptions`, `${appId}|${own.secret}`);
    if (!answer.ok) return [{ ok: false, text: `The saved App Secret does not work for the app "${name}": ${answer.error}` }];
    const results: CheckResult[] = [{ ok: true, text: `The App Secret matches the app "${name}".` }];
    const hook = (answer.json.data ?? []).find((s: any) => s.object === 'page');
    if (!hook) return [...results, { ok: false, text: `The app "${name}" has no webhook for Page. In Webhooks, choose Page (not User) and enter the Callback URL.` }];
    if (!String(hook.callback_url).endsWith(own.webhookPath)) {
      return [...results, { ok: false, text: `The app "${name}" sends Page events to another Callback URL.` }];
    }
    if (!(await webhookAnswers(String(hook.callback_url), own.verifyToken))) {
      return [...results, { ok: false, text: 'The public address saved in Meta no longer answers. Start the tunnel again, enter its new address above and press "Set up webhook".' }];
    }
    const absent = missing((hook.fields ?? []).map((f: any) => f.name ?? f));
    return [...results, absent.length
      ? { ok: false, text: `In Webhooks → Page, press Subscribe next to: ${absent.join(', ')}.` }
      : { ok: true, text: 'The webhook is subscribed to messages and feed.' }];
  }

  private async checkPage(pageId: string, appId: string, token: string): Promise<CheckResult[]> {
    const fields = async () => {
      const answer = await this.meta.ask(`${pageId}/subscribed_apps`, token);
      const found = (answer.json?.data ?? []).find((a: any) => String(a.id) === appId);
      return { error: answer.error, have: (found?.subscribed_fields ?? []) as string[] };
    };
    const before = await fields();
    if (!before.error && !missing(before.have).length) return [{ ok: true, text: 'The Page sends messages and comments to the app.' }];

    // Together first; one refused permission would otherwise block the other field too.
    let error = (await this.meta.ask(`${pageId}/subscribed_apps?subscribed_fields=${FIELDS.join(',')}`, token, {})).error;
    if (error) {
      for (const field of FIELDS) {
        const wanted = [...new Set([...(await fields()).have, field])];
        const answer = await this.meta.ask(`${pageId}/subscribed_apps?subscribed_fields=${wanted.join(',')}`, token, {});
        if (answer.error) error = answer.error;
      }
    }
    const absent = missing((await fields()).have);
    return [absent.length
      ? { ok: false, text: `The Page is not sending ${absent.join(' and ')} to the app. Meta says: ${error || 'no reason given'}` }
      : { ok: true, text: 'The Page was not sending events to the app. This is now fixed: send a new message to test.' }];
  }
}
