import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN, aiCalls, api, business, comment, connect, deliver, hookOf, metaState, mongoose, origin, pause, sent, sites, start, stop, subscribed, typing, until, whatsapp } from './harness.ts';

type Business = Awaited<ReturnType<typeof business>>;
let alpha: Business, beta: Business, admin: string;

const db = () => mongoose.connection.db!;
const inbox = async (b: Business) => (await api('GET', '/conversations', { token: b.token })).body as any[];
const overview = async (b: Business) => ({
  alerts: (await api('GET', '/alerts', { token: b.token })).body as any[],
});
const adminBusiness = async (name: string) =>
  ((await api('GET', '/admin/businesses', { token: admin })).body as any[]).find((b) => b.name === name);
const replies = () => sent.length;
const nextReply = async (count: number) => {
  await until(() => sent.length > count, 'a reply');
  return sent.at(-1)!;
};

before(async () => {
  await start();
  alpha = await business('alpha', '111111');
  beta = await business('beta', '222222');
  admin = (await api('POST', '/admin/login', { body: ADMIN })).body.token;
});
after(stop);

test('two businesses at once: each reply uses only its own key and knowledge', async () => {
  await Promise.all([whatsapp('111111', 'price of widget'), whatsapp('222222', 'price of widget')]);
  await until(() => sent.length === 2, 'two replies');
  for (const [name, other] of [['alpha', 'beta'], ['beta', 'alpha']]) {
    const call = aiCalls.find((c) => c.key === `key-${name}-SECRET`)!;
    assert.equal(call.path, `/${name}/chat/completions`);
    assert.ok(call.system.includes(`${name}-widget`));
    assert.ok(!call.system.includes(`${other}-widget`));
  }
  assert.ok(!sent.some((s) => s.text.includes('INTENT')));
});

test('another business cannot be read or changed through the API', async () => {
  const [theirs] = await inbox(beta);
  const token = alpha.token;
  assert.equal((await api('GET', `/conversations/${theirs._id}`, { token })).status, 404);
  assert.equal((await api('POST', `/conversations/${theirs._id}/reply`, { token, body: { text: 'x' } })).status, 404);
  const [product] = (await api('GET', '/products', { token: beta.token })).body;
  assert.equal((await api('DELETE', `/products/${product._id}`, { token })).status, 404);
  const [channel] = (await api('GET', '/channels', { token: beta.token })).body;
  assert.equal((await api('DELETE', `/channels/${channel._id}`, { token })).status, 404);
  assert.equal((await api('GET', '/admin/businesses', { token })).status, 403);
  assert.equal((await connect(token, 'whatsapp', '222222')).status, 409);
});

test('the tenant guard refuses queries with no business, or another business', async () => {
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  const { tenantGuard } = require('../dist/core/database/tenant-guard.plugin.js');
  const { runInTenant } = require('../dist/core/database/tenant-context.js');
  const schema = new mongoose.Schema({ tenantId: mongoose.Schema.Types.ObjectId, n: Number });
  schema.plugin(tenantGuard);
  const Thing = mongoose.model('Thing', schema);
  const mine = new mongoose.Types.ObjectId(), theirs = new mongoose.Types.ObjectId();
  await runInTenant(theirs, () => Thing.create({ n: 1 }));
  await assert.rejects(async () => Thing.find(), /without a tenant/);
  await assert.rejects(async () => Thing.aggregate([{ $match: {} }]), /without a tenant/);
  await runInTenant(mine, async () => {
    assert.equal((await Thing.find()).length, 0);
    assert.equal((await Thing.aggregate([{ $match: {} }])).length, 0);
    assert.equal((await Thing.deleteMany({})).deletedCount, 0);
    await assert.rejects(async () => Thing.find({ tenantId: theirs }), /Cross-tenant/);
    await assert.rejects(Thing.create({ tenantId: theirs, n: 2 }), /Cross-tenant/);
    await assert.rejects(async () => Thing.updateMany({}, { $set: { tenantId: theirs } }), /Cross-tenant/);
  });
});

test('a redelivered message gets no second reply', async () => {
  const count = replies();
  await whatsapp('111111', 'hello there', { id: 'wamid.same', from: '8801700000010' });
  await whatsapp('111111', 'hello there', { id: 'wamid.same', from: '8801700000010' });
  await nextReply(count);
  await pause();
  assert.equal(replies(), count + 1);
});

test('a repeated question is answered from the cache until the knowledge changes', async () => {
  const ask = async (from: string) => {
    const count = replies();
    await whatsapp('111111', 'Do you deliver outside Dhaka?', { from });
    return (await nextReply(count)).text;
  };
  const first = await ask('8801700000011');
  const calls = aiCalls.length;
  assert.equal(await ask('8801700000012'), first);
  assert.equal(aiCalls.length, calls);
  await api('POST', '/products', { token: alpha.token, body: { name: 'new thing', price: 5 } });
  assert.notEqual(await ask('8801700000013'), first);
  assert.equal(aiCalls.length, calls + 1);
});

