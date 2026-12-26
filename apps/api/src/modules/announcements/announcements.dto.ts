import { z } from 'zod';
import { text } from '../../common/validation/zod.pipe';

const day = z.iso.date().nullable().default(null);

export const kindDto = z.enum(['offers', 'updates']);
export const announcementDto = z.object({ title: text(200), details: text(2000), startsOn: day, endsOn: day })
  .refine((a) => !a.startsOn || !a.endsOn || a.startsOn <= a.endsOn, 'The last day is before the first day');
