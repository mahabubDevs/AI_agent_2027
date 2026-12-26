/** One inbound message: FAQ rule, learned answer, AI with the business knowledge, AI with the website -> send, or hand to a person. */
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DAY, dayKey, HOUR } from '../../common/time';
import { ProviderError } from '../ai/ai.adapter';
import { AiService, DailyLimitReached, NotAllowedByPlan } from '../ai/ai.service';
import { ChatMessage } from '../ai/providers/provider.types';
import { AlertsService } from '../alerts/alerts.service';
import { BillingService, isSubscribed } from '../billing/billing.service';
import { BusinessesService } from '../businesses/businesses.service';
import { Tenant } from '../businesses/tenant.schema';
import { Channel } from '../channels/channel.schema';
import { ChannelsService } from '../channels/channels.service';
import { SendError } from '../channels/meta.client';
import { Contact, Conversation, Intent, Message, Source } from '../conversations/conversation.schemas';
import { sendTarget } from '../conversations/conversations.service';
import { windowOpen } from '../conversations/windows';
import { KnowledgeService } from '../knowledge/knowledge.service';
import { LearnedService } from '../knowledge/learned.service';
import { languageOf } from '../knowledge/language';
import { words } from '../knowledge/text';
import { WebSourcesService } from '../web-sources/web-sources.service';
import { handoverText } from './handover-text';
import { guessIntent } from './intent';
import { ReplyEngine } from './reply-engine';

export const MAX_ATTEMPTS = 3;
const WINDOW_CLOSED = 'The reply window has closed';
const SWITCHED_OFF = 'Auto reply is off';
const HUMAN_WORDS = ['human', 'agent', 'মানুষ', 'manush'];
const asksForHuman = (text: string) => words(text).length <= 6 && words(text).some((w) => HUMAN_WORDS.includes(w));

type Doc<T> = T & { _id: any };
interface Context {
  message: Doc<Message>;
  conversation: Doc<Conversation>;
  channel: Doc<Channel>;
  contact: Doc<Contact>;
  tenant: Doc<Tenant>;
  /** The customer was already told that a person will reply. */
  told?: boolean;
}

const switchedOn = (via: Message['via'], channel: Channel, tenant: Tenant) =>
  tenant.autoReply !== false && (via === 'comment' ? channel.commentMode !== 'off' : channel.automation);

@Injectable()
export class PipelineService {
  constructor(
    @InjectModel(Message.name) private readonly messages: Model<Message>,
    @InjectModel(Conversation.name) private readonly conversations: Model<Conversation>,
    @InjectModel(Contact.name) private readonly contacts: Model<Contact>,
    private readonly businesses: BusinessesService,
    private readonly channels: ChannelsService,
    private readonly billing: BillingService,
    private readonly knowledge: KnowledgeService,
    private readonly learned: LearnedService,
    private readonly web: WebSourcesService,
    private readonly ai: AiService,
    private readonly alerts: AlertsService,
    private readonly engine: ReplyEngine,
  ) {}

  /** Null when nothing should be sent: suspended, unsubscribed or disconnected. */
  private async context(messageId: unknown): Promise<Context | null> {
    const message = await this.messages.findById(messageId as string).lean();
    if (!message) return null;
    const conversation = (await this.conversations.findById(message.conversationId).lean())!;
    const channel = await this.channels.findById(conversation.channelId);
    const tenant = await this.businesses.current();
    if (!channel?.active || tenant.status !== 'active' || !isSubscribed(tenant)) return null;
    const contact = (await this.contacts.findById(conversation.contactId).lean())!;
    return { message, conversation, channel, contact, tenant };
  }