test('an FAQ answers without calling the AI', async () => {
  await api('POST', '/faqs', { token: alpha.token, body: { question: 'Where are you?', answer: 'Dhaka' } });
  const calls = aiCalls.length, count = replies();
  await whatsapp('111111', 'where are you', { from: '8801700000001' });
  assert.equal((await nextReply(count)).text, 'Dhaka');
  assert.equal(aiCalls.length, calls);
});

test('an unanswerable question goes to a person and AI replies pause', async () => {
  await whatsapp('111111', 'unknown thing', { from: '8801700000002' });
  await until(async () => (await inbox(alpha)).some((c) => c.contact === '8801700000002' && c.mode === 'human'), 'handover');
  const calls = aiCalls.length;
  await whatsapp('111111', 'still there?', { from: '8801700000002' });
  await pause();
  assert.equal(aiCalls.length, calls);
});

test('no free-form reply after the 24-hour window', async () => {
  const count = replies();
  await whatsapp('111111', 'old question', { from: '8801700000003', ageHours: 25 });
  await until(async () => (await inbox(alpha)).some((c) => c.contact === '8801700000003' && c.mode === 'human'), 'handover');
  assert.equal(replies(), count);
});

test('Facebook comments are answered publicly or privately, as the business chooses', async () => {
  assert.equal((await connect(alpha.token, 'facebook', '333333')).status, 201);
  assert.deepEqual(subscribed, ['/graph/333333/subscribed_apps?subscribed_fields=messages,feed']);
  const page = ((await api('GET', '/channels', { token: alpha.token })).body as any[]).find((c) => c.externalId === '333333');
  const count = replies();
  await comment('333333', '55_1', 'where are you');
  await pause();
  assert.equal(replies(), count, 'comments are off by default');

  await api('PATCH', `/channels/${page._id}`, { token: alpha.token, body: { commentMode: 'public' } });
  await comment('333333', '55_2', 'where are you');
  assert.equal((await nextReply(count)).path, '/graph/55_2/comments');

  await api('PATCH', `/channels/${page._id}`, { token: alpha.token, body: { commentMode: 'private' } });
  await comment('333333', '55_3', 'where are you');
  assert.deepEqual([(await nextReply(count + 1)).path, sent.at(-1)!.to], ['/graph/333333/messages', '55_3']);
  const thread = (await inbox(alpha)).find((c) => c.threadId === '55_3');
  assert.equal((await api('GET', `/conversations/${thread._id}`, { token: alpha.token })).body.canReply, false);

  await comment('333333', '55_4', 'where are you', '333333');
  await pause();
  assert.equal(replies(), count + 2, "the Page's own comment is ignored");
});

test('the connection check names the fault, subscribes the Page and never shows the secret', async () => {
  const page = ((await api('GET', '/channels', { token: alpha.token })).body as any[]).find((c) => c.externalId === '333333');
  const check = async () => (await api('POST', `/channels/${page._id}/check`, { token: alpha.token })).body as { ok: boolean; text: string }[];
  const { path, secret } = hookOf('333333');
  Object.assign(metaState, { appSecret: 'another', pageFields: [] });
  const wrong = await check();
  assert.deepEqual(wrong.map((r) => r.ok), [true, false, true]);
  assert.ok(!JSON.stringify(wrong).includes(secret));
  assert.deepEqual(metaState.pageFields, ['messages', 'feed'], 'the Page is subscribed again');

  Object.assign(metaState, { appSecret: secret, callback: `${origin()}/api${path}`, hookFields: ['messages'] });
  assert.match((await check()).find((r) => !r.ok)!.text, /Subscribe next to: feed/);
  metaState.hookFields = ['messages', 'feed'];
  assert.ok((await check()).every((r) => r.ok));
  assert.equal((await api('POST', `/channels/${page._id}/check`, { token: beta.token })).status, 404);

  metaState.callback = `http://127.0.0.1:1/api${path}`;
  assert.match((await check()).find((r) => !r.ok)!.text, /no longer answers/);
  const setUp = (address: string, token = alpha.token) => api('POST', `/channels/${page._id}/webhook`, { token, body: { address } });
  assert.equal((await setUp('http://127.0.0.1:1')).status, 400, 'a dead address is not sent to Meta');
  metaState.hookFields = [];
  assert.ok(((await setUp(`${origin()}/`)).body as any[]).every((r) => r.ok));
  assert.equal(metaState.callback, `${origin()}/api${path}`);
  assert.deepEqual(metaState.hookFields, ['messages', 'feed']);
  assert.equal((await setUp(origin(), beta.token)).status, 404);
});

test('a connected Page keeps the long-lasting token, or says when it ends', async () => {
  const page = async () => ((await api('GET', '/channels', { token: alpha.token })).body as any[]).find((c) => c.externalId === '333333');
  const again = async () => {
    await api('DELETE', `/channels/${(await page())._id}`, { token: alpha.token });
    return (await connect(alpha.token, 'facebook', '333333')).body;
  };
  assert.deepEqual(await again(), {}, 'a Page token that does not end needs no warning');
  metaState.expiresAt = Date.UTC(2030, 0, 2) / 1000;
  assert.match((await again()).warning, /stops working on 2030-01-02/);
  metaState.expiresAt = 0;
});

