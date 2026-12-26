import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TenantCrud } from '../../common/crud/tenant-crud';
import { BusinessesService } from '../businesses/businesses.service';
import { questionKey } from '../knowledge/text';
import { Faq } from './faq.schema';

const MAX_FAQS = 2000;

@Injectable()
export class FaqsService extends TenantCrud<Faq> {
  constructor(@InjectModel(Faq.name) model: Model<Faq>, private readonly businesses: BusinessesService) {
    super(model, { question: 1 });
  }

  /** Adds only questions that are not there yet, so importing twice does no harm. */
  async createMany(items: Pick<Faq, 'question' | 'answer' | 'keywords'>[]) {
    const known = new Set((await this.model.find({}, { question: 1 }).lean()).map((f) => questionKey(f.question)));
    const count = await this.model.countDocuments();
    const fresh = items.filter((item) => {
      const key = questionKey(item.question);
      if (!key || known.has(key)) return false;
      known.add(key);
      return true;
    });
    if (count + fresh.length > MAX_FAQS) throw new BadRequestException(`At most ${MAX_FAQS} FAQs can be kept`);
    if (fresh.length) {
      await this.model.create(fresh);
      await this.changed();
    }
    return { added: fresh.length, skipped: items.length - fresh.length };
  }

  /** Keeps an answer the AI already gave. It adds nothing new, so other learned answers stay valid. */
  async learn(faq: Pick<Faq, 'question' | 'answer'>) {
    if ((await this.model.countDocuments()) >= MAX_FAQS) throw new BadRequestException(`At most ${MAX_FAQS} FAQs can be kept`);
    await this.model.create({ ...faq, keywords: [] });
  }

  /** New information from a person. It replaces the answer to the same question. */
  async teach(faq: Pick<Faq, 'question' | 'answer'>) {
    const key = questionKey(faq.question);
    const known = (await this.model.find({}, { question: 1 }).lean()).find((f) => questionKey(f.question) === key);
    if (known) await this.model.updateOne({ _id: known._id }, { $set: { answer: faq.answer } });
    else await this.learn(faq);
    await this.changed();
  }

  protected changed() {
    return this.businesses.knowledgeChanged();
  }
}
