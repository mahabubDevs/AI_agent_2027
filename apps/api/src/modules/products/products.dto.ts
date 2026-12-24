import { z } from 'zod';
import { text } from '../../common/validation/zod.pipe';

export const productDto = z.object({
  name: text(200),
  description: z.string().trim().max(2000).default(''),
  price: z.number().min(0).max(1e11).nullable().default(null),
  currency: z.string().trim().length(3).default('BDT'),
  available: z.boolean().default(true),
});