test('past comments and their replies can be imported, and are then answered without the AI', async () => {
  const page = ((await api('GET', '/channels', { token: alpha.token })).body as any[]).find((c) => c.externalId === '333333');
  assert.equal((await api('GET', `/channels/${page._id}/past-comments`, { token: beta.token })).status, 404);
  const items = (await api('GET', `/channels/${page._id}/past-comments`, { token: alpha.token })).body;
  assert.deepEqual(items, [{ question: 'Cash on delivery ache?', answer: 'Yes' }, { question: 'Size ki ki ache?', answer: 'M, L, XL' }]);
  const save = async () => (await api('POST', '/faqs/bulk', { token: alpha.token, body: { items } })).body;
  assert.deepEqual(await save(), { added: 2, skipped: 0 });
  assert.deepEqual(await save(), { added: 0, skipped: 2 });

  await api('PATCH', `/channels/${page._id}`, { token: alpha.token, body: { commentMode: 'public' } });
  const calls = aiCalls.length, count = replies();
  await comment('333333', '55_9', 'vai size ki ki ache');
  assert.equal((await nextReply(count)).text, 'M, L, XL');
  assert.equal(aiCalls.length, calls);
});

test('replies follow the language of the customer', async () => {
  const add = (question: string, answer: string, keywords: string[]) => api('POST', '/faqs', { token: beta.token, body: { question, answer, keywords } });
  await add('Gift card policy', 'Gift cards last a year.', ['gift card']);
  await add('গিফট কার্ড নিয়ম', 'গিফট কার্ড এক বছর চলে।', ['গিফট কার্ড', 'gift card']);
  const ask = async (text: string, from: string) => {
    const count = replies();
    await whatsapp('222222', text, { from });
    return (await nextReply(count)).text;
  };
  assert.equal(await ask('tell me about the gift card', '8801900000001'), 'Gift cards last a year.');
  assert.equal(await ask('গিফট কার্ড নিয়ে বলুন', '8801900000002'), 'গিফট কার্ড এক বছর চলে।');
  assert.match(await ask('gift card koto din chole', '8801900000003'), /^answer/, 'no Banglish answer is stored, so the AI writes one');
  assert.match(aiCalls.at(-1)!.system, /Reply in Banglish/);
  assert.match(await ask('unknown jinish ache naki', '8801900000004'), /^Amader/);
});

