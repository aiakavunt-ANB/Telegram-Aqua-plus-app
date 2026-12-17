'use strict';
/**
 * Holat o'zgarganda mijozga QANDAY xabar borishini tekshiradi.
 * Haqiqiy Telegram'ga hech narsa yuborilmaydi — bot soxta.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

// Botni almashtiramiz: yuborilgan xabarlarni to'playdi
const sent = [];
require.cache[require.resolve('../src/core/bot')] = {
  id: require.resolve('../src/core/bot'),
  loaded: true,
  exports: { getBot: () => ({ telegram: { sendMessage: async (chatId, text) => { sent.push({ chatId, text }); } } }) },
};

const notify = require('../src/services/notify');

let pass = 0, fail = 0;
const check = (name, ok, extra = '') => {
  console.log(`  ${ok ? '✅' : '❌'} ${name}${extra ? ' — ' + extra : ''}`);
  ok ? pass++ : fail++;
};

const order = (status, language = 'uz') => ({
  id: 1, orderNumber: 1031, status, language, telegramId: 705787771,
  type: 'service', totalPrice: 1200,
  customerName: 'Ali', customerPhone: '+90 500 111 22 33',
  customer: { name: 'Ali', phone: '+90 500 111 22 33', region: 'İstanbul',
    district: 'Kayaşehir', address: 'Mahalle 5, No 12', preferredDate: '2026-12-20',
    preferredTime: 'Ertalab 10:00', comment: 'Tezroq' },
  items: [{ kind: 'service', id: 1, title: { uz: 'Filtr almashtirish', ru: 'Замена' }, price: 1200, quantity: 1 }],
  createdAt: new Date().toISOString(),
});

(async () => {
  console.log('── Mijozga boradigan xabarlar (o\'zbekcha) ──');
  for (const [status, must] of [
    ['confirmed', 'qabul qilindi'],
    ['cancelled', 'rad etildi'],
    ['in_progress', 'bajarilmoqda'],
    ['done', 'bajarildi'],
  ]) {
    sent.length = 0;
    await notify.notifyCustomerStatus(order(status));
    const text = sent[0]?.text || '';
    check(`${status} → "${must}"`, text.toLowerCase().includes(must), text.split('\n')[0]);
  }

  console.log('\n── Rus tilida ──');
  for (const [status, must] of [['confirmed', 'принят'], ['cancelled', 'отклонён']]) {
    sent.length = 0;
    await notify.notifyCustomerStatus(order(status, 'ru'));
    check(`${status} → "${must}"`, (sent[0]?.text || '').toLowerCase().includes(must), (sent[0]?.text || '').split('\n')[0]);
  }

  console.log('\n── Telegramsiz mijoz (saytdan buyurtma) ──');
  sent.length = 0;
  await notify.notifyCustomerStatus({ ...order('confirmed'), telegramId: null });
  check('Xabar yuborilmaydi, xato ham chiqmaydi', sent.length === 0);

  console.log('\n── Adminga boradigan xabar ──');
  const msg = notify.buildOrderMessage(order('new'));
  check('Mijoz ismi bor', msg.includes('Ali'));
  check('Telefon bor', msg.includes('+90 500 111 22 33'));
  check('Shahar bor', msg.includes('İstanbul'));
  check('Mahalla bor', msg.includes('Kayaşehir'));
  check('Manzil bor', msg.includes('Mahalle 5, No 12'));
  check('Qulay vaqt bor', msg.includes('Ertalab 10:00'));
  check('Izoh bor', msg.includes('Tezroq'));
  check('Narx bor', /1[.,\s]?200/.test(msg));
  check('Buyurtma raqami bor', msg.includes('#1031'));

  console.log(`\n${fail ? '❌' : '✅'} Natija: ${pass} o'tdi, ${fail} xato`);
  process.exit(fail ? 1 : 0);
})();
