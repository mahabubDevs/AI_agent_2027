/** "Connect with Facebook": the business signs in at Facebook and picks a Page. No tokens are copied by hand. */
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, randomBytes } from 'node:crypto';
import { Model } from 'mongoose';
import { env } from '../../core/config/env';
import { currentTenant, runInTenant } from '../../core/database/tenant-context';
import { CROSS_TENANT } from '../../core/database/tenant-guard.plugin';
import { open, seal } from '../../core/security/crypto';
import type { CommentMode } from '../channels/channel.schema';
import { ChannelsService } from '../channels/channels.service';
import { MetaClient } from '../channels/meta.client';
import { PlatformAppService } from '../platform-app/platform-app.service';
import { FacebookLogin } from './facebook-login.schema';

const PERMISSIONS = ['pages_show_list', 'pages_messaging', 'pages_manage_metadata', 'pages_read_engagement', 'pages_read_user_content', 'pages_manage_engagement'];
const LOGIN_MS = 15 * 60_000;
const CHOOSE_MS = 30 * 60_000;

interface Page { id: string; name: string; token: string }
class LoginFailed extends Error {}

const hash = (value: string) => createHash('sha256').update(value).digest('hex');

@Injectable()
export class FacebookLoginService {
  constructor(
    @InjectModel(FacebookLogin.name) private readonly logins: Model<FacebookLogin>,
    private readonly platform: PlatformAppService,
    private readonly channels: ChannelsService,
    private readonly meta: MetaClient,
  ) {}

  async ready() {
    return { ready: !!(await this.platform.credentials()) };
  }

  /** `browserKey` goes into a cookie and must come back with the visitor. */
  async start(): Promise<{ url: string; browserKey: string }> {
    const app = await this.platform.credentials();
    if (!app) throw new BadRequestException('Connecting with Facebook is not set up yet');
    const state = randomBytes(32).toString('hex'), browserKey = randomBytes(32).toString('hex');
    await this.logins.create({ stateHash: hash(state), browserHash: hash(browserKey), expiresAt: new Date(Date.now() + LOGIN_MS) });
    const version = new URL(env.metaGraphUrl).pathname.split('/').filter(Boolean).at(-1);
    const query = new URLSearchParams({
      client_id: app.appId, redirect_uri: this.platform.redirectUri!, state, response_type: 'code',
      ...(app.configId ? { config_id: app.configId } : { scope: PERMISSIONS.join(','), auth_type: 'rerequest' }),
    });
    return { url: `https://www.facebook.com/${version}/dialog/oauth?${query}`, browserKey };
  }

  /** Facebook sends the visitor back here. Returns the attempt's id, or null when it cannot be trusted. */
  async finish(query: { state?: string; code?: string }, browserKey: string | undefined): Promise<string | null> {
    if (typeof query.state !== 'string' || !browserKey) return null;
    const login = await this.logins.findOneAndUpdate(
      { stateHash: hash(query.state), browserHash: hash(browserKey), usedAt: null, expiresAt: { $gt: new Date() } },
      { $set: { usedAt: new Date(), expiresAt: new Date(Date.now() + CHOOSE_MS) } }, CROSS_TENANT).lean();
    if (!login) return null;
    await runInTenant(login.tenantId, async () => {
      try {
        if (typeof query.code !== 'string') throw new LoginFailed('Facebook did not give permission. Try again and press Continue.');
        const pages = await this.pages(query.code);
        await this.logins.updateOne({ _id: login._id }, { $set: { sealedPages: seal(JSON.stringify(pages), currentTenant()) } });
      } catch (error) {
        if (!(error instanceof LoginFailed)) console.error('Facebook login failed', (error as Error).message);
        const reason = error instanceof LoginFailed ? error.message : 'Something went wrong. Please try again.';
        await this.logins.updateOne({ _id: login._id }, { $set: { error: reason } });
      }
    });
    return String(login._id);
  }

  private async pages(code: string): Promise<Page[]> {
    const app = (await this.platform.credentials())!;
    const appToken = `${app.appId}|${app.secret}`;
    const exchange = (extra: Record<string, string>) => this.meta.ask(
      `oauth/access_token?${new URLSearchParams({ client_id: app.appId, client_secret: app.secret, ...extra })}`, appToken);
    const first = await exchange({ redirect_uri: this.platform.redirectUri!, code });
    if (!first.ok) throw new LoginFailed(`Facebook refused the login: ${first.error}`);
    // Page tokens taken from a long-lasting user token do not run out by themselves.
    const longer = await exchange({ grant_type: 'fb_exchange_token', fb_exchange_token: first.json.access_token });
    const userToken: string = longer.json?.access_token ?? first.json.access_token;

    const found = new Map<string, Page>();
    const add = (page: any) => {
      if (page?.id && page.access_token) found.set(String(page.id), { id: String(page.id), name: String(page.name), token: page.access_token });
    };
    const accounts = await this.meta.ask('me/accounts?fields=id,name,access_token&limit=100', userToken);
    (accounts.json?.data ?? []).forEach(add);
    if (!found.size) {
      // Pages owned by a business portfolio can be missing from that list, but are named in the permission itself.
      const details = await this.meta.ask(`debug_token?${new URLSearchParams({ input_token: userToken })}`, appToken);
      const ids = new Set<string>((details.json?.data?.granular_scopes ?? []).flatMap((s: any) => s.target_ids ?? []).map(String));
      for (const id of [...ids].filter((i) => /^\d+$/.test(i)).slice(0, 50)) {
        add((await this.meta.ask(`${id}?fields=id,name,access_token`, userToken)).json);
      }
    }
    if (!found.size) throw new LoginFailed('No Page was shared. Try again and tick your Page when Facebook asks.');
    return [...found.values()];
  }

  private async open(id: string) {
    const login = await this.logins.findOne({ _id: id, expiresAt: { $gt: new Date() } }).lean();
    if (!login) throw new NotFoundException('This Facebook login has expired. Please connect again.');
    const pages: Page[] = login.sealedPages ? JSON.parse(open(login.sealedPages, currentTenant())) : [];
    return { error: login.error, pages };
  }

  async choices(id: string) {
    const { error, pages } = await this.open(id);
    return { error, pages: pages.map(({ id: pageId, name }) => ({ id: pageId, name })) };
  }

  async connect(id: string, pageId: string, commentMode?: CommentMode) {
    const page = (await this.open(id)).pages.find((p) => p.id === pageId);
    if (!page) throw new NotFoundException('That Page was not shared with us');
    return this.channels.connectFromLogin({ externalId: page.id, name: page.name.slice(0, 120), commentMode }, page.token);
  }
}
