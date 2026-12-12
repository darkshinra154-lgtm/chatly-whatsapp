/**
 * Optional: creates demo accounts so you can try the app quickly.
 *   npm run seed                       → random password (printed once)
 *   npm run seed -- --password=MyPass123
 * No fake messages are created – chat with the accounts yourself.
 */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../config/db');
const { User } = require('../models');

const arg = process.argv.find((a) => a.startsWith('--password='));
const password = arg ? arg.split('=')[1] : `Demo${crypto.randomInt(100000, 999999)}`;

const demo = [
  { name: 'Ali Khan', username: 'ali', email: 'ali@example.com', phone: '+923001110001' },
  { name: 'Sara Ahmed', username: 'sara', email: 'sara@example.com', phone: '+923001110002' },
  { name: 'Usman Tariq', username: 'usman', email: 'usman@example.com', phone: '+923001110003' },
];

(async () => {
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password) || password.length < 8) {
    console.error('Password must be 8+ characters with letters and numbers');
    process.exit(1);
  }
  await connectDB();
  const hash = await bcrypt.hash(password, 12);
  for (const u of demo) {
    const exists = await User.exists({ $or: [{ email: u.email }, { username: u.username }, { phone: u.phone }] });
    if (exists) {
      console.log(`• ${u.email} already exists (password unchanged)`);
      continue;
    }
    await User.create({ ...u, passwordHash: hash });
    console.log(`✓ created ${u.email}`);
  }
  console.log(`\nLog in with any email above (or its phone number). Password for new accounts: ${password}\n`);
  await disconnectDB();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
