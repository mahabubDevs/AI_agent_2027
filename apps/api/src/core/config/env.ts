import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';

loadEnv({ path: resolve(__dirname, '../../../../../.env'), quiet: true });

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}. Run "npm run setup".`);
  return value;
}

export const env = {
  get mongoUrl() { return required('MONGODB_URL'); },
  get jwtSecret() { return required('JWT_SECRET'); },
  get masterKey() { return required('MASTER_KEY'); },
  get metaGraphUrl() { return required('META_GRAPH_URL'); },
  get port() { return Number(process.env.PORT ?? 4000); },
  /** The site's own address, such as https://example.com. Needed for "Connect with Facebook". */
  get publicUrl() { return process.env.PUBLIC_URL ? new URL(process.env.PUBLIC_URL).origin : null; },
  /** Where apps/reader listens: an http address or unix:/path. Empty: websites cannot be read. */
  get readerUrl() { return process.env.READER_URL ?? ''; },
  get trialDays() { return Number(process.env.TRIAL_DAYS ?? 14); },
  get allowPrivateProviderUrls() {
    return process.env.ALLOW_PRIVATE_PROVIDER_URLS === 'true' && process.env.NODE_ENV !== 'production';
  },
};