test('a business connects its Page by signing in at Facebook, with the platform app', async () => {
  const start = (token: string) => fetch(`${origin()}/api/facebook/start`, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  const saveApp = (appSecret: string) => api('PUT', '/admin/meta-app', { token: admin, body: { appId: '77777', appSecret } });
  assert.equal((await start(alpha.token)).status, 400, 'not set up yet');
  assert.equal((await api('PUT', '/admin/meta-app', { token: alpha.token, body: { appId: '77777', appSecret: 'platform-app-SECRET' } })).status, 403);
  assert.equal((await saveApp('platform-app-WRONG')).status, 400);
  metaState.appSecret = 'platform-app-SECRET';
  assert.deepEqual((await saveApp('platform-app-SECRET')).body, {});
  assert.deepEqual(metaState.hookFields, ['messages', 'feed']);
  assert.ok(!JSON.stringify((await api('GET', '/admin/meta-app', { token: admin })).body).includes('SECRET'));

  const attempt = async (code: string, browser?: string) => {
    const begun = await start(alpha.token);
    const url = new URL((await begun.json()).url);
    assert.equal(url.searchParams.get('redirect_uri'), `${origin()}/api/facebook/callback`);
    const cookie = browser ?? begun.headers.get('set-cookie')!.split(';')[0];
    const back = () => fetch(`${origin()}/api/facebook/callback?state=${url.searchParams.get('state')}&code=${code}`, { redirect: 'manual', headers: { cookie } })
      .then((r) => r.headers.get('location')!.split('facebook=')[1]);
    return { id: await back(), again: back };
  };
  assert.equal((await attempt('good', 'fb_login=someone-else')).id, 'failed', 'another browser cannot finish the login');
  const misconfigured = await fetch(`${origin()}/api/facebook/callback?error_code=191&error_message=x`, { redirect: 'manual' });
  assert.match(misconfigured.headers.get('location')!, /facebook=setup$/, 'a refused Meta app is not blamed on the visitor');
  const refused = await attempt('bad');
  assert.match((await api('GET', `/facebook/logins/${refused.id}`, { token: alpha.token })).body.error, /refused/);

  const { id, again } = await attempt('good');
  assert.equal(await again(), 'failed', 'a login works once');
  assert.deepEqual((await api('GET', `/facebook/logins/${id}`, { token: alpha.token })).body, { error: null, pages: [{ id: '454545', name: 'Login Page' }] });
  assert.equal((await api('GET', `/facebook/logins/${id}`, { token: beta.token })).status, 404);
  const choose = (token: string, pageId = '454545') => api('POST', `/facebook/logins/${id}/connect`, { token, body: { pageId } });
  assert.equal((await choose(beta.token)).status, 404);
  assert.equal((await choose(alpha.token, '555555')).status, 404);
  assert.deepEqual((await choose(alpha.token)).body, {});
  assert.deepEqual((await choose(alpha.token)).body, {}, 'connecting again renews the token');

  const page = ((await api('GET', '/channels', { token: alpha.token })).body as any[]).filter((c) => c.externalId === '454545');
  assert.equal(page.length, 1);
  assert.ok(((await api('POST', `/channels/${page[0]._id}/check`, { token: alpha.token })).body as any[]).every((r) => r.ok));
  const hook = new URL(metaState.callback).pathname.replace('/api', '');
  const event = (pageId: string, commentId: string) => ({ object: 'page', entry: [{ id: pageId, changes: [{ field: 'feed', value: {
    item: 'comment', verb: 'add', comment_id: commentId, message: 'Cash on delivery ache?', from: { id: '900009', name: 'Karim' }, created_time: Math.floor(Date.now() / 1000) } }] }] });
  const count = replies();
  assert.equal((await deliver(hook, 'platform-app-WRONG', event('454545', '66_0'))).status, 403);
  await deliver(hook, 'platform-app-SECRET', event('333333', '66_1'));
  await pause();
  assert.equal(replies(), count, 'the platform app cannot feed a Page that uses its own app');
  await deliver(hook, 'platform-app-SECRET', event('454545', '66_2'));
  assert.equal((await nextReply(count)).path, '/graph/66_2/comments');

  const own = ((await api('GET', '/channels', { token: alpha.token })).body as any[]).find((c) => c.externalId === '333333');
  assert.equal((await api('POST', `/channels/${own._id}/webhook`, { token: alpha.token, body: { address: origin() } })).status, 400, 'the shared webhook cannot be taken over');
  assert.ok(!JSON.stringify((await api('GET', '/business/export', { token: alpha.token })).body).includes('sealedPages'));
});

test('automatic replies can be switched off everywhere or per channel, and typing is shown', async () => {
  const { token } = beta;
  const from = '8801711111111';
  const mine = async () => (await inbox(beta)).find((c) => c.contact === from);
  const master = (on: boolean) => api('PUT', '/business/auto-reply', { token, body: { on } });
  const [channel] = (await api('GET', '/channels', { token })).body;
  const each = (body: unknown) => api('PATCH', `/channels/${channel._id}`, { token, body });
  assert.deepEqual((await api('GET', '/business/auto-reply', { token })).body, { on: true });

  for (const [off, on] of [[() => master(false), () => master(true)], [() => each({ automation: false }), () => each({ automation: true })]]) {
    assert.equal((await off()).status, 200);
    let count = replies();
    await whatsapp('222222', 'is anyone there today', { from });
    await until(async () => (await mine())?.mode === 'human', 'the message to wait for a person');
    assert.equal((await mine()).handoverReason, 'Auto reply is off');
    assert.equal((await on()).status, 200);
    await pause();
    assert.equal(replies(), count, 'an old message is not answered later');
    count = replies();
    await whatsapp('222222', 'which colours do you have', { from, id: `wamid.typing-${count}` });
    assert.equal((await nextReply(count)).to, from);
    assert.ok(typing.includes(`wamid.typing-${count}`));
    assert.equal((await mine()).mode, 'ai');
  }

  await each({ commentMode: 'private' });
  await each({ commentMode: 'off' });
  assert.equal((await api('GET', '/channels', { token })).body[0].lastCommentMode, 'private');
});

test('the AI knows running offers and company updates, and forgets an offer that ended', async () => {
  const { token } = beta;
  const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const add = (kind: string, title: string, startsOn: string | null, endsOn: string | null) =>
    api('POST', `/announcements/${kind}`, { token, body: { title, details: 'details', startsOn, endsOn } });
  assert.equal((await add('offers', 'Running deal', day(-2), day(2))).status, 201);
  await add('offers', 'Ended deal', null, day(-2));
  await add('offers', 'Future deal', day(2), null);
  await add('updates', 'New office', null, null);
  assert.equal((await add('offers', 'Backwards', day(2), day(-2))).status, 400);
  assert.equal((await add('other', 'x', null, null)).status, 400);
  const count = replies();
  await whatsapp('222222', 'anything new', { from: '8801722222201' });
  await nextReply(count);
  const { system } = aiCalls.at(-1)!;
  assert.ok(system.includes('Running deal') && system.includes('New office'));
  assert.ok(!/Ended deal|Future deal/.test(system));

  const [offer] = (await api('GET', '/announcements/offers', { token })).body.filter((o: any) => o.title === 'Running deal');
  assert.equal((await api('DELETE', `/announcements/offers/${offer._id}`, { token: alpha.token })).status, 404);
  assert.equal((await api('DELETE', `/announcements/updates/${offer._id}`, { token })).status, 404);
  assert.deepEqual((await api('GET', '/announcements/offers', { token: alpha.token })).body, []);
});

test('the system learns answers from the AI, for that business only', async () => {
  const { token } = beta;
  const from = '8801722222202';
  const ask = async (text: string) => {
    const count = replies();
    await whatsapp('222222', text, { from });
    return (await nextReply(count)).text;
  };
  const learned = async (t = token) => (await api('GET', '/learned-answers', { token: t })).body as any[];
  await ask('first something else');
  const price = await ask('vai cupon koto tk');
  const calls = aiCalls.length;
  assert.equal(await ask('coupon koto taka?'), price, 'other spelling, in the middle of a conversation');
  assert.equal(aiCalls.length, calls, 'without the AI');
  await ask('where is my order');
  await ask('where is my order');
  assert.equal(aiCalls.length, calls + 2, 'a personal answer is never reused');
  assert.ok(!(await learned()).some((l) => l.question.includes('my order')));

  const row = (await learned()).find((l) => l.answer === price)!;
  assert.equal(row.reused, 1);
  assert.ok(!(await learned(alpha.token)).some((l) => l.answer === price));
  const approve = (t: string) => api('POST', `/learned-answers/${row._id}/approve`, { token: t, body: { question: row.question, answer: 'Coupon 15 taka.' } });
  assert.equal((await approve(alpha.token)).status, 404);
  const other = await ask('coupon kothay pabo');
  assert.equal((await approve(token)).status, 204);
  assert.equal(await ask('coupon kothay pabo'), other, 'approving one keeps the others');
  await api('POST', '/products', { token, body: { name: 'changed', price: 1 } });
  assert.equal(await ask('coupon koto taka'), 'Coupon 15 taka.', 'an approved answer survives changes');
  const old = (await learned()).find((l) => l.answer === other)!;
  assert.equal(old.status, 'outdated');
  assert.equal((await api('POST', `/learned-answers/${old._id}/block`, { token })).status, 204);
  assert.notEqual(await ask('coupon kothay pabo'), other);
  assert.notEqual(await ask('coupon kothay pabo'), other);
  assert.ok(!(await learned()).some((l) => l.question === 'coupon kothay pabo'), 'a blocked question is not learned again');
});

test('website and Page text is used only when nothing else has the answer', async () => {
  const { token } = alpha;
  const address = 'https://shop.example.com/';
  sites.set(address, [
    { url: address, title: 'Home', text: 'Welcome to our shop' },
    { url: `${address}guarantee`, title: 'Guarantee', text: 'Every blender has a guarantee of 18 months' },
  ]);
  const list = async (t = token) => (await api('GET', '/web-sources', { token: t })).body as any[];
  const add = (text: string) => api('POST', '/web-sources/website', { token, body: { address: text } });
  for (const wrong of ['not an address', 'ftp://shop.example.com', 'https://www.facebook.com/shop']) assert.equal((await add(wrong)).status, 400, wrong);
  assert.equal((await add('shop.example.com')).status, 201);
  assert.equal((await add(address)).status, 409);
  await until(async () => (await list())[0].status === 'ready', 'the website to be read');
  assert.deepEqual((await list())[0].pages.map((p: any) => p.title), ['Home', 'Guarantee']);
  assert.deepEqual(await list(beta.token), []);
  assert.equal((await api('DELETE', `/web-sources/${(await list())[0]._id}`, { token: beta.token })).status, 404);

  const ask = async (text: string, from: string) => {
    const [count, calls] = [replies(), aiCalls.length];
    await whatsapp('111111', text, { from });
    const { text: answer } = await nextReply(count);
    return { answer, systems: aiCalls.slice(calls).map((call) => call.system) };
  };
  const known = await ask('do you have blenders', '8801733333301');
  assert.equal(known.systems.length, 1);
  assert.ok(!known.systems[0].includes('18 months'), 'the website is not sent when it is not needed');

  const looked = await ask('unknown blender question', '8801733333302');
  assert.match(looked.answer, /^web answer/);
  assert.equal(looked.systems.length, 2);
  assert.ok(looked.systems[1].includes('18 months') && !looked.systems[1].includes('Welcome to our shop'), 'only matching text is sent');
  const again = await ask('unknown blender question', '8801733333303');
  assert.deepEqual(again, { answer: looked.answer, systems: [] }, 'learned');

  // A changed website makes that answer outdated, and a failure keeps the last text.
  const read = async () => {
    assert.equal((await api('POST', `/web-sources/${(await list())[0]._id}/read`, { token })).status, 400, 'it was just read');
    await db().collection('web_sources').updateOne({ address }, { $set: { nextReadAt: new Date(0), status: 'waiting' } });
    await until(async () => !['waiting', 'reading'].includes((await list())[0].status), 'the next reading');
    return (await list())[0];
  };
  sites.set(address, [{ url: address, title: 'Guarantee', text: 'The guarantee is 24 months' }]);
  assert.equal((await read()).pages.length, 1);
  assert.ok((await ask('unknown blender question', '8801733333304')).systems[1].includes('24 months'));
  sites.set(address, 'The website could not be opened. Check the address.');
  const failed = await read();
  assert.deepEqual([failed.status, failed.pages.length], ['failed', 1]);
  assert.match(failed.error, /could not be opened/);

  // The other business has no website: one call, then a person.
  const calls = aiCalls.length, count = replies();
  await whatsapp('222222', 'unknown blender question', { from: '8801733333305' });
  await nextReply(count);
  assert.equal(aiCalls.length, calls + 1);
  assert.equal((await api('DELETE', `/web-sources/${failed._id}`, { token })).status, 200);
  assert.equal(await db().collection('web_pages').countDocuments(), 0);
});

test('recent posts of the connected Page can answer too', async () => {
  const { token } = alpha;
  const page = ((await api('GET', '/channels', { token })).body as any[]).find((c) => c.externalId === '333333');
  const add = (t: string) => api('POST', '/web-sources/page', { token: t, body: { channelId: page._id } });
  assert.equal((await add(beta.token)).status, 404);
  assert.equal((await add(token)).status, 201);
  const [source] = await until(async () => {
    const list = (await api('GET', '/web-sources', { token })).body as any[];
    return list[0]?.status === 'ready' ? list : null;
  }, 'the posts to be read');
  assert.equal(source.pages.length, 2, 'details and one recent post');
  const calls = aiCalls.length, count = replies();
  await whatsapp('111111', 'unknown showroom question', { from: '8801733333306' });
  assert.match((await nextReply(count)).text, /^web answer/);
  const system = aiCalls[calls + 1].system;
  assert.match(system, /\[Facebook post of \d{4}-\d\d-\d\d\] Our showroom moved to Mirpur/);
  assert.ok(!system.includes('Ancient'));
  await api('DELETE', `/web-sources/${source._id}`, { token });
});

test('after a technical AI failure the next message is tried again, but not while a person is replying', async () => {
  const { token } = beta;
  const from = '8801722222203';
  const mine = async () => (await inbox(beta)).find((c) => c.contact === from)!;
  let count = replies();
  await whatsapp('222222', 'overload one', { from });
  await nextReply(count);
  assert.equal((await mine()).mode, 'human');
  count = replies();
  await whatsapp('222222', 'overload two', { from });
  await pause();
  assert.equal(replies(), count, 'the customer is told only once');
  await whatsapp('222222', 'normal question', { from });
  assert.match((await nextReply(count)).text, /^answer/);
  assert.equal((await mine()).mode, 'ai');

  await whatsapp('222222', 'overload three', { from });
  await until(async () => (await mine()).mode === 'human', 'handover');
  assert.ok((await api('POST', `/conversations/${(await mine())._id}/reply`, { token, body: { text: 'I am here' } })).status < 300);
  count = replies();
  await whatsapp('222222', 'another question', { from });
  await pause();
  assert.equal(replies(), count);
  for (const alert of (await overview(beta)).alerts) await api('POST', `/alerts/${alert._id}/resolve`, { token });
});

test('a reply written by a person is suggested, or taught at once', async () => {
  const { token } = beta;
  const from = '8801722222204';
  const mine = async () => (await inbox(beta)).find((c) => c.contact === from)!;
  const reply = async (text: string, teach: boolean) =>
    assert.ok((await api('POST', `/conversations/${(await mine())._id}/reply`, { token, body: { text, teach } })).status < 300);
  await whatsapp('222222', 'unknown draw date', { from });
  await until(async () => (await mine())?.mode === 'human', 'handover');
  await reply('Maybe Friday', false);
  await reply('second line', true);
  const suggestions = async () => ((await api('GET', '/learned-answers', { token })).body as any[]).filter((l) => l.status === 'suggested').map((l) => [l.question, l.answer]);
  assert.ok((await suggestions()).some(([q, a]) => q === 'unknown draw date' && a === 'Maybe Friday'));
  const faqs = async () => (await api('GET', '/faqs', { token })).body as any[];
  assert.ok(!(await faqs()).some((f) => /Maybe Friday|second line/.test(f.answer)), 'nothing is used without approval');

  await whatsapp('222222', 'unknown draw date', { from });
  await until(async () => (await db().collection('customer_interactions').countDocuments({ body: 'unknown draw date', jobState: 'done' })) === 2, 'the second question');
  await reply('The draw is on Friday.', true);
  const count = replies();
  await whatsapp('222222', 'Unknown draw date?', { from: '8801722222205' });
  assert.equal((await nextReply(count)).text, 'The draw is on Friday.');
  assert.ok(!(await suggestions()).some(([q]) => q === 'unknown draw date'));
});

test('Super Admin can move the last day without a payment', async () => {
  const gamma = await business('gamma', '676767');
  const id = (await adminBusiness('gamma'))._id;
  const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const move = (validUntil: string, token = admin) => api('PATCH', `/admin/businesses/${id}`, { token, body: { validUntil } });
  assert.equal((await move(day(60), gamma.token)).status, 403);
  assert.equal((await move(day(-3))).status, 400);
  assert.equal((await move(day(60))).status, 200);
  // The end of that day in Dhaka is 17:59:59 UTC.
  assert.equal((await adminBusiness('gamma')).validUntil, `${day(60)}T17:59:59.999Z`);
  assert.equal((await api('GET', '/billing', { token: gamma.token })).body.validUntil, `${day(60)}T17:59:59.999Z`);

  await api('PATCH', `/admin/businesses/${id}`, { token: admin, body: { billingStatus: 'inactive' } });
  assert.equal((await api('GET', '/billing', { token: gamma.token })).body.active, false);
  await move(day(30));
  assert.equal((await api('GET', '/billing', { token: gamma.token })).body.active, true);

  await api('PATCH', `/admin/businesses/${id}`, { token: admin, body: { billingStatus: 'paid' } });
  await db().collection('tenants').updateOne({ name: 'gamma' }, { $set: { paidUntil: new Date(Date.now() - 1000) } });
  assert.equal((await api('GET', '/billing', { token: gamma.token })).body.active, false, 'a paid period ends too');
  await move(day(30));
  assert.equal((await api('GET', '/billing', { token: gamma.token })).body.active, true);
  assert.equal((await api('POST', '/business/delete', { token: gamma.token, body: { password: 'a-long-password' } })).status, 204);
});

test('an invalid key hands over and alerts, without echoing the key', async () => {
  await api('PUT', '/ai-settings', { token: beta.token, body: { ...beta.settings, apiKey: 'bad-key-SECRET' } });
  await whatsapp('222222', 'price?', { from: '8801700000004' });
  const alert = await until(async () => (await overview(beta)).alerts[0], 'an alert');
  assert.match(alert.message, /rejected the API key/);
  const check = await api('POST', '/ai-settings/test', { token: beta.token });
  assert.equal(check.body.ok, false);
  assert.ok(!JSON.stringify([alert, check.body]).includes('SECRET'));
  await api('PUT', '/ai-settings', { token: beta.token, body: beta.settings });
});

test('a saved key is not sent to a changed base URL', async () => {
  const { apiKey, ...changed } = alpha.settings;
  await api('PUT', '/ai-settings', { token: alpha.token, body: { ...changed, baseUrl: `${changed.baseUrl}-elsewhere` } });
  assert.equal((await api('GET', '/ai-settings', { token: alpha.token })).body.maskedKey, null);
  await api('PUT', '/ai-settings', { token: alpha.token, body: alpha.settings });
});

test('no readable API key or channel token in the database', async () => {
  for (const { name } of await db().listCollections().toArray()) {
    const dump = JSON.stringify(await db().collection(name).find().toArray());
    assert.ok(!dump.includes('SECRET') && !dump.includes('token-111111'), name);
  }
});

test('the daily AI limit stops calls and hands over', async () => {
  await api('PUT', '/ai-settings', { token: beta.token, body: { ...beta.settings, dailyLimit: 0 } });
  const calls = aiCalls.length;
  await whatsapp('222222', 'something new', { from: '8801700000020' });
  await until(async () => (await overview(beta)).alerts.some((a) => a.code === 'ai_daily_limit'), 'the limit alert');
  assert.equal(aiCalls.length, calls);
  await api('PUT', '/ai-settings', { token: beta.token, body: beta.settings });
});

test('PDF and text uploads become knowledge', async () => {
  const stream = 'BT /F1 12 Tf 20 100 Td (Warranty lasts two years) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const upload = async (name: string, content: string) => {
    const form = new FormData();
    form.append('file', new Blob([content]), name);
    return api('POST', '/documents/upload', { token: alpha.token, raw: form });
  };
  assert.equal((await upload('warranty.pdf', pdf)).status, 201);
  assert.equal((await upload('নীতি.txt', 'ফেরত ৭ দিনের মধ্যে')).status, 201);
  assert.equal((await upload('virus.exe', 'x')).status, 400);
  const documents = (await api('GET', '/documents', { token: alpha.token })).body as any[];
  assert.ok(documents.some((d) => d.content.includes('Warranty lasts two years')));
  assert.ok(documents.some((d) => d.title === 'নীতি.txt'));
});

