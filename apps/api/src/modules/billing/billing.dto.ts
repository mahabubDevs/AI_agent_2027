import { z } from 'zod';
import { objectId, text } from '../../common/validation/zod.pipe';

export const planDto = z.object({
  name: text(80),
  priceMonthly: z.number().min(0),
  currency: z.string().trim().length(3).default('BDT'),
  maxChannels: z.number().int().min(0).default(0),
  maxRepliesPerMonth: z.number().int().min(0).default(0),
  allowedProviders: z.array(text(40)).max(20).default([]),
  allowedModels: z.array(text(120)).max(50).default([]),
  active: z.boolean().default(true),
});
export const paymentDto = z.object({ planId: objectId, method: text(40), reference: text(120) });
