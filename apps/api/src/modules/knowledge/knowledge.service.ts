import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AnnouncementsService } from '../announcements/announcements.service';
import { KnowledgeDocument } from '../documents/document.schema';
import { Faq } from '../faqs/faq.schema';
import { Product } from '../products/product.schema';
import { languageOf } from './language';
import { chunk, matchFaq, questionKey, select } from './text';

/** Every query here runs inside the tenant context, so only that business's knowledge is read. */
@Injectable()
export class KnowledgeService {
  constructor(
    @InjectModel(Product.name) private readonly products: Model<Product>,
    @InjectModel(Faq.name) private readonly faqs: Model<Faq>,
    @InjectModel(KnowledgeDocument.name) private readonly documents: Model<KnowledgeDocument>,
    private readonly announcements: AnnouncementsService,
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

  async context(question: string): Promise<string> {
    const products = await this.products.find().limit(2000).lean();
    const faqs = await this.faqs.find().limit(2000).lean();
    const documents = await this.documents.find().limit(200).lean();
    const news = await this.announcements.current();
    const lines = (kind: string) => select(question, news.filter((a) => a.kind === kind).map((a) =>
      `- ${a.title}: ${a.details}${a.endsOn ? ` (until ${a.endsOn})` : ''}`), 4000);
    const section = (title: string, lines: string[]) => (lines.length ? `## ${title}\n${lines.join('\n')}` : '');
    return [
      section('Latest company updates', lines('updates')),
      section('Offers running now', lines('offers')),
      section('Products', select(question, products.map((p) =>
        `- ${p.name}: ${p.price === null ? 'price not listed' : `${p.price} ${p.currency}`}, ${p.available ? 'available' : 'not available'}. ${p.description}`), 8000)),
      section('Frequently asked questions', select(question, faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`), 4000)),
      section('Documents', select(question, documents.flatMap((d) => chunk(d.content).map((c) => `[${d.title}] ${c}`)), 10000)),
    ].filter(Boolean).join('\n\n');
  }
}