test('Super Admin sees private content only with approval, and every view is logged', async () => {
  const target = await adminBusiness('alpha');
  await api('POST', '/admin/access', { token: admin, body: { businessId: target._id, reason: 'support case' } });
  const [request] = (await api('GET', '/admin/access', { token: admin })).body;
  const path = `/admin/access/${request._id}/conversations`;
  assert.equal((await api('GET', path, { token: admin })).status, 403);
  assert.equal((await api('GET', '/conversations', { token: admin })).status, 403);
  await api('POST', `/access-requests/${request._id}/approve`, { token: alpha.token, body: { hours: 1 } });
  const list = await api('GET', path, { token: admin });
  assert.equal(list.status, 200);
  assert.ok(list.body.length > 0);
  const actions = ((await api('GET', '/audit', { token: alpha.token })).body as any[]).map((a) => a.action);
  assert.ok(actions.includes('access.viewed'));
  await api('POST', `/access-requests/${request._id}/revoke`, { token: alpha.token });
  assert.equal((await api('GET', path, { token: admin })).status, 403);
});

test('daily totals match the underlying logs', async () => {
  await pause();
  await api('POST', '/admin/analytics/refresh', { token: admin });
  const target = await adminBusiness('alpha');
  const stats = (await api('GET', `/admin/analytics/businesses/${target._id}`, { token: admin })).body;
  const count = (collection: string, filter: object) =>
    db().collection(collection).countDocuments({ tenantId: new mongoose.Types.ObjectId(target._id), ...filter });
  const log = 'customer_interactions';
  assert.equal(stats.totals.received, await count(log, { direction: 'in' }));
  assert.equal(stats.totals.aiReplies, await count(log, { source: 'ai', status: 'sent' }));
  assert.equal(stats.totals.cachedReplies, await count(log, { source: 'cache', status: 'sent' }));
  assert.equal(stats.totals.apiRequests, await count('ai_request_logs', {}));
  assert.ok(stats.totals.priceInquiries > 0 && stats.totals.inputTokens > 0);
  const platform = (await api('GET', '/admin/analytics', { token: admin })).body;
  assert.equal(platform.today.totalBusinesses, 2);
  assert.equal(platform.today.whatsappNumbers, 2);
  assert.ok(!JSON.stringify(platform).includes('price of widget'));
});

