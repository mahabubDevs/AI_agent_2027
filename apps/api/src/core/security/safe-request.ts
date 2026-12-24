import { lookup } from 'node:dns';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { BlockList, isIP, LookupFunction } from 'node:net';

const internal = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) {
  internal.addSubnet(net, bits, 'ipv4');
}
for (const [net, bits] of [['::', 128], ['::1', 128], ['64:ff9b::', 96], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]] as const) {
  internal.addSubnet(net, bits, 'ipv6');
}

export const isInternalAddress = (address: string) => internal.check(address, isIP(address) === 6 ? 'ipv6' : 'ipv4');

export class BlockedUrlError extends Error {}

/** Checks the address actually being connected to, so DNS rebinding cannot slip past. */
const publicOnly: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { all: true }, (error, addresses) => {
    if (error) return callback(error, '');
    if (!addresses.length || addresses.some((a) => isInternalAddress(a.address))) {
      return callback(new BlockedUrlError('Address is not public'), '');
    }
    if (options.all) return (callback as (e: null, a: typeof addresses) => void)(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

export interface HttpResult { status: number; body: string }

/** JSON over HTTP with a hard deadline, a size cap and no redirects. */
export function postJson(
  url: string,
  options: { headers: Record<string, string>; body?: unknown; timeoutMs: number; allowPrivate: boolean },
): Promise<HttpResult> {
  const target = new URL(url);
  const host = target.hostname.replace(/^\[|\]$/g, '');
  if (!options.allowPrivate && (target.protocol !== 'https:' || (isIP(host) && isInternalAddress(host)))) {
    return Promise.reject(new BlockedUrlError('URL must be public HTTPS'));
  }
  const payload = options.body === undefined ? undefined : JSON.stringify(options.body);
  const send = target.protocol === 'https:' ? httpsRequest : httpRequest;
  return new Promise((resolve, reject) => {
    const req = send(target, {
      method: payload === undefined ? 'GET' : 'POST',
      headers: { ...options.headers, ...(payload && { 'content-type': 'application/json' }) },
      lookup: options.allowPrivate ? undefined : publicOnly,
      signal: AbortSignal.timeout(options.timeoutMs),
    }, (res) => {
      const chunks: Buffer[] = [];
      let size = 0;
      res.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > 2_000_000) req.destroy(new Error('Response too large'));
        else chunks.push(chunk);
      });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end(payload);
  });
}
