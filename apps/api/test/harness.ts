/** Starts the built API on its own database, with a fake Meta and a fake AI provider. */
import assert from 'node:assert/strict';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const mongoose = require('mongoose') as typeof import('mongoose');
require('../dist/core/config/env.js');

export const testDbUrl = Object.assign(new URL(process.env.MONGODB_URL!), { pathname: '/aiagent_test' }).toString();
export const aiCalls: { path: string; key: string; system: string }[] = [];
export const sent: { path: string; to: string; text: string }[] = [];
export const typing: string[] = [];
export const env: Record<string, string> = {};
/** What the fake website reader finds, per address. A string is a refusal. */
export const sites = new Map<string, { url: string; title: string; text: string }[] | string>();
export const subscribed: string[] = [];
/** What the fake Meta says when a connection is checked. */
export const metaState = { appSecret: '', callback: '', hookFields: [] as string[], pageFields: [] as string[], expiresAt: 0 };
export const ADMIN = { email: 'root@example.com', password: 'a-long-admin-password' };

/** Each business token and each connected Page or number -> its own webhook and secret. */
const hooks = new Map<string, { path: string; secret: string }>();

let fake: Server, server: ChildProcess, base: string;

function startFake() {
  return new Promise<Server>((resolve) => {
    const s = createServer((req, res) => {
      let raw = '';
      req.on('data', (c) => (raw += c));
      req.on('end', () => {
        const body = raw ? JSON.parse(raw) : undefined;
        const reply = (status: number, json: unknown) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(json));
        const url = req.url!;
        if (url.endsWith('/chat/completions')) {
          const key = req.headers.authorization!.replace('Bearer ', '');
          if (key.startsWith('bad')) return reply(401, { error: { message: `Incorrect API key ${key}` } });
          aiCalls.push({ path: url, key, system: body.messages[0].content });
          const asked: string = body.messages.at(-1).content;
          if (asked.includes('overload')) return reply(429, { error: { message: 'insufficient_quota' } });
          const tags = /co?upon/.test(asked) ? '[[INTENT:price]] [[REUSE:yes]]' : asked.includes('my order') ? '[[INTENT:order]] [[REUSE:no]]' : '[[INTENT:price]]';
          const system: string = body.messages[0].content;
          const content = asked.includes('unknown')
            ? system.includes('<website_text>') ? `web answer ${aiCalls.length} [[REUSE:yes]]` : system.includes('words to search') ? `[[HANDOVER]] ${asked.includes('showroom') ? 'address' : 'guarantee'}` : '[[HANDOVER]]'
            : `answer ${aiCalls.length} ${tags}`;
          return reply(200, { choices: [{ finish_reason: 'stop', message: { content } }], usage: { prompt_tokens: 1000, completion_tokens: 100 } });
        }
        if (url === '/read') {
          const found = sites.get(body.url) ?? 'The website could not be opened. Check the address.';
          return typeof found === 'string' ? reply(422, { error: found }) : reply(200, { pages: found });
        }
        if (url.startsWith('/graph/333333/posts?')) {
          const post = (message: string, days: number) => ({ message, created_time: new Date(Date.now() - days * 86_400_000).toISOString(), permalink_url: 'https://www.facebook.com/p' });
          return reply(200, { data: [post('Our showroom moved to Mirpur', 2), post('Ancient showroom news', 90), { created_time: new Date().toISOString() }] });
        }
        if (url.startsWith('/graph/333333?fields=about')) return reply(200, { id: '333333', phone: '01700000000', hours: { mon_1_open: '09:00' } });
        const lookup = url.match(/^\/graph\/(\d+)\?fields=id$/);
        if (lookup) return reply(req.headers.authorization === `Bearer token-${lookup[1]}` ? 200 : 400, { id: lookup[1] });
        if (url.startsWith('/graph/333333/feed?')) {
          const from = (id: string, message: string, replies?: unknown[]) => ({ from: { id, name: 'Rahim' }, message, ...(replies && { comments: { data: replies } }) });
          const second = url.includes('after=next');
          return reply(200, {
            data: [{ comments: { data: second
              ? [from('9', 'Size ki ki ache?', [from('333333', 'M, L, XL')]), from('9', 'cash on delivery ache', [from('333333', 'older answer')])]
              : [from('9', 'Cash on delivery ache?', [from('8', 'same question'), from('333333', 'Yes')]), from('9', 'nice'), from('333333', 'our own', [from('333333', 'x')])] } }, {}],
            paging: second ? {} : { next: 'https://example.com', cursors: { after: 'next' } },
          });
        }
        const query = new URL(url, 'http://x').searchParams;
        if (url === '/graph/app?fields=id') return reply(200, { id: '77777' });
        if (url === '/graph/77777?fields=id,name') {
          return req.headers.authorization === 'Bearer 77777|platform-app-SECRET' ? reply(200, { id: '77777', name: 'Platform app' }) : reply(400, { error: { message: 'Invalid secret platform-app-WRONG' } });
        }
        if (query.get('code')) return query.get('code') === 'good' ? reply(200, { access_token: 'user' }) : reply(400, { error: { message: 'Bad code' } });
        if (url.startsWith('/graph/me/accounts')) {
          return reply(200, { data: req.headers.authorization === 'Bearer long-user' ? [{ id: '454545', name: 'Login Page', access_token: 'token-454545-SECRET' }] : [] });
        }
        if (url.startsWith('/graph/oauth/access_token')) return reply(200, { access_token: `long-${query.get('fb_exchange_token')}` });
        if (url === '/graph/333333?fields=access_token') return reply(200, { access_token: `page-of-${req.headers.authorization!.slice(7)}` });
        if (url.startsWith('/graph/debug_token')) {
          const ok = query.get('input_token') === 'page-of-long-token-333333';
          return reply(200, { data: { type: ok ? 'PAGE' : 'USER', expires_at: metaState.expiresAt } });
        }
        if (url === '/graph/app?fields=id,name') return reply(200, { id: '77777', name: 'Shop app' });
        if (url.startsWith('/graph/77777/subscriptions')) {
          if (req.headers.authorization !== `Bearer 77777|${metaState.appSecret}`) return reply(400, { error: { message: `Bad token ${req.headers.authorization!.slice(7)}` } });
          if (req.method === 'POST') {
            const query = new URL(url, 'http://x').searchParams;
            Object.assign(metaState, { callback: query.get('callback_url'), hookFields: query.get('fields')!.split(',') });
            return reply(200, { success: true });
          }
          return reply(200, { data: [{ object: 'page', callback_url: metaState.callback, fields: metaState.hookFields.map((name) => ({ name })) }] });
        }
        if (req.method === 'GET' && url.endsWith('/subscribed_apps')) {
          return reply(200, { data: metaState.pageFields.length ? [{ id: '77777', subscribed_fields: metaState.pageFields }] : [] });
        }
        if (url.includes('/subscribed_apps')) {
          metaState.pageFields = url.split('subscribed_fields=')[1].split(',');
          subscribed.push(url);
          return reply(200, { success: true });
        }
        if (!body) return reply(404, { error: { message: `The fake Meta has no answer for ${url}` } });
        if (body.sender_action === 'typing_on' || body.typing_indicator) {
          typing.push(body.recipient?.id ?? body.message_id);
          return reply(200, {});
        }
        sent.push({
          path: url, to: body.to ?? body.recipient?.id ?? body.recipient?.comment_id ?? '',
          text: body.text?.body ?? body.message?.text ?? body.message,
        });
        reply(200, {});
      });
    });
    s.listen(0, '127.0.0.1', () => resolve(s));
  });
}

