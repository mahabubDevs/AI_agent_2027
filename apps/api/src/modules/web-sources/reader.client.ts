/** Asks the separate reader service (apps/reader) to open a website. The API itself never opens addresses that a business typed. */
import { Injectable } from '@nestjs/common';
import { request, RequestOptions } from 'node:http';
import { env } from '../../core/config/env';

export interface ReadPage { url: string; title: string; text: string }
/** Its message is shown to the business. */
export class ReadError extends Error {}

const TIMEOUT_MS = 12 * 60_000; // another website may be read first
const MAX_BYTES = 10_000_000;

@Injectable()
export class ReaderClient {
  async read(url: string, stop: AbortSignal): Promise<ReadPage[]> {
    const reader = env.readerUrl;
    if (!reader) throw new ReadError('Reading websites is not set up on this server');
    const { hostname, port } = reader.startsWith('unix:') ? { hostname: '', port: '' } : new URL(reader);
    const target: RequestOptions = hostname ? { hostname, port } : { socketPath: reader.slice(5) };
    let answer: { status: number; json: any };
    try {
      answer = await new Promise((resolve, reject) => {
        const req = request({
          ...target, path: '/read', method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.any([stop, AbortSignal.timeout(TIMEOUT_MS)]),
        }, (res) => {
          let raw = '';
          res.setEncoding('utf8');
          res.on('data', (part) => { if ((raw += part).length > MAX_BYTES) req.destroy(new Error('Too large')); });
          res.on('end', () => { try { resolve({ status: res.statusCode ?? 0, json: JSON.parse(raw) }); } catch (error) { reject(error); } });
          res.on('error', reject);
        });
        req.on('error', reject);
        req.end(JSON.stringify({ url }));
      });
    } catch {
      throw new ReadError('The website reader is not running');
    }
    if (answer.status !== 200) throw new ReadError(String(answer.json.error ?? 'The website could not be read').slice(0, 300));
    return answer.json.pages;
  }
}
