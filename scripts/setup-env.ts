// Creates .env, or adds the settings it is missing. Existing values are kept.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const hex = () => randomBytes(24).toString('hex');
const defaults: Record<string, string> = {
  MONGODB_URL: 'mongodb://127.0.0.1:27018/aiagent',
  JWT_SECRET: hex(),
  // Encrypts business API keys and channel tokens. Losing it makes them unreadable.
  MASTER_KEY: randomBytes(32).toString('base64'),
  PORT: '4000',
  META_GRAPH_URL: 'https://graph.facebook.com/v23.0',
  // The https address of the deployed site. Empty: "Connect with Facebook" is off.
  PUBLIC_URL: '',
  // The website reader (apps/reader). Empty: websites cannot be read.
  READER_URL: 'http://127.0.0.1:4200',
  TRIAL_DAYS: '14',
  ALLOW_PRIVATE_PROVIDER_URLS: 'false',
};
const obsolete = /^(DB_OWNER_PASSWORD|DB_APP_PASSWORD|DB_PLATFORM_PASSWORD|MIGRATION_DATABASE_URL|DATABASE_URL|PLATFORM_DATABASE_URL|META_APP_SECRET|META_VERIFY_TOKEN)=/;

const lines = existsSync('.env') ? readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => l && !obsolete.test(l)) : [];
const present = new Set(lines.map((l) => l.split('=')[0]));
for (const [key, value] of Object.entries(defaults)) if (!present.has(key)) lines.push(`${key}=${value}`);
writeFileSync('.env', `${lines.join('\n')}\n`);
console.log('.env is ready');
