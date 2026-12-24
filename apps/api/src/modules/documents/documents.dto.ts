import { z } from 'zod';
import { text } from '../../common/validation/zod.pipe';

export const documentDto = z.object({ title: text(200), content: text(200_000) });
