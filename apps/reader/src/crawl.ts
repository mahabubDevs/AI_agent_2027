/** Opens a site in a real browser, because many shops only show their text after running scripts. */
import { chromium, type BrowserContext, type Page } from 'playwright-core';
import { isPublic } from './guard.ts';
import { allowed, disallowed, mostUseful, pageAddress } from './links.ts';

const AGENT = 'AIReplyReader';
const PAGE_MS = 20_000;
const TOTAL_MS = 4 * 60_000;
const PAGE_TEXT = 20_000;
const MAX_QUESTIONS = 40;

export interface ReadPage { url: string; title: string; text: string }
export class ReadError extends Error {}

async function fetchText(address: string): Promise<string> {
  if (!(await isPublic(address))) return '';
  try {
    const response = await fetch(address, { headers: { 'user-agent': AGENT }, signal: AbortSignal.timeout(10_000), redirect: 'error' });
    return response.ok ? (await response.text()).slice(0, 1_000_000) : '';
  } catch {
    return '';
  }
}

/** Many FAQ pages show an answer only after its question is pressed. */
async function openQuestions(page: Page, text: string): Promise<string> {
  const address = page.url();
  const shown = new Set(text.split('\n'));
  const buttons = page.locator('button, [role=button]').filter({ hasText: /[?？]\s*$/ });
  const count = Math.min(await buttons.count(), MAX_QUESTIONS);
  let found = '';
  for (let i = 0; i < count; i++) {
    try {
      const question = (await buttons.nth(i).innerText({ timeout: 1000 })).trim();
      await buttons.nth(i).click({ timeout: 1000 });
      await page.waitForTimeout(400);
      if (page.url() !== address) break;
      const fresh = (await page.evaluate(() => document.body.innerText)).split('\n').filter((line) => line.trim() && !shown.has(line));
      fresh.forEach((line) => shown.add(line));
      if (fresh.length) found += `\nQuestion: ${question}\n${fresh.join('\n')}`;
    } catch { /* covered by something else, or gone */ }
  }
  return found;
}

async function readPage(context: BrowserContext, address: string) {
  const page = await context.newPage();
  try {
    const response = await page.goto(address, { waitUntil: 'domcontentloaded', timeout: PAGE_MS });
    if (!response || response.status() >= 400) throw new ReadError(`The site answered with HTTP ${response?.status() ?? 'nothing'}`);
    await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
    const { text, links } = await page.evaluate(() => {
      document.querySelectorAll('details').forEach((d) => { d.open = true; });
      return { text: document.body.innerText, links: [...document.querySelectorAll('a[href]')].map((a) => (a as HTMLAnchorElement).href) };
    });
    const opened = page.url();
    return { title: await page.title(), text: text + (await openQuestions(page, text)), links, address: opened };
  } finally {
    await page.close();
  }
}

export async function crawl(address: string, maxPages: number): Promise<ReadPage[]> {
  if (!(await isPublic(address))) throw new ReadError('This address cannot be opened. Use the public address of your website.');
  const deadline = Date.now() + TOTAL_MS;
  const browser = await chromium.launch({
    ...(process.platform === 'win32' && { channel: 'msedge' }),
    // The whole process is locked down by systemd on the server, where Chromium cannot set up its own sandbox.
    ...(process.platform === 'linux' && { args: ['--no-sandbox', '--disable-dev-shm-usage'] }),
  });
  try {
    const context = await browser.newContext({ locale: 'en-US', acceptDownloads: false, serviceWorkers: 'block' });
    await context.route('**/*', async (route) => {
      const type = route.request().resourceType();
      if (['image', 'media', 'font'].includes(type) || !(await isPublic(route.request().url()))) return route.abort();
      return route.continue();
    });
    const first = await readPage(context, address).catch((error: Error) => {
      if (!(error instanceof ReadError)) console.error(`${address}: ${error.message.split('\n')[0]}`);
      throw error instanceof ReadError ? error : new ReadError('The website could not be opened. Check the address.');
    });
    const start = new URL(first.address); // after redirects
    const rules = disallowed(await fetchText(`${start.origin}/robots.txt`), AGENT);
    const sitemap = [...(await fetchText(`${start.origin}/sitemap.xml`)).matchAll(/<loc>\s*([^<\s]+)/g)].map((m) => m[1]);
    const seen = new Set([pageAddress(first.address, start)]);
    const waiting = new Set<string>();
    const add = (links: string[]) => links.forEach((link) => {
      const next = pageAddress(link, start);
      if (next && !seen.has(next) && allowed(next, rules)) waiting.add(next);
    });
    // Menus and footers repeat on every page. A line is kept only where it is first seen.
    const lines = new Set<string>();
    const pages: ReadPage[] = [];
    const keep = (found: Awaited<ReturnType<typeof readPage>>) => {
      const fresh = found.text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l && !lines.has(l) && lines.add(l));
      const text = fresh.join('\n').slice(0, PAGE_TEXT);
      if (text.length > 40) pages.push({ url: found.address, title: found.title.slice(0, 200), text });
    };
    if (!allowed(first.address, rules)) throw new ReadError('The website\'s robots.txt does not allow reading it.');
    keep(first);
    add(first.links);
    add(sitemap);
    for (let opened = 1; opened < maxPages && waiting.size && Date.now() < deadline; opened++) {
      const next = mostUseful(waiting);
      waiting.delete(next);
      seen.add(next);
      const found = await readPage(context, next).catch(() => null);
      if (!found || !pageAddress(found.address, start)) continue; // broken, or it led to another site
      keep(found);
      add(found.links);
    }
    if (!pages.length) throw new ReadError('No text was found on this website.');
    return pages;
  } finally {
    await browser.close();
  }
}
