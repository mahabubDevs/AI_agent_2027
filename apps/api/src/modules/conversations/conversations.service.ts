import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { dayKey } from '../../common/time';
import { BusinessesService } from '../businesses/businesses.service';
import { Channel } from '../channels/channel.schema';
import { ChannelsService } from '../channels/channels.service';
import { LearnedService } from '../knowledge/learned.service';
import { SendError, SendTarget } from '../channels/meta.client';
import { Contact, Conversation, Message } from './conversation.schemas';
import { windowOpen } from './windows';

export function sendTarget(conversation: Conversation, channel: Channel, contact: Contact): SendTarget {
  const accountId = channel.externalId;
  return conversation.via === 'comment'
    ? { via: 'comment', accountId, commentId: conversation.threadId, mode: channel.commentMode === 'private' ? 'private' : 'public' }
    : { via: conversation.via, accountId, to: contact.externalUserId };
}

@Injectable()
export class ConversationsService {
  constructor(
    @InjectModel(Conversation.name) private readonly conversations: Model<Conversation>,
    @InjectModel(Contact.name) private readonly contacts: Model<Contact>,
    @InjectModel(Message.name) private readonly messages: Model<Message>,
    private readonly channels: ChannelsService,
    private readonly businesses: BusinessesService,
    private readonly learned: LearnedService,
  ) {}

  async list() {
    const rows = await this.conversations.find().sort({ mode: -1, updatedAt: -1 }).limit(200).lean();
    const contacts = new Map((await this.contacts.find({ _id: { $in: rows.map((r) => r.contactId) } }).lean())
      .map((c) => [String(c._id), c.name ?? c.externalUserId]));
    // 'human' sorts after 'ai', so descending mode puts the waiting ones first.
    return rows.map((r) => ({ ...r, contact: contacts.get(String(r.contactId)) }));
  }

  private async get(id: string) {
    const conversation = await this.conversations.findById(id).lean();
    if (!conversation) throw new NotFoundException();
    const channel = (await this.channels.findById(conversation.channelId))!;
    const contact = (await this.contacts.findById(conversation.contactId).lean())!;
    return { conversation, channel, contact };
  }

  private async canReply({ conversation, channel }: Awaited<ReturnType<ConversationsService['get']>>) {
    if (!channel.active || !windowOpen(conversation.via, conversation.lastInboundAt)) return false;
    // Meta allows one private message per comment.
    if (conversation.via === 'comment' && channel.commentMode === 'private') {
      return !(await this.messages.exists({ conversationId: conversation._id, direction: 'out', status: 'sent' }));
    }
    return true;
  }

  async show(id: string) {
    const found = await this.get(id);
    const messages = await this.messages.find({ conversationId: id }, { jobState: 0, lockedAt: 0, runAt: 0 })
      .sort({ createdAt: -1 }).limit(200).lean();
    return {
      _id: found.conversation._id, mode: found.conversation.mode, via: found.conversation.via,
      contact: found.contact.name ?? found.contact.externalUserId,
      handoverReason: found.conversation.handoverReason,
      canReply: await this.canReply(found),
      messages: messages.reverse(),
    };
  }

  async setMode(id: string, mode: 'ai' | 'human') {
    const result = await this.conversations.updateOne(
      { _id: id }, { $set: { mode, handoverReason: mode === 'human' ? 'Taken over by staff' : null, autoResume: false } });
    if (!result.matchedCount) throw new NotFoundException();
  }

  /** The customer's message that a person's reply answers. Null when a person has already replied to it. */
  private async openQuestion(conversationId: string) {
    const last = await this.messages.findOne({ conversationId, $or: [{ direction: 'in' }, { source: 'human' }] }).sort({ createdAt: -1 }).lean();
    return last?.direction === 'in' && last.body !== '[attachment]' ? last.body : null;
  }

  /** `teach`: keep this as the fixed answer to the customer's question. */
  async reply(id: string, text: string, teach: boolean) {
    const found = await this.get(id);
    const { conversation, channel, contact } = found;
    if (!(await this.canReply(found))) throw new BadRequestException('This conversation can no longer be replied to');
    try {
      await this.channels.send(channel, sendTarget(conversation, channel, contact), text);
    } catch (error) {
      if (error instanceof SendError) throw new BadRequestException(error.message);
      throw error;
    }
    const question = await this.openQuestion(id);
    const { timezone } = await this.businesses.current();
    await this.messages.create({
      conversationId: conversation._id, contactId: conversation.contactId, via: conversation.via,
      day: dayKey(new Date(), timezone), direction: 'out', source: 'human', body: text, status: 'sent',
    });
    await this.conversations.updateOne({ _id: id }, { $set: { mode: 'human' } });
    if (question) await (teach ? this.learned.teach(question, text) : this.learned.suggest(question, text));
  }

  /** Automatic reply history. */
  async history() {
    const replies = await this.messages.find({ direction: 'out', source: { $in: ['ai', 'faq', 'cache'] } })
      .sort({ createdAt: -1 }).limit(200).lean();
    const questions = new Map((await this.messages.find({ _id: { $in: replies.map((r) => r.replyTo) } }, { body: 1 }).lean())
      .map((q) => [String(q._id), q.body]));
    return replies.map((r) => ({
      _id: r._id, createdAt: r.createdAt, question: questions.get(String(r.replyTo)) ?? '',
      answer: r.body, source: r.source, status: r.status, error: r.error,
    }));
  }
}
