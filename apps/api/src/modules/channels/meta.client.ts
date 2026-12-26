import { Injectable } from '@nestjs/common';
import { env } from '../../core/config/env';
import { postJson } from '../../core/security/safe-request';

export class SendError extends Error {
  constructor(message: string, readonly retryable: boolean) { super(message); }
}

export type SendTarget =
  | { via: 'messenger'; accountId: string; to: string }
  | { via: 'whatsapp'; accountId: string; to: string }
  | { via: 'comment'; accountId: string; commentId: string; mode: 'public' | 'private' };

@Injectable()
export class MetaClient {
  private call(path: string, token: string, body?: unknown, timeoutMs = 10_000) {
    return postJson(`${env.metaGraphUrl}/${path}`, {
      headers: { authorization: `Bearer ${token}`, 'accept-language': 'en-US' }, body, timeoutMs,
      allowPrivate: true, // the URL comes from server config, never from a tenant
    });
  }

  /** Proves the token controls this Page or number, so a business cannot claim someone else's. */
  async verify(externalId: string, token: string): Promise<boolean> {
    try {
      const response = await this.call(`${externalId}?fields=id`, token);
      return response.status === 200 && String(JSON.parse(response.body).id) === externalId;
    } catch {
      return false;
    }
  }

  /** A call whose answer or refusal is shown to the business. Meta's text is kept, never the token. */
  async ask(path: string, token: string, body?: unknown): Promise<{ ok: boolean; json: any; error: string; code?: number }> {
    try {
      const response = await this.call(path, token, body);
      const json = JSON.parse(response.body);
      if (response.status === 200 && !json.error) return { ok: true, json, error: '' };
      const reason = String(json.error?.message ?? `HTTP ${response.status}`).replaceAll(token, '[hidden]').replaceAll(token.split('|').at(-1)!, '[hidden]').slice(0, 300);
      return { ok: false, json: null, error: reason, code: json.error?.code };
    } catch {
      return { ok: false, json: null, error: 'Meta could not be reached' };
    }
  }

  /** Asks Meta to deliver this Page's messages and comments (the "feed" field) to the app. */
  async subscribePage(pageId: string, token: string): Promise<boolean> {
    try {
      return (await this.call(`${pageId}/subscribed_apps?subscribed_fields=messages,feed`, token, {})).status === 200;
    } catch {
      return false;
    }
  }

  /** Meta clears this by itself after about 20 seconds, or when the reply arrives. Comments have no such sign. */
  async typing(target: SendTarget, token: string, messageId: string | undefined): Promise<void> {
    if (target.via === 'comment' || (target.via === 'whatsapp' && !messageId)) return;
    const body = target.via === 'whatsapp'
      ? { messaging_product: 'whatsapp', status: 'read', message_id: messageId, typing_indicator: { type: 'text' } }
      : { recipient: { id: target.to }, sender_action: 'typing_on' };
    await this.call(`${target.accountId}/messages`, token, body, 3000);
  }

  async send(target: SendTarget, token: string, text: string): Promise<void> {
    const [path, body] =
      target.via === 'whatsapp'
        ? [`${target.accountId}/messages`, { messaging_product: 'whatsapp', to: target.to, type: 'text', text: { body: text.slice(0, 4096) } }]
        : target.via === 'messenger'
          ? [`${target.accountId}/messages`, { recipient: { id: target.to }, messaging_type: 'RESPONSE', message: { text: text.slice(0, 2000) } }]
          : target.mode === 'private'
            ? [`${target.accountId}/messages`, { recipient: { comment_id: target.commentId }, message: { text: text.slice(0, 2000) } }]
            : [`${target.commentId}/comments`, { message: text.slice(0, 8000) }];
    let status: number;
    try {
      ({ status } = await this.call(path, token, body));
    } catch {
      throw new SendError('Meta could not be reached', true);
    }
    if (status >= 200 && status < 300) return;
    throw new SendError(`Meta rejected the message (HTTP ${status})`, status === 429 || status >= 500);
  }
}
