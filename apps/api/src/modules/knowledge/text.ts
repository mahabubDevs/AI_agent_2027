/** Words including their combining marks, so Bangla text splits correctly. */
export const words = (text: string): string[] => text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];

/** Forms of address and politeness, which do not change what is being asked. */
const FILLER = new Set(['vai', 'vaiya', 'bhai', 'bhaiya', 'apu', 'sir', 'madam', 'please', 'plz', 'pls', 'ভাই', 'ভাইয়া', 'আপু', 'স্যার', 'প্লিজ'].map((w) => w.normalize('NFC')));

/** Words that people spell in several ways. */
const SPELLINGS = new Map(Object.entries({
  coupon: 'cupon kupon copon coupn', koto: 'kto kot koto', dam: 'daam', taka: 'tk tka', kivabe: 'kibhabe kivave kemne kmne',
  ache: 'ase ace achhe', kobe: 'kobey', kothay: 'kothai', hobe: 'hbe', korbo: 'krbo', apnader: 'apneder', delivery: 'delivary', কত: 'কতো',
}).flatMap(([usual, others]) => others.split(' ').map((w): [string, string] => [w.normalize('NFC'), usual.normalize('NFC')])));

const spelled = (text: string) => words(text).map((w) => SPELLINGS.get(w) ?? w);

/** Two questions with the same key are the same question. */
export const questionKey = (text: string): string => spelled(text).filter((w) => !FILLER.has(w)).join(' ');

export interface FaqRule { question: string; answer: string; keywords: string[] }

/** A rule fires only on the same question, or when every word of one keyword phrase is present. */
export function matchFaq<T extends FaqRule>(text: string, faqs: T[]): T | undefined {
  const asked = questionKey(text);
  const present = new Set(spelled(text));
  return (
    faqs.find((f) => asked && questionKey(f.question) === asked) ??
    faqs.find((f) => f.keywords.some((k) => words(k).length > 0 && spelled(k).every((w) => present.has(w))))
  );
}

/** Most relevant first, cut to a size budget. */
export function select(query: string, entries: string[], budget: number): string[] {
  const wanted = new Set(words(query));
  const ranked = entries
    .map((entry) => ({ entry, score: new Set(words(entry).filter((w) => wanted.has(w))).size }))
    .sort((a, b) => b.score - a.score);
  const picked: string[] = [];
  for (const { entry } of ranked) {
    if (entry.length <= budget) {
      picked.push(entry);
      budget -= entry.length;
    }
  }
  return picked;
}

export const chunk = (text: string, size = 1200): string[] =>
  Array.from({ length: Math.ceil(text.length / size) }, (_, i) => text.slice(i * size, (i + 1) * size));