  async process(messageId: unknown, attempt: number): Promise<void> {
    const ctx = await this.context(messageId);
    if (!ctx) return;
    if (!switchedOn(ctx.message.via, ctx.channel, ctx.tenant)) return this.leaveForPerson(ctx);
    await this.resume(ctx);
    // A retry sends the stored answer and does not call the AI again.
    if (await this.messages.exists({ replyTo: ctx.message._id })) return this.deliver(ctx);
    if (ctx.conversation.mode === 'human') return;
    const { body, via } = ctx.message;
    if (!windowOpen(via, ctx.conversation.lastInboundAt)) return this.markHuman(ctx, WINDOW_CLOSED);
    if (body === '[attachment]') return this.handOver(ctx, 'The customer sent an attachment');
    if (asksForHuman(body)) return this.handOver(ctx, 'The customer asked for a person');

    const rule = await this.knowledge.findRule(body);
    const useRule = () => this.answer(ctx, 'faq', rule!.answer, guessIntent(body));
    if (rule?.fits) return useRule();
    // A question may lean on earlier messages. Then a learned answer is only used if the AI said it stands alone.
    const standalone = !(await this.messages.exists({
      conversationId: ctx.conversation._id, _id: { $ne: ctx.message._id }, createdAt: { $gte: new Date(Date.now() - DAY) },
    }));
    const hit = await this.learned.find(body, !standalone);
    if (hit) return this.answer(ctx, 'cache', hit.answer, hit.intent as Intent);
    try {
      // An answer in the wrong language is still better than none when the AI is not set up.
      if (rule && !(await this.ai.load())) return await useRule();
      await this.answerWithAi(ctx, standalone);
    } catch (error) {
      if (rule && (error instanceof DailyLimitReached || error instanceof NotAllowedByPlan
        || (error instanceof ProviderError && (!error.retryable || attempt >= MAX_ATTEMPTS)))) return useRule();
      if (error instanceof DailyLimitReached) return this.handOver(ctx, 'The daily AI limit is used up', 'ai_daily_limit');
      if (error instanceof NotAllowedByPlan) return this.handOver(ctx, 'The plan does not allow this AI provider or model', 'ai_plan');
      if (!(error instanceof ProviderError) || (error.retryable && attempt < MAX_ATTEMPTS)) throw error;
      await this.handOver(ctx, error.message, `ai_${error.code}`);
    }
  }

  private async answerWithAi(ctx: Context, standalone: boolean) {
    const settings = await this.ai.load();
    if (!settings) return this.handOver(ctx, 'The AI provider is not set up', 'ai_not_configured');
    const rows = await this.messages.find({
      conversationId: ctx.conversation._id, status: { $in: ['received', 'sent'] }, source: { $ne: 'system' },
      createdAt: { $lte: ctx.message.createdAt },
    }).sort({ createdAt: -1 }).limit(10).lean();
    const history: ChatMessage[] = rows.reverse().map((m) => ({ role: m.direction === 'in' ? 'user' : 'assistant', content: m.body }));
    while (history[0]?.role === 'assistant') history.shift();

    const showTyping = () => this.channels.typing(ctx.channel, sendTarget(ctx.conversation, ctx.channel, ctx.contact), ctx.message.externalId);
    let typing = showTyping();
    const hasWeb = !!(await this.web.version());
    const result = await this.engine.answer({
      businessName: ctx.tenant.name,
      industry: ctx.tenant.industry,
      knowledge: await this.knowledge.context(ctx.message.body),
      history,
      today: dayKey(new Date(), ctx.tenant.timezone),
      searchWeb: hasWeb ? (query) => {
        typing = typing.then(showTyping); // the second look takes longer
        return this.web.search(query);
      } : null,
      language: languageOf(ctx.message.body),
      complete: (system, messages) => this.ai.run(settings, system, messages),
    });
    await typing; // so that it cannot reach the customer after the reply
    if (result.kind === 'handover') {
      await this.messages.updateOne({ _id: ctx.message._id }, { $set: { intent: result.intent } });
      return this.handOver(ctx, `The AI could not answer from the business knowledge${hasWeb ? ', website or Page' : ''}`);
    }
    if (result.reusable ?? standalone) {
      await this.learned.remember(ctx.message.body, { answer: result.text, intent: result.intent, standsAlone: !!result.reusable }, result.fromWeb);
    }
    await this.answer(ctx, 'ai', result.text, result.intent);
  }

  private async answer(ctx: Context, source: Source, text: string, intent: Intent) {
    await this.messages.updateOne({ _id: ctx.message._id }, { $set: { intent } });
    if (!(await this.billing.consumeReply())) {
      return this.handOver(ctx, "The plan's monthly reply limit is used up", 'plan_limit');
    }
    await this.storeReply(ctx, source, text);
    await this.deliver(ctx);
  }

  private async storeReply(ctx: Context, source: Source, body: string) {
    try {
      await this.messages.create({
        conversationId: ctx.conversation._id, contactId: ctx.contact._id, via: ctx.message.via,
        day: dayKey(new Date(), ctx.tenant.timezone), direction: 'out', source, body,
        replyTo: ctx.message._id, status: 'pending',
      });
    } catch (error: any) {
      if (error.code !== 11000) throw error;
    }
  }

