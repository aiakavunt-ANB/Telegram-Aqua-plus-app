'use strict';
const { Order } = require('../models');
const { ORDER_STATUSES } = require('../models/Order');
const { t } = require('../utils/i18n');
const { priceText, pick, esc } = require('../utils/format');
const {
  notifyAdminsAboutOrder,
  notifyCustomerOrderReceived,
  notifyCustomerOrderAccepted,
  notifyCustomerStatus,
} = require('../services/notify');
const { isAdminId } = require('../services/telegramAuth');
const { openAppInline } = require('../utils/keyboards');
const { Markup } = require('telegraf');
const { createOrder } = require('../services/orderService');
const logger = require('../utils/logger');

/**
 * Mini App'dan Telegram.WebApp.sendData() orqali kelgan buyurtma.
 * (Asosiy yo'l — HTTP API; bu zaxira kanal.)
 */
async function onWebAppData(ctx) {
  const lang = ctx.state.user.language || 'uz';
  let payload;
  try {
    payload = JSON.parse(ctx.message.web_app_data.data);
  } catch {
    await ctx.reply(lang === 'ru' ? 'Не удалось прочитать данные заказа.' : "Buyurtma ma'lumotini o'qib bo'lmadi.");
    return;
  }

  try {
    const order = await createOrder({ ...payload, telegramId: ctx.from.id, language: lang });
    await notifyAdminsAboutOrder(order);
    await notifyCustomerOrderReceived(order);
  } catch (e) {
    logger.error('web_app_data buyurtmasi:', e.message);
    const detail = e.issues?.map((i) => i.message).join(', ');
    await ctx.reply(
      (lang === 'ru' ? '❌ Не удалось оформить заказ.' : "❌ Buyurtmani rasmiylashtirib bo'lmadi.") +
        (detail ? `\n${detail}` : '')
    );
  }
}

/* Holatni bir qarashda ko'rsatadigan belgilar */
const STATUS_ICON = {
  new: '🆕',
  confirmed: '✅',
  in_progress: '🚚',
  done: '🏁',
  cancelled: '❌',
};

/** "Buyurtmalarim" — mijoz o'z buyurtmalari holatini kuzatadi */
async function onMyOrders(ctx) {
  const lang = ctx.state.user.language || 'uz';
  const rows = await Order.findAll({
    where: { telegramId: ctx.from.id },
    order: [['createdAt', 'DESC']],
    limit: 10,
  });

  if (!rows.length) {
    await ctx.reply(t(lang, 'noOrders'), openAppInline(lang));
    return;
  }

  const blocks = rows.map((row) => {
    const o = row.toJSON();
    const items = (o.items || []).map(
      (i) => `   • ${esc(pick(i.title, lang))}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`
    );
    return [
      `${STATUS_ICON[o.status] || ''} *#${o.orderNumber}* — ${t(lang, `statuses.${o.status}`)}`,
      ...items,
      o.totalPrice > 0 ? `   💰 ${priceText(o.totalPrice, lang)}` : '',
      `   🕒 ${new Date(o.createdAt).toLocaleDateString('ru-RU')}`,
    ]
      .filter(Boolean)
      .join('\n');
  });

  /*
   * Yangilash tugmasi — mijoz holat o'zgarganini o'zi tekshira oladi.
   * Admin holatni o'zgartirganda xabar ham boradi, lekin mijoz
   * xohlagan payt qaytadan ko'rishi mumkin.
   */
  await ctx.reply(`${t(lang, 'ordersTitle')}\n\n${blocks.join('\n\n')}`, {
    parse_mode: 'Markdown',
    ...Markup.inlineKeyboard([[Markup.button.callback(t(lang, 'admRefresh'), 'my:refresh')]]),
  });
}

/** "Yangilash" tugmasi — ro'yxatni o'sha xabarning o'zida yangilaydi */
async function onMyOrdersRefresh(ctx) {
  const lang = ctx.state.user.language || 'uz';
  const rows = await Order.findAll({
    where: { telegramId: ctx.from.id },
    order: [['createdAt', 'DESC']],
    limit: 10,
  });

  if (!rows.length) {
    await ctx.answerCbQuery(t(lang, 'noOrders'));
    return;
  }

  const blocks = rows.map((row) => {
    const o = row.toJSON();
    const items = (o.items || []).map(
      (i) => `   • ${esc(pick(i.title, lang))}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`
    );
    return [
      `${STATUS_ICON[o.status] || ''} *#${o.orderNumber}* — ${t(lang, `statuses.${o.status}`)}`,
      ...items,
      o.totalPrice > 0 ? `   💰 ${priceText(o.totalPrice, lang)}` : '',
      `   🕒 ${new Date(o.createdAt).toLocaleDateString('ru-RU')}`,
    ]
      .filter(Boolean)
      .join('\n');
  });

  try {
    await ctx.editMessageText(`${t(lang, 'ordersTitle')}\n\n${blocks.join('\n\n')}`, {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([[Markup.button.callback(t(lang, 'admRefresh'), 'my:refresh')]]),
    });
  } catch (e) {
    if (!/not modified/i.test(e?.message || '')) logger.debug('my:refresh:', e?.message);
  }
  await ctx.answerCbQuery().catch(() => {});
}

/** Admin inline tugmasi: ord:<status>:<orderId> */
async function onOrderStatusButton(ctx) {
  if (!isAdminId(ctx.from.id)) {
    await ctx.answerCbQuery("Ruxsat yo'q", { show_alert: true });
    return;
  }

  const [, status, orderId] = ctx.match;
  if (!ORDER_STATUSES.includes(status)) {
    await ctx.answerCbQuery("Noto'g'ri holat");
    return;
  }

  const order = await Order.findByPk(Number(orderId));
  if (!order) {
    await ctx.answerCbQuery('Buyurtma topilmadi', { show_alert: true });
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
    // Admin QABUL QILGANDA mijozga "Buyurtmangiz qabul qilindi" ketadi,
    // boshqa holatlarda esa oddiy holat xabari.
    if (status === 'confirmed') {
      await notifyCustomerOrderAccepted(order).catch(() => {});
    } else {
      await notifyCustomerStatus(order).catch(() => {});
    }
  }

  await ctx.answerCbQuery(`✅ ${t('uz', `statuses.${status}`)}`);
  try {
    const base = (ctx.callbackQuery.message.text || '').replace(/\n\n🏷 Holat:.*$/s, '');
    await ctx.editMessageText(`${base}\n\n🏷 Holat: ${t('uz', `statuses.${status}`)}`, {
      parse_mode: 'Markdown',
      reply_markup: ctx.callbackQuery.message.reply_markup,
    });
  } catch (e) {
    logger.debug('editMessageText:', e?.message);
  }
}

module.exports = { onWebAppData, onMyOrders, onMyOrdersRefresh, onOrderStatusButton };