test('plans, subscriptions and plan limits', async () => {
  const plan = (await api('POST', '/admin/plans', { token: admin, body: { name: 'Starter', priceMonthly: 500, maxChannels: 1 } })).body;
  await api('POST', '/billing/request', { token: beta.token, body: { planId: plan._id, method: 'bKash', reference: 'TX1' } });
  const [payment] = (await api('GET', '/admin/payments', { token: admin })).body;
  assert.equal((await api('POST', `/admin/payments/${payment._id}/approve`, { token: admin })).status, 204);
  assert.equal((await api('GET', '/billing', { token: beta.token })).body.status, 'paid');
  assert.equal((await connect(beta.token, 'facebook', '444444')).status, 400);
  assert.equal((await api('GET', '/admin/analytics', { token: admin })).body.growth.conversionRate, 1);

  await api('POST', '/billing/cancel', { token: beta.token });
  const count = replies();
  await whatsapp('222222', 'price?', { from: '8801700000030' });
  await pause();
  assert.equal(replies(), count, 'no replies without a subscription');
});

test('suspending a business stops its replies and keeps its data', async () => {
  const target = await adminBusiness('alpha');
  assert.equal((await api('PATCH', `/admin/businesses/${target._id}`, { token: admin, body: { status: 'suspended' } })).status, 200);
  const count = replies();
  await whatsapp('111111', 'where are you', { from: '8801700000005' });
  await pause();
  assert.equal(replies(), count);
  assert.ok((await inbox(alpha)).length > 0);
});

