/** Answers learned from the AI: reused while the business information is unchanged, permanent once saved as an FAQ. */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash } from 'node:crypto';
import { Model } from 'mongoose';
import { AnnouncementsService } from '../announcements/announcements.service';
import { BusinessesService } from '../businesses/businesses.service';
import { FaqsService } from '../faqs/faqs.service';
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
  ) {}

  /** Changes with every edit, and also on the day an offer starts or ends. */
  private async stamp() {
    const { knowledgeVersion } = await this.businesses.current();
    return [knowledgeVersion, ...(await this.announcements.current()).map((a) => a._id)].join(':');
  }

  /** `midway`: the customer has already said something, so only questions that stand alone qualify. */
  async find(question: string, midway: boolean) {
    return this.answers.findOneAndUpdate(
      { key: keyOf(question), stamp: await this.stamp(), blocked: { $ne: true }, ...(midway && { standsAlone: true }) },
      { $inc: { reused: 1 } }, { returnDocument: 'after' }).lean();
  }

  async remember(question: string, data: Pick<CachedAnswer, 'answer' | 'intent' | 'standsAlone'>) {
    const key = keyOf(question);
    if (await this.answers.exists({ key, blocked: true })) return;
    await this.answers.updateOne({ key }, { $set: { ...data, question, stamp: await this.stamp() } }, { upsert: true });
  }

  async list() {
    const stamp = await this.stamp();
    const rows = await this.answers.find({ question: { $exists: true }, blocked: { $ne: true } }).sort({ reused: -1, updatedAt: -1 }).limit(200).lean();
    return rows.map((r) => ({ _id: r._id, question: r.question, answer: r.answer, reused: r.reused, updatedAt: r.updatedAt, outdated: r.stamp !== stamp }));
  }

  /** From now on this is a fixed answer. The other learned answers stay valid. */
  async approve(id: string, faq: { question: string; answer: string }) {
    if (!(await this.answers.exists({ _id: id }))) throw new NotFoundException();
    await this.faqs.learn(faq);
    await this.answers.deleteOne({ _id: id });
  }

  async block(id: string) {
    const result = await this.answers.updateOne({ _id: id }, { $set: { blocked: true } });
    if (!result.matchedCount) throw new NotFoundException();
  }
}
