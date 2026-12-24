import type { Intent } from '../conversations/conversation.schemas';
import { words } from '../knowledge/text';

const RULES: [Intent, string[]][] = [
  ['order', ['order', 'buy', 'purchase', 'kinbo', 'nibo', 'অর্ডার', 'কিনব', 'কিনবো', 'নিব', 'নিবো']],
  ['price', ['price', 'cost', 'rate', 'dam', 'daam', 'koto', 'দাম', 'মূল্য', 'কত']],
  ['product', ['available', 'stock', 'product', 'ache', 'আছে', 'স্টক']],
];

/** Keyword estimate, used when no AI call is made. */
export const guessIntent = (text: string): Intent => {
  const present = new Set(words(text));
  return RULES.find(([, list]) => list.some((w) => present.has(w.normalize('NFC'))))?.[0] ?? 'other';
};
