import { DEFAULT_HANDOVER } from '../businesses/tenant.schema';
import type { Language } from '../knowledge/language';

const TEXT: Record<Language, string> = {
  english: DEFAULT_HANDOVER,
  bangla: 'আমাদের একজন প্রতিনিধি শীঘ্রই আপনাকে উত্তর দেবেন।',
  banglish: 'Amader ekjon protinidhi shighroi apnake reply diben.',
};

/** The standard message follows the customer's language. One the business wrote itself is sent as it is. */
export const handoverText = (message: string, language: Language | null): string =>
  (message === DEFAULT_HANDOVER && language ? TEXT[language] : message);
