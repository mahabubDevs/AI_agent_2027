import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DAY, dayKey } from '../../common/time';
import { runInTenant } from '../../core/database/tenant-context';
import { BusinessesService } from '../businesses/businesses.service';
import { ChannelsService } from '../channels/channels.service';
import { Contact, Conversation, Message } from '../conversations/conversation.schemas';
import { Inbound } from './webhook.parser';

@Injectable()
export class IngestService {
  constructor(
    @InjectModel(Contact.name) private readonly contacts: Model<Contact>,
    @InjectModel(Conversation.name) private readonly conversations: Model<Conversation>,
    @InjectModel(Message.name) private readonly messages: Model<Message>,
    private readonly channels: ChannelsService,
    private readonly businesses: BusinessesService,
  ) {}

  /**
   * `tenantId` is the business whose secret signed the call; it can only feed its own channels.
   * Null means the platform's app signed it, which only feeds Pages connected through that app.
   */
  async ingest(inbound: Inbound, tenantId: string | null): Promise<void> {
    const channel = await this.channels.route(inbound.channelType, inbound.accountId);
    if (!channel || (tenantId === null ? !channel.viaPlatform : String(channel.tenantId) !== tenantId)) return;
    await runInTenant(channel.tenantId, async () => {
      if (await this.messages.exists({ via: inbound.via, externalId: inbound.externalId })) return; // repeated delivery
      const before = await this.contacts.findOneAndUpdate(
        { channelType: inbound.channelType, externalUserId: inbound.senderId },
        {
          $max: { lastSeenAt: inbound.sentAt },
          $setOnInsert: { firstSeenAt: inbound.sentAt },
          ...(inbound.senderName && { $set: { name: inbound.senderName } }),
        },
        { upsert: true, returnDocument: 'before' },
      ).lean();
      const contact = before ?? (await this.contacts.findOne({ channelType: inbound.channelType, externalUserId: inbound.senderId }).lean())!;
      const conversation = await this.conversations.findOneAndUpdate(
        { channelId: channel._id, via: inbound.via, threadId: inbound.threadId },
        { $max: { lastInboundAt: inbound.sentAt }, $setOnInsert: { contactId: contact._id } },
        { upsert: true, returnDocument: 'after' },
      ).lean();
      const { timezone } = await this.businesses.current();
      try {
        await this.messages.create({
          conversationId: conversation!._id, contactId: contact._id, via: inbound.via,
          day: dayKey(new Date(), timezone), direction: 'in', source: 'customer',
          body: inbound.text?.slice(0, 4000) ?? '[attachment]', externalId: inbound.externalId, status: 'received',
          newContact: !before,
          returning: !!before && inbound.sentAt.getTime() - before.lastSeenAt.getTime() >= DAY,
          jobState: 'queued', runAt: new Date(),
        });
      } catch (error: any) {
        if (error.code !== 11000) throw error;
      }
    });
  }
}
