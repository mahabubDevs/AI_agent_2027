import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
process.env.MASTER_KEY = randomBytes(32).toString('base64');
const { seal, open } = require('../dist/core/security/crypto.js');
const { isInternalAddress, postJson } = require('../dist/core/security/safe-request.js');
const { matchFaq } = require('../dist/modules/knowledge/text.js');
const { languageOf } = require('../dist/modules/knowledge/language.js');
const { windowOpen } = require('../dist/modules/conversations/windows.js');

test('a sealed key opens only for its own tenant', () => {
  const sealed = seal('sk-secret', 'tenant-a');
  assert.equal(open(sealed, 'tenant-a'), 'sk-secret');
  assert.throws(() => open(sealed, 'tenant-b'));
});

test('internal addresses are recognised', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.0.5', '169.254.169.254', '::1', 'fd00::1', '::ffff:127.0.0.1']) {
    assert.ok(isInternalAddress(ip), ip);
  }
  assert.ok(!isInternalAddress('93.184.216.34'));
});

test('custom URLs cannot reach the internal network', async () => {
  const options = { headers: {}, body: {}, timeoutMs: 3000, allowPrivate: false };
  for (const url of ['http://example.com', 'https://127.0.0.1/x', 'https://[::1]/x', 'https://localhost/x', 'https://2130706433/x']) {
    await assert.rejects(postJson(url, options), /public|HTTPS/i, url);
  }
});

test('the language of a message is recognised', () => {
  const cases: [string, string | null][] = [
    ['কুপন কত টাকা?', 'bangla'], ['coupon er দাম', 'bangla'], ['coupon koto taka', 'banglish'], ['kivabe register korbo', 'banglish'],
    ['How do I register?', 'english'], ['What is the price of a coupon', 'english'], ['Can I buy more than one coupon at a time?', 'english'], ['👍', null], ['1200', null],
  ];
  for (const [text, language] of cases) assert.equal(languageOf(text), language, text);
});

test('FAQ rules match Bangla and keyword phrases, not loose words', () => {
  const faqs = [{ question: 'দোকান কখন খোলে?', answer: 'A', keywords: ['delivery charge'] }];
  assert.ok(matchFaq('দোকান কখন খোলে', faqs));
  assert.ok(matchFaq('what is the delivery charge?', faqs));
  assert.equal(matchFaq('is delivery available', faqs), undefined);
});

test('reply windows: 24 hours for messages, 7 days for comments', () => {
  const now = Date.now(), hours = (n: number) => new Date(now - n * 3_600_000);
  assert.ok(windowOpen('whatsapp', hours(23), now));
  assert.ok(!windowOpen('messenger', hours(25), now));
  assert.ok(windowOpen('comment', hours(6 * 24), now));
  assert.ok(!windowOpen('comment', hours(8 * 24), now));
});
