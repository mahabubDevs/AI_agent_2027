import mongoose from 'mongoose';
import { env } from '../core/config/env';
import { hashPassword } from '../core/security/crypto';
import { PlatformAdmin, PlatformAdminSchema } from '../modules/auth/user.schema';

// Usage: ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed:admin
async function main() {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  if (!email || !password || password.length < 12) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters)');
  await mongoose.connect(env.mongoUrl);
  const admins = mongoose.model(PlatformAdmin.name, PlatformAdminSchema);
  await admins.updateOne({ email: email.toLowerCase() }, { $set: { passwordHash: await hashPassword(password) } }, { upsert: true });
  await mongoose.disconnect();
  console.log('Super Admin saved');
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
