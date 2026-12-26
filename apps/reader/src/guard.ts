/** Which addresses may be opened. On the server systemd also blocks internal networks for the whole process. */
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';

const internal = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) internal.addSubnet(net, bits, 'ipv4');
for (const [net, bits] of [['::', 128], ['::1', 128], ['64:ff9b::', 96], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]] as const) internal.addSubnet(net, bits, 'ipv6');

const known = new Map<string, Promise<boolean>>();

async function resolvesPublicly(host: string): Promise<boolean> {
  if (isIP(host) || !host.includes('.')) return false;
  const found = await lookup(host, { all: true }).catch(() => []);
  return found.length > 0 && !found.some((a) => internal.check(a.address, a.family === 6 ? 'ipv6' : 'ipv4'));
}

export function isPublic(address: string): Promise<boolean> {
  const url = URL.parse(address);
  if (!url || !/^https?:$/.test(url.protocol) || (url.port && !['80', '443'].includes(url.port))) return Promise.resolve(false);
  if (known.size > 2000) known.clear();
  if (!known.has(url.hostname)) known.set(url.hostname, resolvesPublicly(url.hostname));
  const answer = known.get(url.hostname)!;
  void answer.then((ok) => { if (!ok) known.delete(url.hostname); }); // a failed lookup may work later
  return answer;
}
