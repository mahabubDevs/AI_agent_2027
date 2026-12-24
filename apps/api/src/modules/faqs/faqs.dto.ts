import { z } from 'zod';
import { text } from '../../common/validation/zod.pipe';

export const faqDto = z.object({ question: text(500), answer: text(2000), keywords: z.array(text(100)).max(30).default([]) });
export const bulkFaqDto = z.object({ items: z.array(faqDto).min(1).max(100) });
