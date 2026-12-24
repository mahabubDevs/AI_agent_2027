import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { currentTenant } from '../../core/database/tenant-context';
import { CROSS_TENANT } from '../../core/database/tenant-guard.plugin';
import { open, seal } from '../../core/security/crypto';
import { BillingService } from '../billing/billing.service';
import { BusinessesService } from '../businesses/businesses.service';
import { Channel, ChannelType, CommentMode } from './channel.schema';
import { MetaClient, SendTarget } from './meta.client';
import { PageToken, PageTokenService } from './page-token.service';

@Injectable()
export class ChannelsService {
  constructor(
    @InjectModel(Channel.name) private readonly channels: Model<Channel>,
    private readonly meta: MetaClient,
    private readonly pageTokens: PageTokenService,
    private readonly billing: BillingService,
    private readonly businesses: BusinessesService,
  ) {}

  list() {
    return this.channels.find({ active: true }, { sealedToken: 0 }).sort({ createdAt: 1 }).lean();
  }

  findById(id: unknown) {
    return this.channels.findById(id as string).lean();
  }

  /** A connected Page with its token, for calls to Meta only. */
  async openPage(id: string) {
    const channel = await this.channels.findOne({ _id: id, active: true }).lean();
    if (!channel) throw new NotFoundException();
    if (channel.type !== 'facebook') throw new BadRequestException('Only Facebook Pages can be used here');
    return { channel, token: open(channel.sealedToken!, currentTenant()) };
  }

  /** Which business owns a Page or number. Used by the webhook, before any tenant is known. */
  route(type: ChannelType, externalId: string) {
    return this.channels.findOne({ type, externalId, active: true }, null, CROSS_TENANT).lean();
  }

  async connect(data: { type: ChannelType; externalId: string; name: string; accessToken: string; commentMode: CommentMode }) {
    const plan = await this.billing.planOf(await this.businesses.current());
    if (plan?.maxChannels && (await this.channels.countDocuments({ active: true })) >= plan.maxChannels) {
      throw new BadRequestException(`Your plan allows ${plan.maxChannels} channel(s)`);
    }
    const { accessToken, ...channel } = data;
    if (channel.type !== 'facebook') channel.commentMode = 'off';
    if (!(await this.meta.verify(data.externalId, accessToken))) {
      throw new BadRequestException('Meta did not accept this access token for that ID');
    }
    const { token, warning }: PageToken = data.type === 'facebook'
      ? await this.pageTokens.longLived(data.externalId, accessToken) : { token: accessToken };
    try {
      await this.channels.create({ ...channel, sealedToken: seal(token, currentTenant()) });
    } catch (error: any) {
      if (error.code === 11000) throw new ConflictException('That Page or number is already connected');
      throw error;
    }
    if (data.type === 'facebook' && !(await this.meta.subscribePage(data.externalId, token))) {
      return { warning: 'Connected, but Meta did not subscribe the Page. Check that the token has pages_manage_metadata, then disconnect and connect again.' };
    }
    return warning ? { warning: `Connected. ${warning}` } : {};
  }

  async update(id: string, data: { automation?: boolean; commentMode?: CommentMode }) {
    const result = await this.channels.updateOne({ _id: id, active: true }, { $set: data });
    if (!result.matchedCount) throw new NotFoundException();
  }

  /** History is kept; the token is destroyed. */
  async disconnect(id: string) {
    const result = await this.channels.updateOne({ _id: id, active: true }, { $set: { active: false, sealedToken: null } });
    if (!result.matchedCount) throw new NotFoundException();
  }

  send(channel: Pick<Channel, 'sealedToken'>, target: SendTarget, text: string) {
    return this.meta.send(target, open(channel.sealedToken!, currentTenant()), text);
  }
}
