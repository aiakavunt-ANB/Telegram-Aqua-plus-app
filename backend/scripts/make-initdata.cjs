'use strict';
/**
 * Test uchun haqiqiy imzolangan initData yaratadi (faqat lokal sinov uchun).
 *   node scripts/make-initdata.cjs [telegramId] [first_name]
 * Natijani `Authorization: tma <...>` sarlavhasida ishlatish mumkin.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const crypto = require('crypto');

const token = process.env.BOT_TOKEN;
if (!token) {
  console.error('BOT_TOKEN topilmadi (.env)');
  process.exit(1);
}

const id = Number(process.argv[2] || process.env.ADMIN_IDS.split(',')[0]);
const firstName = process.argv[3] || 'Test';

const params = new URLSearchParams({
  user: JSON.stringify({ id, first_name: firstName, username: 'tester', language_code: 'uz' }),
  auth_date: String(Math.floor(Date.now() / 1000)),
  query_id: 'AAE_test_query',
});

const dataCheckString = [...params.entries()]
  .map(([k, v]) => `${k}=${v}`)
  .sort()
  .join('\n');

const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
const hash = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
params.append('hash', hash);

process.stdout.write(params.toString());
