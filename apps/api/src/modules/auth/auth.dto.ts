import { z } from 'zod';
import { email, password, text } from '../../common/validation/zod.pipe';

export const loginDto = z.object({ email, password: z.string().max(200) });
export const registerDto = z.object({ businessName: text(120), industry: z.string().trim().max(80).default(''), email, password });
export const passwordDto = z.object({ currentPassword: z.string().max(200), newPassword: password });
