'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const admin = require('../src/controllers/adminBotController');
const { sequelize, Order } = require('../src/models');

const ADMIN = Number((process.env.ADMIN_IDS || '').split(',')[0]);
const STRANGER = 999000111;
let pass = 0, fail = 0;
const check = (n, c, e = '') => { if (c) { pass++; console.log('  ✅ ' + n + (e ? ' — ' + e : '')); } else { fail++; console.log('  ❌ ' + n + (e ? ' — ' + e : '')); } };

function makeCtx(userId, { match = null, isCallback = false } = {}) {
  const out = { replies: [], edits: [], alerts: [] };
  return { out, from: { id: userId }, state: { user: { language: 'uz' } }, match,
    callbackQuery: isCallback ? { message: { text: '' } } : undefined,
    reply: async (t, x) => out.replies.push({ text: t, extra: x }),
    editMessageText: async (t, x) => out.edits.push({ text: t, extra: x }),
    answerCbQuery: async (t, o) => out.alerts.push({ text: t, opts: o }) };
}
const keys = (x) => (x?.reply_markup?.inline_keyboard || []).flat().map((b) => b.callback_data);

(async () => {
  await sequelize.authenticate();

  // ── Huquq: begona odam admin paneliga umuman kira olmaydi ──
  console.log('── Huquq ajratilishi ──');
  let g = makeCtx(STRANGER);
  await admin.showMenu(g);
  check('Begona /admin → rad etiladi', /faqat administrator/i.test(g.out.replies[0]?.text || ''));
  check('Begonaga panel chizilmaydi', !g.out.replies[0]?.extra?.reply_markup);

  g = makeCtx(STRANGER, { match: [null, 'new', '0'], isCallback: true });
  await admin.showList(g);
  check('Begona ro\'yxatni ocholmaydi', g.out.edits.length === 0 && g.out.alerts.length === 1);

  g = makeCtx(STRANGER, { match: [null, '1', 'new', '0'], isCallback: true });
  await admin.showOrder(g);
  check('Begona kartani ocholmaydi', g.out.edits.length === 0);
  console.log('');

  // telegramId = null → mijozga HECH QANDAY xabar yuborilmaydi
  const temp = await Order.create({
    type: 'service', status: 'new', telegramId: null, language: 'uz',
    customerName: 'SINOV', customerPhone: '+90 500 000 00 00',
    items: [{ kind: 'service', id: 1, title: { uz: 'Sinov xizmati', ru: 'Тест' }, price: 1200, quantity: 1 }],
    totalPrice: 1200,
  });
  console.log('Vaqtinchalik buyurtma yaratildi: #' + temp.orderNumber + '\n');

  try {
    console.log('── Ro\'yxat ──');
    let c = makeCtx(ADMIN, { match: [null, 'new', '0'], isCallback: true });
    await admin.showList(c);
    const list = c.out.edits[0];
    const viewKeys = keys(list?.extra).filter((k) => /^adm:view:/.test(k));
    check('Buyurtma ro\'yxatda chiqdi', viewKeys.length >= 1, viewKeys.length + ' ta');
    check('Sahifa raqami bor', /\(1\/\d+\)/.test(list?.text || ''));

    console.log('\n── Karta ──');
    c = makeCtx(ADMIN, { match: [null, String(temp.id), 'new', '0'], isCallback: true });
    await admin.showOrder(c);
    const card = c.out.edits[0];
    check('Karta ochildi', /#\s*/.test(card?.text || '') && /SINOV/.test(card?.text || ''));
    check('Narx ko\'rinadi', /1[.,\s]?200/.test(card?.text || ''));
    const acts = keys(card?.extra).filter((k) => /^adm:set:/.test(k));
    check('"Yangi"dan 4 ta amal mumkin', acts.length === 4, acts.length + ' ta');

    console.log('\n── Holatni o\'zgartirish ──');
    c = makeCtx(ADMIN, { match: [null, 'confirmed', String(temp.id), 'new', '0'], isCallback: true });
    await admin.setStatus(c);
    let after = await Order.findByPk(temp.id);
    check('Holat "Tasdiqlandi" bo\'ldi', after.status === 'confirmed');
    const h1 = after.statusHistory || [];
    check('Tarixga yozildi', h1.length === 2 && h1[h1.length - 1].by === ADMIN, h1.length + ' yozuv');
    check('Karta yangilandi', /Tasdiqlandi/.test(c.out.edits[0]?.text || ''));

    c = makeCtx(ADMIN, { match: [null, 'done', String(temp.id), 'new', '0'], isCallback: true });
    await admin.setStatus(c);
    after = await Order.findByPk(temp.id);
    check('Holat "Bajarildi" bo\'ldi', after.status === 'done');
    check('Tarix uchta yozuv', (after.statusHistory || []).length === 3);

    console.log('\n── Hozirgi holat tugmasi yashirinmi ──');
    c = makeCtx(ADMIN, { match: [null, String(temp.id), 'new', '0'], isCallback: true });
    await admin.showOrder(c);
    const acts2 = keys(c.out.edits[0]?.extra).filter((k) => /^adm:set:/.test(k));
    check('"Bajarildi" tugmasi yo\'q', acts2.length === 3 && !acts2.some(k => k.includes(':done:')), acts2.length + ' ta');

    console.log('\n── Begona foydalanuvchi ──');
    c = makeCtx(STRANGER, { match: [null, 'cancelled', String(temp.id), 'new', '0'], isCallback: true });
    await admin.setStatus(c);
    after = await Order.findByPk(temp.id);
    check('Holatni o\'zgartirolmadi', after.status === 'done');
    check('Ogohlantirish chiqdi', /faqat administrator/i.test(c.out.alerts[0]?.text || ''));
  } finally {
    await Order.destroy({ where: { id: temp.id } });
    console.log('\nVaqtinchalik buyurtma o\'chirildi.');
  }

  console.log((fail === 0 ? '✅' : '❌') + ' Natija: ' + pass + ' o\'tdi, ' + fail + ' xato');
  await sequelize.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('XATO:', e.message); process.exit(1); });
