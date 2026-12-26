/** Answers learned from the AI: reused while the business information is unchanged, permanent once saved as an FAQ. */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash } from 'node:crypto';
import { Model } from 'mongoose';
import { AnnouncementsService } from '../announcements/announcements.service';
import { BusinessesService } from '../businesses/businesses.service';
import { FaqsService } from '../faqs/faqs.service';
import { WebSourcesService } from '../web-sources/web-sources.service';
import { CachedAnswer } from './answer-cache.schema';
import { questionKey } from './text';

/** A message without words, such as an emoji, is compared as it is. */
const keyOf = (question: string) => createHash('sha256').update(questionKey(question) || question.trim()).digest('hex');

@Injectable()
export class LearnedService {
  constructor(
    @InjectModel(CachedAnswer.name) private readonly answers: Model<CachedAnswer>,
    private readonly announcements: AnnouncementsService,
    private readonly businesses: BusinessesService,
    private readonly faqs: FaqsService,
    private readonly web: WebSourcesService,
  ) {}

  /** Changes with every edit, and also on the day an offer starts or ends. */
  private async stamp() {
    const { knowledgeVersion } = await this.businesses.current();
    return [knowledgeVersion, ...(await this.announcements.current()).map((a) => a._id)].join(':');
  }

  /** An answer written with the help of the website is also outdated when the website changes. */
  private async stamps() {
    const own = await this.stamp();
    return { own, web: `${own}|${await this.web.version()}` };
  }

  /** `midway`: the customer has already said something, so only questions that stand alone qualify. */
  async find(question: string, midway: boolean) {
    const { own, web } = await this.stamps();
    return this.answers.findOneAndUpdate(
      { key: keyOf(question), stamp: { $in: [own, web] }, blocked: { $ne: true }, ...(midway && { standsAlone: true }) },
      { $inc: { reused: 1 } }, { returnDocument: 'after' }).lean();
  }

  async remember(question: string, data: Pick<CachedAnswer, 'answer' | 'intent' | 'standsAlone'>, fromWeb: boolean) {
    const key = keyOf(question);
    if (await this.answers.exists({ key, blocked: true })) return;
    await this.answers.updateOne({ key }, { $set: { ...data, question, source: 'ai', stamp: (await this.stamps())[fromWeb ? 'web' : 'own'] } }, { upsert: true });
  }

  /** Offers a person's reply for approval. It may have been meant for one customer only, so it is not used by itself. */
  async suggest(question: string, answer: string) {
    if (!questionKey(question)) return;
    await this.answers.updateOne({ key: keyOf(question) },
      { $setOnInsert: { question: question.slice(0, 500), answer, intent: 'other', source: 'human' } }, { upsert: true });
  }

  /** Taught on purpose: a fixed answer from now on, and the AI uses it for similar questions. */
  async teach(question: string, answer: string) {
    await this.faqs.teach({ question: question.slice(0, 500), answer });
    await this.answers.deleteOne({ key: keyOf(question) });
  }

  async list() {
    const valid = Object.values(await this.stamps());
    const rows = await this.answers.find({ question: { $exists: true }, blocked: { $ne: true } }).sort({ reused: -1, updatedAt: -1 }).limit(200).lean();
    return rows.map((r) => ({ _id: r._id, question: r.question, answer: r.answer, reused: r.reused, updatedAt: r.updatedAt,
      status: r.source === 'human' ? 'suggested' : valid.includes(r.stamp!) ? 'used' : 'outdated',
    }));
  }

  /** From now on this is a fixed answer. The other learned answers stay valid. */
  async approve(id: string, faq: { question: string; answer: string }) {
    const answer = await this.answers.findById(id).lean();
    if (!answer) throw new NotFoundException();
    if (answer.source === 'human') await this.faqs.teach(faq);
    else await this.faqs.learn(faq);
    await this.answers.deleteOne({ _id: id });
  }

  async block(id: string) {
    const result = await this.answers.updateOne({ _id: id }, { $set: { blocked: true } });
    if (!result.matchedCount) throw new NotFoundException();
  }
}
