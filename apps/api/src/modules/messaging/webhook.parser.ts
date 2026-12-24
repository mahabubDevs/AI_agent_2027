import { createHmac, timingSafeEqual } from 'node:crypto';
import type { ChannelType, Via } from '../channels/channel.schema';

export interface Inbound {
  channelType: ChannelType;
  via: Via;
  accountId: string;
  senderId: string;
  senderName?: string;
  threadId: string;
  externalId: string;
  text: string | null; // null: an attachment or other content the AI cannot read
  sentAt: Date;
}

export function validSignature(rawBody: Buffer, header: string | undefined, appSecret: string): boolean {
  const expected = Buffer.from(`sha256=${createHmac('sha256', appSecret).update(rawBody).digest('hex')}`);
  const given = Buffer.from(header ?? '');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const when = (ms: number) => new Date(Math.min(Number.isFinite(ms) ? ms : Date.now(), Date.now()));

export function parseWebhook(payload: any): Inbound[] {
  const inbound: Inbound[] = [];
  for (const entry of payload?.entry ?? []) {
    if (payload.object === 'page') {
      const page = { channelType: 'facebook' as const, accountId: String(entry.id) };
      for (const event of entry.messaging ?? []) {
        const message = event.message;
        if (!message?.mid || message.is_echo || !event.sender?.id) continue;
        const sender = String(event.sender.id);
        inbound.push({
          ...page, via: 'messenger', senderId: sender, threadId: sender,
          externalId: message.mid, text: message.text ?? null, sentAt: when(Number(event.timestamp)),
        });
      }
      for (const change of entry.changes ?? []) {
        const v = change.value;
        // Only new comments by someone else; the Page's own replies would loop.
        if (change.field !== 'feed' || v?.item !== 'comment' || v.verb !== 'add') continue;
        if (!v.comment_id || !v.from?.id || String(v.from.id) === page.accountId) continue;
        inbound.push({
          ...page, via: 'comment', senderId: String(v.from.id), senderName: v.from.name, threadId: String(v.comment_id),
          externalId: String(v.comment_id), text: v.message ?? null, sentAt: when(Number(v.created_time) * 1000),
        });
      }
    } else if (payload.object === 'whatsapp_business_account') {
      for (const change of entry.changes ?? []) {
        const value = change.value;
        for (const message of value?.messages ?? []) {
          if (!message.id || !message.from) continue;
          const sender = String(message.from);
          inbound.push({
            channelType: 'whatsapp', via: 'whatsapp', accountId: String(value.metadata?.phone_number_id),
            senderId: sender, threadId: sender,
            senderName: value.contacts?.find((c: any) => c.wa_id === sender)?.profile?.name,
            externalId: message.id, text: message.text?.body ?? null, sentAt: when(Number(message.timestamp) * 1000),
          });
        }
      }
    }
  }
  return inbound;
}
