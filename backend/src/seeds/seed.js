/**
 * Seed script — run with: npm run seed
 * Creates an admin user with password 'admin123'
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/database');

async function seed() {
  try {
    console.log('🌱 Seeding database...');

    // Create admin user
    const password_hash = await bcrypt.hash('admin123', 10);
    await db.query(
      `INSERT INTO users (name, email, password_hash, role, phone)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE SET password_hash = $3`,
      ['Admin', 'admin@mirissa.lk', password_hash, 'admin', '+94771234567']
    );
    console.log('✅ Admin user created (admin@mirissa.lk / admin123)');

    // Create guest user
    const guestHash = await bcrypt.hash('guest123', 10);
    await db.query(
      `INSERT INTO users (name, email, password_hash, role, phone)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO NOTHING`,
      ['Test Guest', 'guest@test.com', guestHash, 'guest', '+94771234568']
    );
    console.log('✅ Guest user created (guest@test.com / guest123)');

    console.log('🌱 Seeding complete!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  }
}

seed();
