/** A demo business with sample knowledge, created through the running API. Local use only. */
import { env } from '../core/config/env';

const base = `http://127.0.0.1:${env.port}/api`;
const account = { email: 'demo@example.com', password: 'demo-password-123' };

async function call(path: string, body: unknown, token?: string) {
  const response = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });
  return { ok: response.ok, status: response.status, data: (await response.json().catch(() => null)) as any };
}

async function main() {
  const created = await call('/auth/register', { ...account, businessName: 'Demo Shop', industry: 'Retail' });
  if (!created.ok) return console.log(created.status === 409 ? 'The demo business already exists' : `Failed: ${created.data?.message}`);
  const token = created.data.token;
  for (const product of [
    { name: 'Cotton Panjabi', price: 1450, description: 'White and navy, sizes M to XXL' },
    { name: 'Jamdani Saree', price: 4200, description: 'Handwoven' },
    { name: 'Leather Wallet', price: 850, available: false },
  ]) await call('/products', product, token);
  for (const faq of [
    { question: 'ডেলিভারি চার্জ কত?', answer: 'ঢাকার ভেতরে ৬০ টাকা, বাইরে ১২০ টাকা।', keywords: ['delivery charge', 'ডেলিভারি চার্জ'] },
    { question: 'Where is your shop?', answer: 'We are in Dhanmondi, Dhaka.', keywords: ['shop address'] },
  ]) await call('/faqs', faq, token);
  console.log(`Demo business ready: ${account.email} / ${account.password}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
