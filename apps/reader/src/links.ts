/** Choosing which pages of a site to read. */
const USEFUL = /about|faq|help|support|contact|polic|terms|condition|rule|shipping|deliver|return|refund|warranty|payment|price|pricing|offer|campaign|how|service|plan/i;
const USELESS = /login|sign-?in|sign-?up|regist|cart|checkout|account|dashboard|wishlist|search|admin|\.(jpg|jpeg|png|gif|webp|svg|pdf|zip|mp4|xml|css|js|ico)$/i;

const site = (host: string) => host.replace(/^www\./, '');

/** The address without tracking and fragments, or null when it is not a page of this site worth reading. */
export function pageAddress(link: string, start: URL): string | null {
  const url = URL.parse(link, start);
  if (!url || !/^https?:$/.test(url.protocol) || site(url.hostname) !== site(start.hostname) || USELESS.test(url.pathname)) return null;
  // One spelling of the host, so that a page is not read twice.
  return `${start.origin}${url.pathname.replace(/\/+$/, '') || '/'}`;
}

const rank = (address: string) => {
  const path = new URL(address).pathname;
  return (path === '/' ? -10 : 0) + (USEFUL.test(path) ? -5 : 0) + path.split('/').length;
};
export const mostUseful = (addresses: Iterable<string>) => [...addresses].sort((a, b) => rank(a) - rank(b))[0];

/** The paths a site asks robots not to open. */
export function disallowed(robots: string, agent: string): string[] {
  const groups = new Map<string, string[]>();
  let names: string[] = [], reading = false;
  for (const line of robots.split('\n')) {
    const [, field, value] = line.replace(/#.*/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) ?? [];
    if (!field) continue;
    if (/^user-agent$/i.test(field)) {
      if (reading) names = [];
      reading = false;
      names.push(value.toLowerCase());
      if (!groups.has(value.toLowerCase())) groups.set(value.toLowerCase(), []);
    } else {
      reading = true;
      if (/^disallow$/i.test(field) && value) for (const name of names) groups.get(name)!.push(value);
    }
  }
  return groups.get(agent.toLowerCase()) ?? groups.get('*') ?? [];
}
export const allowed = (address: string, rules: string[]) => {
  const { pathname } = new URL(address);
  return !rules.some((rule) => pathname.startsWith(rule.replace(/\*.*$|\$$/g, '')) && rule !== '');
};
