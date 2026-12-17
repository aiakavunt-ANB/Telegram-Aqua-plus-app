'use strict';
const { Setting } = require('../models');
const { t } = require('../utils/i18n');
const { languageKeyboard, mainKeyboard, phoneKeyboard, openAppInline, isHttps } = require('../utils/keyboards');
const { config } = require('../config/default');
const { isAdminId } = require('../services/telegramAuth');
const { pick } = require('../utils/format');
const logger = require('../utils/logger');

/** /start — til tanlanmagan bo'lsa til so'raladi, aks holda salomlashadi */
async function onStart(ctx) {
  const user = ctx.state.user;
  if (!user.language) {
    await ctx.reply(t('uz', 'chooseLanguage'), languageKeyboard());
    return;
  }
  await sendWelcome(ctx, user.language);
}

async function sendWelcome(ctx, lang) {
  const name = ctx.from?.first_name || '';
  await ctx.reply(t(lang, 'welcome', name), {
    parse_mode: 'Markdown',
    ...mainKeyboard(lang, isAdminId(ctx.from?.id)),
  });

  if (!isHttps(config.miniAppUrl)) {
    await ctx.reply(
      lang === 'ru'
        ? `⚠️ Mini App открывается только по HTTPS. Текущий адрес: ${config.miniAppUrl}`
        : `⚠️ Mini App faqat HTTPS orqali ochiladi. Hozirgi manzil: ${config.miniAppUrl}`
    );
  }

  if (!ctx.state.user.phone) {
    await ctx.reply(t(lang, 'askPhone'), phoneKeyboard(lang));
  }
}

/** Til tanlash tugmasi: lang:uz / lang:ru */
async function onLanguageSelect(ctx) {
  const lang = ctx.match?.[1] === 'ru' ? 'ru' : 'uz';
  await ctx.state.user.update({ language: lang });

  try {
    await ctx.answerCbQuery(t(lang, 'languageSet'));
    await ctx.editMessageReplyMarkup(undefined);
  } catch (e) {
    logger.debug('answerCbQuery:', e?.message);
  }
  await sendWelcome(ctx, lang);
}

async function onChangeLanguage(ctx) {
  await ctx.reply(t('uz', 'chooseLanguage'), languageKeyboard());
}

/** Telefon raqamini qabul qilish */
async function onContact(ctx) {
  const lang = ctx.state.user.language || 'uz';
  const contact = ctx.message?.contact;
  if (!contact?.phone_number) return;

  if (contact.user_id && Number(contact.user_id) !== Number(ctx.from.id)) {
    await ctx.reply(lang === 'ru' ? 'Отправьте, пожалуйста, свой номер.' : "Iltimos, o'z raqamingizni yuboring.");
    return;
  }

  await ctx.state.user.update({ phone: contact.phone_number });
  await ctx.reply(t(lang, 'phoneSaved'), mainKeyboard(lang));
}

/** Aloqa ma'lumotlari — admin paneldagi sozlamalardan olinadi */
async function onContactInfo(ctx) {
  const lang = ctx.state.user.language || 'uz';
  const s = await Setting.getMap();
  await ctx.reply(
    t(lang, 'contactInfo', {
      telegram: s['contacts.telegram'] || '@NBM82',
      address: pick(s['contacts.address'], lang) || (lang === 'ru' ? 'Ташкент' : 'Toshkent'),
      workHours: pick(s['contacts.workHours'], lang) || '09:00 — 19:00',
    }),
    { parse_mode: 'Markdown', ...openAppInline(lang) }
  );
}

/** Biz haqimizda */
async function onAbout(ctx) {
  const lang = ctx.state.user.language || 'uz';
  const s = await Setting.getMap();
  const text =
    pick(s['about.text'], lang) ||
    (lang === 'ru'
      ? '*Aqua Plus* — продажа, установка и обслуживание систем очистки воды.'
      : "*Aqua Plus* — suv tozalash tizimlarini sotish, o'rnatish va texnik xizmat ko'rsatish.");
  await ctx.reply(text, { parse_mode: 'Markdown', ...openAppInline(lang) });
}

module.exports = { onStart, sendWelcome, onLanguageSelect, onChangeLanguage, onContact, onContactInfo, onAbout };
