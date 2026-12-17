'use strict';
/**
 * Sinov uchun haqiqiy imzolangan initData yaratadi (faqat lokal sinov uchun).
 *   node scripts/make-initdata.cjs [telegramId] [first_name]
 * Natijani `Authorization: tma <...>` sarlavhasida ishlatish mumkin.
 *
 * MUHIM: bu yerda Telegram hujjatidagi qoida MUSTAQIL takrorlanadi,
 * serverning kodidan foydalanilmaydi. Aks holda serverda xato bo'lsa,
 * sinov ham xuddi shu xatoni takrorlab, "hammasi joyida" deb ko'rsatadi.
 *
 * Qoida: "hash" ni olib tashlang, qolgan HAMMA maydonni (signature ham)
 * kalit bo'yicha saralab, "kalit=qiymat" ko'rinishida \n bilan ulang.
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

// Haqiqiy Telegram yuboradigan maydonlar to'plami
const fields = {
  user: JSON.stringify({
    id,
    first_name: firstName,
    username: 'tester',
    language_code: 'uz',
    allows_write_to_pm: true,
    photo_url: 'https://t.me/i/userpic/320/test.svg',
  }),
  chat_instance: '-1234567890123456789',
  chat_type: 'private',
  auth_date: String(Math.floor(Date.now() / 1000)),
  query_id: 'AAE_test_query',
  signature: 'test_ed25519_signature_abc123',
};

const dataCheckString = Object.keys(fields)
  .sort()
  .map((k) => `${k}=${fields[k]}`)
  .join('\n');

const secret = crypto.createHmac('sha256', 'WebAppData').update(token).digest();
const hash = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');

const params = new URLSearchParams(fields);
params.append('hash', hash);

process.stdout.write(params.toString());
