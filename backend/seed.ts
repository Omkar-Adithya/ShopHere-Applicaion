import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDatabase } from './config/db.js';
import { repository } from './services/repository.js';

async function runSeed() {
  const { mode } = await connectDatabase();
  console.log(`Connected via ${mode}`);

  await repository.ensureSeeded();
  console.log('Seeded categories and sample catalog products.');

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();

  if (adminEmail && adminPassword) {
    if (adminPassword.length < 8) {
      console.error('ADMIN_PASSWORD must be at least 8 characters long.');
      process.exit(1);
    }
    const existing = await repository.findUserByEmail(adminEmail);
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    if (!existing) {
      await repository.createUser({
        name: 'Store Administrator',
        email: adminEmail,
        password: passwordHash,
        role: 'admin',
      });
      console.log(`Admin account created for ${adminEmail}.`);
    } else {
      await repository.updateUser(existing._id, {
        role: 'admin',
        password: passwordHash,
      });
      console.log(`Admin account updated for ${adminEmail}.`);
    }
  } else {
    console.log(
      'ADMIN_EMAIL/ADMIN_PASSWORD not set. Use the first-run Admin Setup form at /admin to claim your administrator account.'
    );
  }

  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