  /** After a technical stop the AI tries again, unless a person has just been talking to this customer. */
  private async resume(ctx: Context) {
    const { _id, mode, autoResume, handoverReason } = ctx.conversation;
    if (mode !== 'human' || !autoResume) return;
    const recently = new Date(Date.now() - HOUR);
    if (await this.messages.exists({ conversationId: _id, source: 'human', createdAt: { $gte: recently } })) return;
    await this.conversations.updateOne({ _id }, { $set: { mode: 'ai', handoverReason: null, autoResume: false } });
    ctx.conversation.mode = 'ai';
    ctx.told = handoverReason !== SWITCHED_OFF;
  }

  private async markHuman(ctx: Context, reason: string, alert?: string) {
    const autoResume = reason === SWITCHED_OFF || !!alert?.startsWith('ai_');
    await this.conversations.updateOne({ _id: ctx.conversation._id }, { $set: { mode: 'human', handoverReason: reason, autoResume } });
    await this.messages.updateOne({ _id: ctx.message._id }, { $set: { handover: true } });
    if (alert) await this.alerts.raise(alert, reason);
  }

  /** Switched off: nothing is sent, and the message waits in the inbox. */
  private async leaveForPerson(ctx: Context) {
    await this.messages.updateMany({ replyTo: ctx.message._id, status: 'pending' }, { $set: { status: 'failed', error: SWITCHED_OFF } });
    if (ctx.conversation.mode !== 'human') await this.markHuman(ctx, SWITCHED_OFF);
  }

  /** The customer is told a person will follow up, and the business sees why. */
  private async handOver(ctx: Context, reason: string, alert?: string) {
    await this.markHuman(ctx, reason, alert);
    // Nothing is posted under a public comment for a handover.
    if (ctx.message.via === 'comment' || !windowOpen(ctx.message.via, ctx.conversation.lastInboundAt)) return;
    if (ctx.told && alert) return; // the same technical stop again: do not repeat the message
    await this.storeReply(ctx, 'system', handoverText(ctx.tenant.handoverMessage, languageOf(ctx.message.body)));
    await this.deliver(ctx);
  }

  /** Sends the stored reply to this message, if one is still waiting. */
  private async deliver(ctx: Context): Promise<void> {
    const reply = await this.messages.findOne({ replyTo: ctx.message._id, status: 'pending' }).lean();
    if (!reply) return;
    const finish = (status: 'sent' | 'failed', error: string | null) => this.messages.updateOne(
      { _id: reply._id }, { $set: { status, error, responseMs: Date.now() - ctx.message.createdAt.getTime() } });
    // A person may have taken over while the answer was being prepared.
    const conversation = (await this.conversations.findById(ctx.conversation._id).lean())!;
    if (conversation.mode === 'human' && reply.source !== 'system') return void (await finish('failed', 'Taken over by a person'));
    // It may also have been switched off meanwhile.
    const [channel, tenant] = [await this.channels.findById(ctx.channel._id), await this.businesses.current()];
    if (!channel?.active || !switchedOn(ctx.message.via, channel, tenant)) return this.leaveForPerson({ ...ctx, conversation });
    if (!windowOpen(ctx.message.via, conversation.lastInboundAt)) {
      await finish('failed', WINDOW_CLOSED);
      return this.markHuman(ctx, WINDOW_CLOSED);
    }
    try {
      await this.channels.send(ctx.channel, sendTarget(conversation, ctx.channel, ctx.contact), reply.body);
    } catch (error) {
      if (error instanceof SendError && error.retryable) throw error;
      const reason = error instanceof SendError ? error.message : 'Sending failed';
      await finish('failed', reason);
      return this.markHuman(ctx, reason, 'send_failed');
    }
    await finish('sent', null);
  }

  /** Every attempt failed: record why and hand the conversation to a person. */
  async giveUp(messageId: unknown, reason: string) {
    const ctx = await this.context(messageId);
    if (!ctx) return;
    await this.messages.updateMany({ replyTo: ctx.message._id, status: 'pending' }, { $set: { status: 'failed', error: reason } });
    await this.markHuman(ctx, 'The reply failed repeatedly', 'reply_failed');
  }
}
