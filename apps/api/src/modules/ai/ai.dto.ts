import { z } from 'zod';
import { text } from '../../common/validation/zod.pipe';
import { providers } from './providers';

export const settingsDto = z.object({
  provider: z.string().refine((p) => Object.hasOwn(providers, p), 'Unknown provider'),
  model: text(120),
  apiKey: z.string().trim().min(8).max(500).optional(),
  baseUrl: z.url().max(300).nullable().default(null),
  temperature: z.number().min(0).max(2).nullable().default(null),
  maxTokens: z.number().int().min(50).max(8000).default(1000),
  timeoutMs: z.number().int().min(3000).max(60000).default(15000),
  dailyLimit: z.number().int().min(0).max(1_000_000).default(500),
});
export const priceDto = z.object({
  provider: text(40), model: text(120),
  inputPerMillion: z.number().min(0), outputPerMillion: z.number().min(0),
});
