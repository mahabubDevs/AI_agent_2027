import { z } from 'zod';
import { text } from '../../common/validation/zod.pipe';

export const profileDto = z.object({
  name: text(120),
  industry: z.string().trim().max(80),
  handoverMessage: text(500),
  retentionDays: z.number().int().min(0).max(3650).default(0),
});
export const autoReplyDto = z.object({ on: z.boolean() });
export const deleteDto = z.object({ password: z.string().max(200) });
