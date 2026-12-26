/** The public text of a connected Facebook Page: its details and recent posts. */
import { Injectable } from '@nestjs/common';
import { DAY } from '../../common/time';
import { ChannelsService } from '../channels/channels.service';
import { MetaClient } from '../channels/meta.client';
import { ReadError, ReadPage } from './reader.client';

/** Older posts are mostly about things that are over. */
const MAX_AGE = 60 * DAY;
const DETAILS = ['about', 'description', 'phone', 'emails', 'website', 'single_line_address', 'hours'];

@Injectable()
export class PagePostsService {
  constructor(private readonly channels: ChannelsService, private readonly meta: MetaClient) {}

  async read(channelId: string): Promise<ReadPage[]> {
    const { channel, token } = await this.channels.openPage(channelId).catch(() => {
      throw new ReadError('This Page is not connected any more');
    });
    const id = channel.externalId;
    const posts = await this.meta.ask(`${id}/posts?fields=message,created_time,permalink_url&limit=100`, token);
    if (!posts.ok) throw new ReadError(`Facebook did not return the posts: ${posts.error}`);
    const pages: ReadPage[] = (posts.json.data ?? [])
      .filter((p: any) => p.message?.trim() && Date.parse(p.created_time) > Date.now() - MAX_AGE)
      .map((p: any) => ({ url: p.permalink_url ?? '', title: `Facebook post of ${String(p.created_time).slice(0, 10)}`, text: p.message.trim() }));
    const details = await this.meta.ask(`${id}?fields=${DETAILS.join(',')}`, token); // optional
    const lines = DETAILS.filter((key) => details.json?.[key])
      .map((key) => `${key.replaceAll('_', ' ')}: ${typeof details.json[key] === 'string' ? details.json[key] : JSON.stringify(details.json[key])}`);
    if (lines.length) pages.unshift({ url: `https://www.facebook.com/${id}`, title: 'Facebook Page details', text: lines.join('\n') });
    if (!pages.length) throw new ReadError('No text was found in the posts of the last 60 days');
    return pages;
  }
}
