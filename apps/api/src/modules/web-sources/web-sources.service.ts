import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash } from 'node:crypto';
import { Model } from 'mongoose';
import { DAY, HOUR } from '../../common/time';
import { isSubscribed } from '../billing/billing.service';
import { BusinessesService } from '../businesses/businesses.service';
import { ChannelsService } from '../channels/channels.service';
import { chunk, relevant } from '../knowledge/text';
import { PagePostsService } from './page-posts.service';
import { ReaderClient, ReadPage } from './reader.client';
import { WebPage, WebSource, WebSourceKind } from './web-source.schema';

const MAX_WEBSITES = 3;
const READ_EVERY: Record<WebSourceKind, number> = { website: DAY, facebook: 3 * HOUR };
const RETRY_AFTER = HOUR;
const MIN_GAP = 10 * 60_000;
/** Characters of website text given to the AI for one question. */
const BUDGET = 12_000;

@Injectable()
export class WebSourcesService {
  constructor(
    @InjectModel(WebSource.name) private readonly sources: Model<WebSource>,
    @InjectModel(WebPage.name) private readonly pages: Model<WebPage>,
    private readonly businesses: BusinessesService,
    private readonly channels: ChannelsService,
    private readonly reader: ReaderClient,
    private readonly posts: PagePostsService,
  ) {}

  async list() {
    const sources = await this.sources.find({}, { tenantId: 0, contentHash: 0, lockedAt: 0 }).sort({ _id: 1 }).lean();
    const pages = await this.pages.find({}, { sourceId: 1, url: 1, title: 1 }).sort({ _id: 1 }).lean();
    return sources.map((s) => ({ ...s, pages: pages.filter((p) => String(p.sourceId) === String(s._id)).map(({ url, title }) => ({ url, title })) }));
  }

  async addWebsite(address: string) {
    if ((await this.sources.countDocuments({ kind: 'website' })) >= MAX_WEBSITES) {
      throw new BadRequestException(`At most ${MAX_WEBSITES} websites can be added`);
    }
    await this.add('website', address, new URL(address).hostname);
  }

  async addPage(channelId: string) {
    const { channel } = await this.channels.openPage(channelId);
    await this.add('facebook', channelId, channel.name);
  }

  private async add(kind: WebSourceKind, address: string, name: string) {
    try {
      await this.sources.create({ kind, address, name, nextReadAt: new Date() });
    } catch (error: any) {
      if (error.code === 11000) throw new ConflictException('This one is already added');
      throw error;
    }
  }

  async readAgain(id: string) {
    const source = await this.sources.findById(id).lean();
    if (!source) throw new NotFoundException();
    if (source.lockedAt) return;
    if (source.status === 'ready' && source.readAt && Date.now() - source.readAt.getTime() < MIN_GAP) {
      throw new BadRequestException('This was read a few minutes ago. Try again later.');
    }
    await this.sources.updateOne({ _id: id }, { $set: { status: 'waiting', nextReadAt: new Date() } });
  }

  async remove(id: string) {
    const result = await this.sources.deleteOne({ _id: id });
    if (!result.deletedCount) throw new NotFoundException();
    await this.pages.deleteMany({ sourceId: id });
  }

  /** Changes when the text that was read changes. Empty when there is none. */
  async version(): Promise<string> {
    const sources = await this.sources.find({ contentHash: { $ne: '' } }, { contentHash: 1 }).sort({ _id: 1 }).lean();
    return sources.map((s) => s.contentHash).join('.');
  }

  /** The parts that share words with the question. Empty when nothing does. */
  async search(query: string): Promise<string> {
    const pages = await this.pages.find().sort({ _id: 1 }).lean();
    return relevant(query, pages.flatMap((p) => chunk(p.content).map((part) => `[${p.title}] ${part}`)), BUDGET).join('\n\n');
  }

  /** Runs in the background, for one source at a time. After a failure the text from last time stays in use. */
  async refresh(source: Pick<WebSource, 'kind' | 'address'> & { _id: unknown }, stop: AbortSignal) {
    const done = (data: Partial<WebSource>, wait: number) =>
      this.sources.updateOne({ _id: source._id }, { $set: { ...data, lockedAt: null, nextReadAt: new Date(Date.now() + wait) } });
    const tenant = await this.businesses.current();
    if (tenant.status !== 'active' || !isSubscribed(tenant)) return void (await done({ status: 'waiting' }, DAY));
    let found: ReadPage[];
    try {
      found = source.kind === 'website' ? await this.reader.read(source.address, stop) : await this.posts.read(source.address);
    } catch (error) {
      if (stop.aborted) return void (await done({ status: 'waiting' }, 0)); // the server is restarting
      return void (await done({ status: 'failed', error: (error as Error).message }, RETRY_AFTER));
    }
    if (!(await this.sources.exists({ _id: source._id }))) return; // removed meanwhile
    const contentHash = createHash('sha256').update(JSON.stringify(found.map((p) => [p.title, p.text]))).digest('hex').slice(0, 16);
    const fresh = await this.pages.insertMany(found.map((p) => ({ sourceId: source._id, url: p.url, title: p.title || p.url, content: p.text })) as any[]);
    await this.pages.deleteMany({ sourceId: source._id, _id: { $nin: fresh.map((p) => p._id) } } as any);
    await done({ status: 'ready', error: null, contentHash, readAt: new Date() }, READ_EVERY[source.kind]);
  }
}
