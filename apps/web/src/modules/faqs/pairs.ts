export interface Pair { question: string; answer: string; keywords: string[]; use: boolean; warning: string }

const PHONE = /(?:\+?88)?[0০]1[\d০-৯][\d০-৯\s-]{7,}/;
const PRIVATE_REPLY = /inbox|ইনবক্স|check your|message us|\bdm\b/i;
/** A question made only of these ("price koto?", "available?") depends on the post it was asked under. */
const VAGUE = new Set(('price prize pp p rate cost dam daam koto kto taka tk this eta ata eita etar atar er ar ta please plz pls vai bhai apu sir '
  + 'available stock ache ase ki size color details inbox দাম দামটা প্রাইস কত টাকা এটা এটার এইটা এইটার এর টা কি আছে স্টক সাইজ কালার ভাই আপু প্লিজ').normalize('NFC').split(' '));

/** Answers that were right for one customer or one post, but wrong as a fixed answer for everyone. */
function warningFor(question: string, answer: string): string {
  if (PHONE.test(question) || PHONE.test(answer)) return 'Contains a phone number';
  if (PRIVATE_REPLY.test(answer)) return 'Only points to the inbox';
  const words = question.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  if (words.every((w) => VAGUE.has(w))) return 'Does not say which product';
  return '';
}

export function toPair(question: string, answer: string, keywords: string[] = []): Pair {
  const warning = warningFor(question, answer);
  return { question: question.trim().slice(0, 500), answer: answer.trim().slice(0, 2000), keywords, use: !warning, warning };
}

/** CSV with quotes, separated by comma, semicolon or tab. */
function parseCsv(text: string): string[][] {
  const first = text.split('\n', 1)[0];
  const separator = ['\t', ';', ','].find((s) => first.includes(s)) ?? ',';
  const rows: string[][] = [[]];
  let cell = '', quoted = false;
  const endCell = () => { rows.at(-1)!.push(cell); cell = ''; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === separator) endCell();
    else if (c === '\n') { endCell(); rows.push([]); } else if (c !== '\r') cell += c;
  }
  endCell();
  return rows;
}

export function readFile(text: string): Pair[] {
  if (text.includes('\uFFFD')) throw new Error('The file is not UTF-8. In Excel choose "CSV UTF-8 (Comma delimited)" when saving.');
  const rows = parseCsv(text.replace(/^\uFEFF/, ''));
  if (/^(question|comment|প্রশ্ন)/i.test(rows[0]?.[0]?.trim() ?? '')) rows.shift();
  const pairs = rows.filter((r) => r[0]?.trim() && r[1]?.trim())
    .map((r) => toPair(r[0], r[1], (r[2] ?? '').split(/[,|]/).map((k) => k.trim().slice(0, 100)).filter(Boolean).slice(0, 30)));
  if (!pairs.length) throw new Error('No rows found. The first column must be the question and the second the answer.');
  return pairs.slice(0, 1000);
}
