'use strict';
const { Markup } = require('telegraf');
const { config } = require('../config/default');
const { t } = require('./i18n');

const isHttps = (url) => /^https:\/\//i.test(String(url || ''));

const languageKeyboard = () =>
  Markup.inlineKeyboard([
    [Markup.button.callback("🇺🇿 O'zbekcha", 'lang:uz'), Markup.button.callback('🇷🇺 Русский', 'lang:ru')],
  ]);

/**
 * Asosiy menyu (reply keyboard).
 * Mini App tugmasi faqat HTTPS manzilda ishlaydi — localhost da oddiy matn tugmasi bo'ladi,
 * bosilganda bot havolani yuboradi.
 */
const mainKeyboard = (lang) => {
  const openLabel = t(lang, 'openApp');
  const first = isHttps(config.miniAppUrl)
    ? [Markup.button.webApp(openLabel, config.miniAppUrl)]
    : [openLabel];

  return Markup.keyboard([
    first,
    [t(lang, 'myOrders'), t(lang, 'contact')],
    [t(lang, 'about'), t(lang, 'changeLanguage')],
  ]).resize();
};

/** Inline "Mini App'ni ochish" tugmasi (xabar ostida) */
const openAppInline = (lang) =>
  isHttps(config.miniAppUrl)
    ? Markup.inlineKeyboard([[Markup.button.webApp(t(lang, 'openApp'), config.miniAppUrl)]])
    : Markup.inlineKeyboard([[Markup.button.url(t(lang, 'openApp'), config.miniAppUrl)]]);

const phoneKeyboard = (lang) =>
  Markup.keyboard([[Markup.button.contactRequest(t(lang, 'sharePhone'))]]).resize().oneTime();

/** Admin uchun buyurtma ostidagi tezkor holat tugmalari */
const orderAdminKeyboard = (orderId) =>
  Markup.inlineKeyboard([
    [
      Markup.button.callback('✅ Qabul qilish', `ord:confirmed:${orderId}`),
      Markup.button.callback('🚚 Jarayonda', `ord:in_progress:${orderId}`),
    ],
    [
      Markup.button.callback('🏁 Bajarildi', `ord:done:${orderId}`),
      Markup.button.callback('❌ Bekor qilish', `ord:cancelled:${orderId}`),
    ],
  ]);

module.exports = { isHttps, languageKeyboard, mainKeyboard, openAppInline, phoneKeyboard, orderAdminKeyboard };
