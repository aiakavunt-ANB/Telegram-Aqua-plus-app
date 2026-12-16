'use strict';
const { getBot } = require('../core/bot');
const { config } = require('../config/default');
const logger = require('../utils/logger');
const { priceText, esc, pick } = require('../utils/format');
const { orderAdminKeyboard } = require('../utils/keyboards');
const { t } = require('../utils/i18n');

const TYPE_LABEL = {
  product: '🛒 Mahsulot buyurtmasi',
  service: '🔧 Xizmat buyurtmasi',
  consultation: '💬 Bepul konsultatsiya',
};

const plain = (order) => (typeof order.toJSON === 'function' ? order.toJSON() : order);

/** Adminlarga yuboriladigan buyurtma matni */
function buildOrderMessage(orderLike) {
  const o = plain(orderLike);
  const c = o.customer || {};
  const lines = [
    `*${TYPE_LABEL[o.type] || 'Buyurtma'} — #${o.orderNumber}*`,
    '',
    `👤 *Mijoz:* ${esc(c.name)}`,
    `📞 *Telefon:* ${esc(c.phone)}`,
  ];

  if (c.region) lines.push(`🏙 *Shahar/viloyat:* ${esc(c.region)}`);
  if (c.district) lines.push(`📍 *Tuman:* ${esc(c.district)}`);
  if (c.address) lines.push(`🏠 *Manzil:* ${esc(c.address)}`);
  if (c.preferredDate || c.preferredTime) {
    lines.push(`🗓 *Qulay vaqt:* ${esc([c.preferredDate, c.preferredTime].filter(Boolean).join(', '))}`);
  }
  if (c.comment) lines.push(`💬 *Izoh:* ${esc(c.comment)}`);

  if (o.items?.length) {
    lines.push('', '*Tarkibi:*');
    o.items.forEach((it, i) => {
      const qty = it.quantity > 1 ? ` × ${it.quantity}` : '';
      lines.push(`${i + 1}. ${esc(pick(it.title, 'uz'))}${qty} — ${priceText(it.price * (it.quantity || 1))}`);
    });
    if (o.totalPrice > 0) lines.push('', `💰 *Jami:* ${priceText(o.totalPrice)}`);
  }

  const tgUser = o.telegramId ? `[${o.telegramId}](tg://user?id=${o.telegramId})` : '—';
  lines.push('', `🆔 Telegram: ${tgUser}`, `🌐 Til: ${o.language === 'ru' ? 'Русский' : "O'zbekcha"}`);
  lines.push(`🕒 ${new Date(o.createdAt || Date.now()).toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent' })}`);

  return lines.join('\n');
}

/** Buyurtma haqida adminlarga xabar */
async function notifyAdminsAboutOrder(orderLike) {
  const b = getBot();
  if (!b) return { sent: 0 };

  const o = plain(orderLike);
  const text = buildOrderMessage(o);
  const extra = { parse_mode: 'Markdown', ...orderAdminKeyboard(o.id) };

  const targets = config.telegram.ordersChatId ? [config.telegram.ordersChatId] : config.telegram.adminIds;

  let sent = 0;
  for (const chatId of targets) {
    try {
      // eslint-disable-next-line no-await-in-loop
      await b.telegram.sendMessage(chatId, text, extra);
      sent += 1;
    } catch (e) {
      logger.error(`Adminga xabar yuborilmadi (${chatId}):`, e?.message);
    }
  }
  return { sent };
}

/**
 * Buyurtma YUBORILGANDA mijozga tasdiq.
 * "Qabul qilindi" emas — uni admin tugmani bosganda yuboramiz.
 */
async function notifyCustomerOrderReceived(orderLike) {
  const b = getBot();
  const o = plain(orderLike);
  if (!b || !o.telegramId) return;
  try {
    await b.telegram.sendMessage(o.telegramId, t(o.language || 'uz', 'orderReceived', o.orderNumber), {
      parse_mode: 'Markdown',
    });
  } catch (e) {
    logger.debug('Mijozga xabar yuborilmadi:', e?.message);
  }
}

/** Admin QABUL QILGANDA mijozga avtomatik xabar */
async function notifyCustomerOrderAccepted(orderLike) {
  const b = getBot();
  const o = plain(orderLike);
  if (!b || !o.telegramId) return;
  try {
    await b.telegram.sendMessage(o.telegramId, t(o.language || 'uz', 'orderAccepted', o.orderNumber), {
      parse_mode: 'Markdown',
    });
  } catch (e) {
    logger.debug('Mijozga xabar yuborilmadi:', e?.message);
  }
}

/** Holat o'zgarganda mijozga xabar */
async function notifyCustomerStatus(orderLike) {
  const b = getBot();
  const o = plain(orderLike);
  if (!b || !o.telegramId) return;
  const lang = o.language || 'uz';
  try {
    await b.telegram.sendMessage(
      o.telegramId,
      t(lang, 'orderStatusChanged', o.orderNumber, t(lang, `statuses.${o.status}`)),
      { parse_mode: 'Markdown' }
    );
  } catch (e) {
    logger.debug('Holat xabari yuborilmadi:', e?.message);
  }
}

module.exports = {
  buildOrderMessage,
  notifyAdminsAboutOrder,
  notifyCustomerOrderReceived,
  notifyCustomerOrderAccepted,
  notifyCustomerStatus,
};
