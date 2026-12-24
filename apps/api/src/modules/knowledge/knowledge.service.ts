import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash } from 'node:crypto';
import { Model } from 'mongoose';
import { KnowledgeDocument } from '../documents/document.schema';
import { Faq } from '../faqs/faq.schema';
import { Product } from '../products/product.schema';
import { CachedAnswer } from './answer-cache.schema';
import { languageOf } from './language';
import { chunk, matchFaq, questionKey, select, words } from './text';

const cacheKey = (question: string) => createHash('sha256').update(words(question).join(' ')).digest('hex');

/** Every query here runs inside the tenant context, so only that business's knowledge is read. */
@Injectable()
export class KnowledgeService {
  constructor(
    @InjectModel(Product.name) private readonly products: Model<Product>,
    @InjectModel(Faq.name) private readonly faqs: Model<Faq>,
    @InjectModel(KnowledgeDocument.name) private readonly documents: Model<KnowledgeDocument>,
    @InjectModel(CachedAnswer.name) private readonly cache: Model<CachedAnswer>,
  ) {}

  /** `fits` is false when the fixed answer is in another language than the question. */
  async findRule(question: string): Promise<{ answer: string; fits: boolean } | null> {
    const faqs = await this.faqs.find().lean();
    const language = languageOf(question);
    const speaks = (answer: string) => [language, null].includes(languageOf(answer));
    const rule = matchFaq(question, faqs.filter((f) => speaks(f.answer))) ?? matchFaq(question, faqs);
    if (!rule) return null;
    // For the exact question the business chose this answer itself.
    return { answer: rule.answer, fits: speaks(rule.answer) || !language || questionKey(rule.question) === questionKey(question) };
  }

  cached(question: string, version: number) {
    return this.cache.findOne({ key: cacheKey(question), version }).lean();
  }

  async remember(question: string, version: number, answer: string, intent: string) {
    await this.cache.updateOne({ key: cacheKey(question) }, { $set: { version, answer, intent } }, { upsert: true });
  }

  async context(question: string): Promise<string> {
    const products = await this.products.find().limit(2000).lean();
    const faqs = await this.faqs.find().limit(2000).lean();
    const documents = await this.documents.find().limit(200).lean();
    const section = (title: string, lines: string[]) => (lines.length ? `## ${title}\n${lines.join('\n')}` : '');
    return [
      section('Products', select(question, products.map((p) =>
        `- ${p.name}: ${p.price === null ? 'price not listed' : `${p.price} ${p.currency}`}, ${p.available ? 'available' : 'not available'}. ${p.description}`), 8000)),
      section('Frequently asked questions', select(question, faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`), 4000)),
      section('Documents', select(question, documents.flatMap((d) => chunk(d.content).map((c) => `[${d.title}] ${c}`)), 10000)),
    ].filter(Boolean).join('\n\n');
  }
}