const freePort = () => new Promise<number>((resolve) => {
  const s = createServer().listen(0, () => {
    const { port } = s.address() as { port: number };
    s.close(() => resolve(port));
  });
});

export async function api(method: string, path: string, options: { token?: string; body?: unknown; raw?: BodyInit; headers?: Record<string, string> } = {}) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(!(options.raw instanceof FormData) && { 'content-type': 'application/json' }),
      ...(options.token && { authorization: `Bearer ${options.token}` }),
      ...options.headers,
    },
    body: options.raw ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
  });
  const text = await response.text();
  let body: any = text;
  try { body = JSON.parse(text); } catch { /* plain text */ }
  return { status: response.status, body };
}

export async function until<T>(check: () => T | Promise<T>, what: string): Promise<NonNullable<T>> {
  for (let i = 0; i < 100; i++) {
    const value = await check();
    if (value) return value as NonNullable<T>;
    await pause(100);
  }
  assert.fail(`timed out waiting for ${what}`);
}
export const pause = (ms = 1200) => new Promise((r) => setTimeout(r, ms));

let counter = 0;
export function deliver(path: string, secret: string, payload: unknown) {
  const raw = JSON.stringify(payload);
  const signature = `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;
  return api('POST', path, { raw, headers: { 'x-hub-signature-256': signature } });
}
export const origin = () => new URL(base).origin;
export const hookOf = (channelOrToken: string) => hooks.get(channelOrToken)!;
const webhook = (externalId: string, payload: unknown) => deliver(hookOf(externalId).path, hookOf(externalId).secret, payload);

export function whatsapp(number: string, text: string, { from = '8801700000000', id = `wamid.${++counter}`, ageHours = 0 } = {}) {
  return webhook(number, {
    object: 'whatsapp_business_account',
    entry: [{ changes: [{ value: {
      metadata: { phone_number_id: number },
      messages: [{ id, from, type: 'text', timestamp: String(Math.floor(Date.now() / 1000 - ageHours * 3600)), text: { body: text } }],
    } }] }],
  });
}

export function comment(page: string, commentId: string, text: string, from = '900001') {
  return webhook(page, {
    object: 'page',
    entry: [{ id: page, changes: [{ field: 'feed', value: {
      item: 'comment', verb: 'add', comment_id: commentId, message: text, from: { id: from, name: 'Rahim' },
      created_time: Math.floor(Date.now() / 1000),
    } }] }],
  });
}

export async function connect(token: string, type: 'whatsapp' | 'facebook', externalId: string) {
  const result = await api('POST', '/channels', { token, body: { type, externalId, name: externalId, accessToken: `token-${externalId}` } });
  if (result.status === 201) hooks.set(externalId, hookOf(token));
  return result;
}

export async function business(label: string, number: string) {
  const { body } = await api('POST', '/auth/register', {
    body: { businessName: label, email: `${label}@example.com`, password: 'a-long-password' },
  });
  const token: string = body.token;
  assert.ok(token, JSON.stringify(body));
  const settings = {
    provider: 'openai_compatible', model: 'm', apiKey: `key-${label}-SECRET`,
    baseUrl: `http://127.0.0.1:${(fake.address() as { port: number }).port}/${label}`,
  };
  assert.equal((await api('PUT', '/ai-settings', { token, body: settings })).status, 200);
  const appSecret = `app-secret-of-${label}-SECRET`;
  assert.equal((await api('PUT', '/meta-app', { token, body: { appSecret } })).status, 204);
  const { webhookPath } = (await api('GET', '/meta-app', { token })).body;
  hooks.set(token, { path: webhookPath.replace('/api', ''), secret: appSecret });
  assert.equal((await connect(token, 'whatsapp', number)).status, 201);
  await api('POST', '/products', { token, body: { name: `${label}-widget`, price: 100 } });
  return { token, settings, number, name: label };
}

export async function start() {
  await mongoose.connect(testDbUrl);
  await mongoose.connection.dropDatabase();
  fake = await startFake();
  const port = await freePort();
  base = `http://127.0.0.1:${port}/api`;
  Object.assign(env, process.env, {
    PORT: String(port),
    MONGODB_URL: testDbUrl,
    META_GRAPH_URL: `http://127.0.0.1:${(fake.address() as { port: number }).port}/graph`,
    READER_URL: `http://127.0.0.1:${(fake.address() as { port: number }).port}`,
    ALLOW_PRIVATE_PROVIDER_URLS: 'true',
    PUBLIC_URL: `http://127.0.0.1:${port}`,
    ADMIN_EMAIL: ADMIN.email,
    ADMIN_PASSWORD: ADMIN.password,
  });
  execFileSync('node', ['dist/scripts/seed-admin.js'], { env });
  server = spawn('node', ['dist/main.js'], { env, stdio: ['ignore', 'ignore', 'inherit'] });
  await until(() => api('GET', '/health').then((r) => r.status === 200, () => false), 'the API');
}

export async function stop() {
  server?.kill();
  fake?.close();
  await mongoose.disconnect();
}
