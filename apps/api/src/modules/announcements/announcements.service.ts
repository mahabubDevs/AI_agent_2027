import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { dayKey } from '../../common/time';
import { BusinessesService } from '../businesses/businesses.service';
import { Announcement, AnnouncementKind } from './announcement.schema';

type Content = Pick<Announcement, 'title' | 'details' | 'startsOn' | 'endsOn'>;
const MAX_EACH = 100;

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectModel(Announcement.name) private readonly model: Model<Announcement>,
    private readonly businesses: BusinessesService,
  ) {}

  list(kind: AnnouncementKind) {
    return this.model.find({ kind }).sort({ _id: -1 }).lean();
  }

  /** What the AI may mention today. Offers start and end by themselves. */
  async current() {
    const today = dayKey(new Date(), (await this.businesses.current()).timezone);
    const all = await this.model.find().sort({ _id: -1 }).lean();
    return all.filter((a) => (!a.startsOn || a.startsOn <= today) && (!a.endsOn || a.endsOn >= today));
  }

  async create(kind: AnnouncementKind, data: Content) {
    if ((await this.model.countDocuments({ kind })) >= MAX_EACH) throw new BadRequestException(`At most ${MAX_EACH} can be kept. Delete old ones first.`);
    await this.model.create({ ...data, kind });
    await this.businesses.knowledgeChanged();
  }

  async update(kind: AnnouncementKind, id: string, data: Content) {
    const result = await this.model.updateOne({ _id: id, kind }, { $set: data });
    if (!result.matchedCount) throw new NotFoundException();
    await this.businesses.knowledgeChanged();
  }

  async remove(kind: AnnouncementKind, id: string) {
    const result = await this.model.deleteOne({ _id: id, kind });
    if (!result.deletedCount) throw new NotFoundException();
    await this.businesses.knowledgeChanged();
  }
}
