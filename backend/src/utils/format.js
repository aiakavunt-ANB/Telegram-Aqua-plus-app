'use strict';

/** Valyuta belgisi — .env dagi CURRENCY orqali o'zgartiriladi (default: TL) */
const CURRENCY = process.env.CURRENCY || 'TL';

const money = (n) => Number(n || 0).toLocaleString('tr-TR');

const priceText = (n, lang = 'uz') =>
  !n || n <= 0
    ? lang === 'ru'
      ? 'Договорная'
      : 'Kelishilgan holda'
    : `${money(n)} ${CURRENCY}`;

/** MarkdownV2 emas, oddiy Markdown uchun minimal himoya */
const esc = (s = '') => String(s).replace(/([*_`\[\]])/g, '\\$1');

const pick = (loc, lang = 'uz') => {
  if (!loc) return '';
  if (typeof loc === 'string') return loc;
  return loc[lang] || loc.uz || loc.ru || '';
};

module.exports = { money, priceText, esc, pick, CURRENCY };
