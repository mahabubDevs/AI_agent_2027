import { BadRequestException } from '@nestjs/common';
import { env } from '../../core/config/env';
import { postJson } from '../../core/security/safe-request';
import type { MetaClient } from './meta.client';

/** What the platform needs to hear about: direct messages, and comments ("feed"). */
export const WEBHOOK_FIELDS = ['messages', 'feed'];

export interface AppCredentials { secret: string; webhookPath: string; verifyToken: string }

/** Whether our webhook answers at this public address, the way Meta would call it. */
export async function webhookAnswers(callbackUrl: string, verifyToken: string): Promise<boolean> {
  try {
    const query = new URLSearchParams({ 'hub.mode': 'subscribe', 'hub.verify_token': verifyToken, 'hub.challenge': 'check' });
    const response = await postJson(`${callbackUrl}?${query}`, { headers: {}, timeoutMs: 10_000, allowPrivate: env.allowPrivateProviderUrls });
    return response.status === 200 && response.body === 'check';
  } catch {
    return false;
  }
}

/** Enters the Callback URL, verify token and fields in a Meta app. */
export async function registerWebhook(meta: MetaClient, appId: string, address: string, app: AppCredentials): Promise<void> {
  const callback = `${new URL(address).origin}${app.webhookPath}`;
  if (!(await webhookAnswers(callback, app.verifyToken))) {
    throw new BadRequestException('The public address does not reach this server. During development, start the tunnel and enter its new address.');
  }
  const query = new URLSearchParams({ object: 'page', callback_url: callback, verify_token: app.verifyToken, fields: WEBHOOK_FIELDS.join(',') });
  const saved = await meta.ask(`${appId}/subscriptions?${query}`, `${appId}|${app.secret}`, {});
  if (!saved.ok) throw new BadRequestException(`Meta did not accept the webhook: ${saved.error}`);
}
