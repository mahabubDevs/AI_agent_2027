import { createCipheriv, createDecipheriv, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { env } from '../config/env';

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;

function masterKey(): Buffer {
  const key = Buffer.from(env.masterKey, 'base64');
  if (key.length !== 32) throw new Error('MASTER_KEY must be 32 bytes, base64 encoded');
  return key;
}

/** AES-256-GCM bound to the tenant: a ciphertext copied to another tenant will not open. */
export function seal(plain: string, tenantId: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', masterKey(), iv);
  cipher.setAAD(Buffer.from(tenantId));
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map((b) => b.toString('base64')).join('.');
}

export function open(sealed: string, tenantId: string): string {
  const [iv, tag, body] = sealed.split('.').map((p) => Buffer.from(p, 'base64'));
  const decipher = createDecipheriv('aes-256-gcm', masterKey(), iv, { authTagLength: 16 });
  decipher.setAAD(Buffer.from(tenantId));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('base64')}.${(await derive(password, salt, 64)).toString('base64')}`;
}

export async function checkPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split('.').map((p) => Buffer.from(p, 'base64'));
  return timingSafeEqual(hash, await derive(password, salt, hash.length));
}