test('a webhook must be signed with that business secret, and only reaches its own channels', async () => {
  const { path, secret } = hookOf(beta.token);
  assert.equal((await api('POST', path, { body: { object: 'page' } })).status, 403);
  assert.equal((await deliver(path, 'another-secret', { object: 'page' })).status, 403);
  const messages = () => db().collection('customer_interactions').countDocuments({ direction: 'in' });
  const before = await messages();
  // Beta signs correctly, but names Alpha's number.
  const forged = { object: 'whatsapp_business_account', entry: [{ changes: [{ value: {
    metadata: { phone_number_id: '111111' }, messages: [{ id: 'wamid.forged', from: '1', type: 'text', text: { body: 'hi' } }],
  } }] }] };
  assert.equal((await deliver(path, secret, forged)).status, 200);
  assert.equal(await messages(), before);
  const { verifyToken } = (await api('GET', '/meta-app', { token: beta.token })).body;
  const check = (token: string) => api('GET', `${path}?hub.mode=subscribe&hub.verify_token=${token}&hub.challenge=42`);
  assert.equal((await check(verifyToken)).body, 42);
  assert.equal((await check('wrong')).status, 403);
});

test('a business can export and then delete its data', async () => {
  const gamma = await business('gamma', '555555');
  const dump = JSON.stringify((await api('GET', '/business/export', { token: gamma.token })).body);
  assert.ok(dump.includes('gamma-widget'));
  assert.ok(!/sealed|passwordHash|SECRET/.test(dump));
  assert.equal((await api('POST', '/business/delete', { token: gamma.token, body: { password: 'wrong' } })).status, 400);
  assert.equal((await api('POST', '/business/delete', { token: gamma.token, body: { password: 'a-long-password' } })).status, 204);
  assert.equal((await api('GET', '/me', { token: gamma.token })).status, 401);
  assert.equal(await db().collection('products').countDocuments({ name: 'gamma-widget' }), 0);
});

test('changing the password signs out older sessions', async () => {
  const changed = await api('POST', '/auth/password', {
    token: beta.token, body: { currentPassword: 'a-long-password', newPassword: 'another-long-password' },
  });
  assert.equal(changed.status, 200);
  assert.equal((await api('GET', '/me', { token: beta.token })).status, 401);
  assert.equal((await api('GET', '/me', { token: changed.body.token })).status, 200);
});
