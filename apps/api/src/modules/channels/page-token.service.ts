/** Turns the short-lived token people copy from Meta's tools into one that keeps working. */
import { Injectable } from '@nestjs/common';
import { MetaAppService } from '../meta-app/meta-app.service';
import { MetaClient } from './meta.client';

export interface PageToken { token: string; warning?: string }

@Injectable()
export class PageTokenService {
  constructor(private readonly meta: MetaClient, private readonly metaApps: MetaAppService) {}

  async longLived(pageId: string, given: string): Promise<PageToken> {
    const secret = await this.metaApps.secret();
    if (!secret) return { token: given, warning: 'Save your App Secret first, then connect again. Until then this token may stop working within hours.' };
    const app = await this.meta.ask('app?fields=id', given);
    if (!app.ok) return { token: given, warning: `Meta did not accept this token: ${app.error}` };
    const appToken = `${app.json.id}|${secret}`;

    const query = new URLSearchParams({
      grant_type: 'fb_exchange_token', client_id: String(app.json.id), client_secret: secret, fb_exchange_token: given,
    });
    const exchanged = await this.meta.ask(`oauth/access_token?${query}`, appToken);
    const longer: string = exchanged.json?.access_token ?? given;
    // From a user's token this gives the Page's own token; a Page token returns itself.
    const page = await this.meta.ask(`${pageId}?fields=access_token`, longer);
    const token: string = page.json?.access_token ?? longer;

    const details = await this.meta.ask(`debug_token?${new URLSearchParams({ input_token: token })}`, appToken);
    const { type, expires_at: expires } = details.json?.data ?? {};
    if (type && type !== 'PAGE') {
      return { token, warning: 'This is not a Page token, so replies will fail. Create a Page access token with the pages_ permissions and connect again.' };
    }
    if (expires === 0) return { token };
    if (!expires) return { token, warning: 'Meta did not say how long this token lasts.' };
    return { token, warning: `This token stops working on ${new Date(expires * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC. Connect again with a new token before then.` };
  }
}
