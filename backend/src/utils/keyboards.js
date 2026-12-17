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
const mainKeyboard = (lang, isAdmin = false) => {
  const openLabel = t(lang, 'openApp');
  const first = isHttps(config.miniAppUrl)
    ? [Markup.button.webApp(openLabel, config.miniAppUrl)]
    : [openLabel];

  const rows = [
    first,
    [t(lang, 'myOrders'), t(lang, 'contact')],
    [t(lang, 'about'), t(lang, 'changeLanguage')],
  ];

  /*
   * Admin tugmasi faqat egasiga ko'rinadi.
   * Ko'rinmasligi himoya EMAS — asl tekshiruv har bir amalda
   * Telegram ID bo'yicha serverda qilinadi.
   */
  if (isAdmin) rows.push([t(lang, 'adminPanel')]);

  return Markup.keyboard(rows).resize();
};

/** Inline "Mini App'ni ochish" tugmasi (xabar ostida) */
const openAppInline = (lang) =>
  isHttps(config.miniAppUrl)
    ? Markup.inlineKeyboard([[Markup.button.webApp(t(lang, 'openApp'), config.miniAppUrl)]])
    : Markup.inlineKeyboard([[Markup.button.url(t(lang, 'openApp'), config.miniAppUrl)]]);

const phoneKeyboard = (lang) =>
  Markup.keyboard([[Markup.button.contactRequest(t(lang, 'sharePhone'))]]).resize().oneTime();

/** Admin uchun buyurtma ostidagi tezkor holat tugmalari (yangi buyurtma xabarida) */
const orderAdminKeyboard = (orderId) =>
  Markup.inlineKeyboard([
    [
      Markup.button.callback('✅ Qabul qilish', 'ord:confirmed:' + orderId),
      Markup.button.callback('🚚 Jarayonda', 'ord:in_progress:' + orderId),
    ],
    [
      Markup.button.callback('🏁 Bajarildi', 'ord:done:' + orderId),
      Markup.button.callback('❌ Bekor qilish', 'ord:cancelled:' + orderId),
    ],
  ]);

/* ───────────────── Bot ichidagi admin paneli ───────────────── */

/** Admin bosh menyusi — har bir holat bo'yicha son bilan */
const adminMenuKeyboard = (lang, counts) =>
  Markup.inlineKeyboard([
    [
      Markup.button.callback('🆕 ' + t(lang, 'statuses.new') + ' (' + (counts.new || 0) + ')', 'adm:list:new:0'),
      Markup.button.callback('✅ ' + t(lang, 'statuses.confirmed') + ' (' + (counts.confirmed || 0) + ')', 'adm:list:confirmed:0'),
    ],
    [
      Markup.button.callback('🚚 ' + t(lang, 'statuses.in_progress') + ' (' + (counts.in_progress || 0) + ')', 'adm:list:in_progress:0'),
      Markup.button.callback('🏁 ' + t(lang, 'statuses.done') + ' (' + (counts.done || 0) + ')', 'adm:list:done:0'),
    ],
    [Markup.button.callback(t(lang, 'admAll'), 'adm:list:all:0')],
    [Markup.button.callback(t(lang, 'admRefresh'), 'adm:menu')],
  ]);

/**
 * Buyurtmalar ro'yxati: har bir buyurtma bitta tugma.
 * Tugma matnida raqam, summa va holat — adminga bir qarashda yetarli.
 */
const adminListKeyboard = (lang, rows, status, page, hasPrev, hasNext) => {
  const buttons = rows.map((r) => [
    Markup.button.callback(r.label, 'adm:view:' + r.id + ':' + status + ':' + page),
  ]);

  const nav = [];
  if (hasPrev) nav.push(Markup.button.callback('⬅️', 'adm:list:' + status + ':' + (page - 1)));
  if (hasNext) nav.push(Markup.button.callback('➡️', 'adm:list:' + status + ':' + (page + 1)));
  if (nav.length) buttons.push(nav);

  buttons.push([Markup.button.callback(t(lang, 'admBack'), 'adm:menu')]);
  return Markup.inlineKeyboard(buttons);
};

/**
 * Bitta buyurtma ustida amallar.
 * Hozirgi holat tugmasi ko'rsatilmaydi — uni qayta bosishdan ma'no yo'q.
 */
const adminOrderKeyboard = (lang, order, status, page) => {
  const pairs = [
    ['✅', 'confirmed'],
    ['🚚', 'in_progress'],
    ['🏁', 'done'],
    ['❌', 'cancelled'],
  ].filter(([, v]) => v !== order.status);

  const rows = [];
  for (let i = 0; i < pairs.length; i += 2) {
    rows.push(
      pairs.slice(i, i + 2).map(([emoji, value]) =>
        Markup.button.callback(
          emoji + ' ' + t(lang, 'statuses.' + value),
          'adm:set:' + value + ':' + order.id + ':' + status + ':' + page
        )
      )
    );
  }
  rows.push([Markup.button.callback(t(lang, 'admBackToList'), 'adm:list:' + status + ':' + page)]);
  return Markup.inlineKeyboard(rows);
};

module.exports = {
  isHttps,
  languageKeyboard,
  mainKeyboard,
  openAppInline,
  phoneKeyboard,
  orderAdminKeyboard,
  adminMenuKeyboard,
  adminListKeyboard,
  adminOrderKeyboard,
};
