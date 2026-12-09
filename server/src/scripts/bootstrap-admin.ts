import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import { User } from '../modules/auth/user.model.js';

async function bootstrapAdmin(): Promise<void> {
  const { BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_PASSWORD } = env;
  if (!BOOTSTRAP_ADMIN_EMAIL || !BOOTSTRAP_ADMIN_NAME || !BOOTSTRAP_ADMIN_PASSWORD) {
    throw new Error('Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_NAME, and BOOTSTRAP_ADMIN_PASSWORD in server/.env.');
  }

  await connectDatabase();
  const existingAdmin = await User.exists({ role: 'super_admin', isActive: true });
  if (existingAdmin) throw new Error('An active super admin already exists.');

  await User.create({
    fullName: BOOTSTRAP_ADMIN_NAME,
    email: BOOTSTRAP_ADMIN_EMAIL,
    passwordHash: await bcrypt.hash(BOOTSTRAP_ADMIN_PASSWORD, 12),
    role: 'super_admin',
    isActive: true,
    invitationStatus: 'accepted',
  });
  console.info(`Bootstrap super admin created for ${BOOTSTRAP_ADMIN_EMAIL}. Remove bootstrap values from server/.env.`);
}

bootstrapAdmin()
  .catch((error: unknown) => {
    console.error('Unable to bootstrap a super admin:', error);
    process.exitCode = 1;
  })
  .finally(async () => mongoose.disconnect());
