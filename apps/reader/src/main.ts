/** A small service that turns a website into text. It holds no secrets and cannot reach the database. */
import { chmodSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { crawl, ReadError } from './crawl.ts';

const listen = process.env.READER_LISTEN ?? '4200';
const MAX_PAGES = 30;
let queue: Promise<unknown> = Promise.resolve(); // one website at a time

const server = createServer((req, res) => {
  const reply = (status: number, body: unknown) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  if (req.method !== 'POST' || req.url !== '/read') return void reply(404, {});
  let raw = '';
  req.on('data', (chunk) => { if ((raw += chunk).length > 5000) req.destroy(); });
  req.on('end', () => {
    queue = queue.then(async () => {
      if (res.destroyed) return;
      try {
        reply(200, { pages: await crawl(String(JSON.parse(raw).url), MAX_PAGES) });
      } catch (error) {
        if (!(error instanceof ReadError)) console.error('Reading failed:', (error as Error).message.split('\n')[0]);
        reply(422, { error: error instanceof ReadError ? error.message : 'The website could not be read.' });
      }
    });
  });
});

if (/^\d+$/.test(listen)) {
  server.listen(Number(listen), '127.0.0.1', () => console.log(`Reader listening on ${listen}`));
} else {
  rmSync(listen, { force: true });
  server.listen(listen, () => { chmodSync(listen, 0o666); console.log(`Reader listening on ${listen}`); });
}
