/** Reads a Page's earlier comments and the Page's own replies, as question and answer pairs to review. */
import { BadRequestException, Injectable } from '@nestjs/common';
import { words } from '../knowledge/text';
import { ChannelsService } from './channels.service';
import { MetaClient } from './meta.client';

const FIELDS = 'comments.limit(50){message,from,comments.limit(10){message,from}}';
const POSTS_PER_CALL = 25;
const MAX_CALLS = 8;
const MAX_PAIRS = 1000;

@Injectable()
export class PastCommentsService {
  constructor(private readonly channels: ChannelsService, private readonly meta: MetaClient) {}

  /** Newest first, one answer per question. Customers' names and ids are left out. */
  async read(id: string): Promise<{ question: string; answer: string }[]> {
    const { channel, token } = await this.channels.openPage(id);
    const pairs = new Map<string, { question: string; answer: string }>();
    let after = '';
    for (let call = 0; call < MAX_CALLS && pairs.size < MAX_PAIRS; call++) {
      const query = new URLSearchParams({ fields: FIELDS, limit: String(POSTS_PER_CALL), ...(after && { after }) });
      const page = await this.meta.ask(`${channel.externalId}/feed?${query}`, token);
      if (!page.ok) {
        if (pairs.size) break; // keep what was already read
        throw new BadRequestException(`Meta did not return the comments: ${page.error}`);
      }
      for (const post of page.json.data ?? []) {
        for (const comment of post.comments?.data ?? []) {
          if (comment.from?.id === channel.externalId) continue;
          const reply = (comment.comments?.data ?? []).find((r: any) => r.from?.id === channel.externalId && r.message?.trim());
          const question = String(comment.message ?? '').trim();
          const key = words(question).join(' ');
          if (!reply || !key || question.length > 500 || pairs.has(key) || pairs.size >= MAX_PAIRS) continue;
          pairs.set(key, { question, answer: reply.message.trim().slice(0, 2000) });
        }
      }
      after = page.json.paging?.next ? page.json.paging.cursors?.after : '';
      if (!after) break;
    }
    return [...pairs.values()];
  }
}
