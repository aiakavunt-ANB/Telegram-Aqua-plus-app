'use strict';
const { Op } = require('sequelize');
const { Order } = require('../models');
const { ORDER_STATUSES } = require('../models/Order');
const { isAdminId } = require('../services/telegramAuth');
const {
  buildOrderMessage,
  notifyCustomerOrderAccepted,
  notifyCustomerStatus,
} = require('../services/notify');
const { adminMenuKeyboard, adminListKeyboard, adminOrderKeyboard } = require('../utils/keyboards');
const { priceText } = require('../utils/format');
const { t } = require('../utils/i18n');
const logger = require('../utils/logger');

/* Bir sahifada nechta buyurtma — Telegram tugmalari siqilib ketmasligi uchun */
const PAGE_SIZE = 6;

/**
 * Har bir admin amalidan OLDIN huquq tekshiriladi.
 *
 * Tugmaning ko'rinmasligiga ishonmaymiz: callback ma'lumotini istalgan
 * odam qo'lda yuborishi mumkin. Shuning uchun ruxsat Telegram ID bo'yicha
 * aynan shu yerda, har safar tekshiriladi.
 */
async function ensureAdmin(ctx) {
  if (isAdminId(ctx.from?.id)) return true;
  const lang = ctx.state?.user?.language || 'uz';
  if (ctx.callbackQuery) await ctx.answerCbQuery(t(lang, 'admDenied'), { show_alert: true });
  else await ctx.reply(t(lang, 'admDenied'));
  return false;
}

/** Buyruqdan kelgan bo'lsa yangi xabar, tugmadan kelgan bo'lsa o'rnida yangilash */
async function render(ctx, text, keyboard) {
  const extra = { parse_mode: 'Markdown', ...keyboard };
  if (!ctx.callbackQuery) return ctx.reply(text, extra);
  try {
    return await ctx.editMessageText(text, extra);
  } catch (e) {
    // "message is not modified" — foydalanuvchi o'sha tugmani qayta bosgan
    if (/not modified/i.test(e?.message || '')) return null;
    logger.debug('editMessageText:', e?.message);
    return ctx.reply(text, extra);
  }
}

/* ───────────────────────── Bosh menyu ───────────────────────── */

async function showMenu(ctx) {
  if (!(await ensureAdmin(ctx))) return;
  const lang = ctx.state.user.language || 'uz';

  const grouped = await Order.findAll({
    attributes: ['status', [Order.sequelize.fn('COUNT', Order.sequelize.col('id')), 'n']],
    group: ['status'],
    raw: true,
  });
  const counts = grouped.reduce((acc, r) => ((acc[r.status] = Number(r.n)), acc), {});
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  // Bajarilgan buyurtmalar summasi — haqiqiy tushum
  const earned = await Order.sum('totalPrice', { where: { status: 'done' } });

  const lines = [
    t(lang, 'admTitle'),
    '',
    t(lang, 'admTotal', total),
    t(lang, 'admEarned', priceText(Number(earned) || 0, lang)),
    '',
    t(lang, 'admPickStatus'),
  ];

  await render(ctx, lines.join('\n'), adminMenuKeyboard(lang, counts));
  if (ctx.callbackQuery) await ctx.answerCbQuery().catch(() => {});
}

/* ───────────────────────── Ro'yxat ───────────────────────── */

async function showList(ctx) {
  if (!(await ensureAdmin(ctx))) return;
  const lang = ctx.state.user.language || 'uz';
  const status = ctx.match[1];
  const page = Math.max(0, Number(ctx.match[2]) || 0);

  const where = status === 'all' ? {} : { status };
  const { count, rows } = await Order.findAndCountAll({
    where,
    order: [['createdAt', 'DESC']],
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });

  const title =
    status === 'all' ? t(lang, 'admAll') : t(lang, 'statuses.' + status) + ' — ' + t(lang, 'admOrders');

  if (!count) {
    await render(ctx, title + '\n\n' + t(lang, 'admEmpty'), adminListKeyboard(lang, [], status, 0, false, false));
    if (ctx.callbackQuery) await ctx.answerCbQuery().catch(() => {});
    return;
  }

  const pages = Math.ceil(count / PAGE_SIZE);
  const buttons = rows.map((row) => {
    const o = row.toJSON();
    const money = o.totalPrice > 0 ? ' · ' + priceText(o.totalPrice, lang) : '';
    return { id: o.id, label: '#' + o.orderNumber + money + ' · ' + t(lang, 'statuses.' + o.status) };
  });

  const header = title + '  (' + (page + 1) + '/' + pages + ')';
  await render(
    ctx,
    header + '\n\n' + t(lang, 'admPickOrder'),
    adminListKeyboard(lang, buttons, status, page, page > 0, page + 1 < pages)
  );
  if (ctx.callbackQuery) await ctx.answerCbQuery().catch(() => {});
}

/* ───────────────────────── Bitta buyurtma ───────────────────────── */

async function showOrder(ctx) {
  if (!(await ensureAdmin(ctx))) return;
  const lang = ctx.state.user.language || 'uz';
  const [, id, status, page] = ctx.match;

  const order = await Order.findByPk(Number(id));
  if (!order) {
    await ctx.answerCbQuery(t(lang, 'admNotFound'), { show_alert: true });
    return;
  }

  const o = order.toJSON();
  const text = buildOrderMessage(o) + '\n\n🏷 *' + t(lang, 'admStatus') + ':* ' + t(lang, 'statuses.' + o.status);

  await render(ctx, text, adminOrderKeyboard(lang, o, status, Number(page) || 0));
  await ctx.answerCbQuery().catch(() => {});
}

/* ───────────────────────── Holatni o'zgartirish ───────────────────────── */

async function setStatus(ctx) {
  if (!(await ensureAdmin(ctx))) return;
  const lang = ctx.state.user.language || 'uz';
  const [, status, id, from, page] = ctx.match;

  if (!ORDER_STATUSES.includes(status)) {
    await ctx.answerCbQuery(t(lang, 'admBadStatus'));
    return;
  }

  const order = await Order.findByPk(Number(id));
  if (!order) {
    await ctx.answerCbQuery(t(lang, 'admNotFound'), { show_alert: true });
    return;
  }

  if (order.status !== status) {
    await order.update({
      status,
      statusHistory: [
        ...(order.statusHistory || []),
        { status, at: new Date().toISOString(), by: Number(ctx.from.id) },
      ],
    });

    /*
     * Mijozga avtomatik xabar.
     * "Qabul qilindi" alohida matn — mijoz uchun eng muhim xabar shu.
     * Xabar yetib bormasa (mijoz botni bloklagan bo'lsa) amal baribir bajariladi.
     */
    if (status === 'confirmed') await notifyCustomerOrderAccepted(order).catch(() => {});
    else await notifyCustomerStatus(order).catch(() => {});
  }

  await ctx.answerCbQuery('✅ ' + t(lang, 'statuses.' + status));

  // Kartani joyida yangilaymiz — admin ro'yxatni yo'qotmaydi
  const fresh = (await Order.findByPk(Number(id))).toJSON();
  const text =
    buildOrderMessage(fresh) + '\n\n🏷 *' + t(lang, 'admStatus') + ':* ' + t(lang, 'statuses.' + fresh.status);
  await render(ctx, text, adminOrderKeyboard(lang, fresh, from, Number(page) || 0));
}

module.exports = { showMenu, showList, showOrder, setStatus, ensureAdmin };
