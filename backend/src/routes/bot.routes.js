'use strict';
const { attachBotUser } = require('../middlewares/auth.middleware');
const start = require('../controllers/startController');
const cart = require('../controllers/cartController');
const { t } = require('../utils/i18n');
const { config } = require('../config/default');
const logger = require('../utils/logger');

/** Matn tugmasi ikkala tilda ham mos kelishi uchun */
const matchesButton = (text, key) =>
  [t('uz', key), t('ru', key)].some((label) => label && text === label);

function registerBotHandlers(bot) {
  if (!bot) return;

  bot.use(attachBotUser);

  // ── Buyruqlar ──
  bot.start(start.onStart);
  bot.command('menu', (ctx) => start.sendWelcome(ctx, ctx.state.user.language || 'uz'));
  bot.command('lang', start.onChangeLanguage);
  bot.command('help', (ctx) =>
    ctx.reply(
      ctx.state.user.language === 'ru'
        ? '/start — начать\n/menu — меню\n/lang — сменить язык\n/orders — мои заказы'
        : '/start — boshlash\n/menu — menyu\n/lang — tilni almashtirish\n/orders — buyurtmalarim'
    )
  );
  bot.command('orders', cart.onMyOrders);
  bot.command('id', (ctx) => ctx.reply(`Telegram ID: \`${ctx.from.id}\``, { parse_mode: 'Markdown' }));

  // ── Inline tugmalar ──
  bot.action(/^lang:(uz|ru)$/, start.onLanguageSelect);
  bot.action(/^ord:([a-z_]+):(\d+)$/i, cart.onOrderStatusButton);

  // ── Kontakt ──
  bot.on('contact', start.onContact);

  // ── Mini App'dan kelgan ma'lumot ──
  bot.on('web_app_data', cart.onWebAppData);

  // ── Matnli tugmalar ──
  bot.on('text', async (ctx, next) => {
    const text = (ctx.message.text || '').trim();
    const lang = ctx.state.user.language || 'uz';

    if (matchesButton(text, 'changeLanguage')) return start.onChangeLanguage(ctx);
    if (matchesButton(text, 'contact')) return start.onContactInfo(ctx);
    if (matchesButton(text, 'about')) return start.onAbout(ctx);
    if (matchesButton(text, 'myOrders')) return cart.onMyOrders(ctx);
    if (matchesButton(text, 'openApp')) {
      return ctx.reply(
        lang === 'ru' ? `Откройте каталог: ${config.miniAppUrl}` : `Katalogni oching: ${config.miniAppUrl}`
      );
    }
    if (text.startsWith('/')) return ctx.reply(t(lang, 'helpUnknown'));
    return next();
  });

  // ── Qolgan hamma narsa ──
  bot.on('message', (ctx) => {
    const lang = ctx.state.user?.language || 'uz';
    return ctx.reply(t(lang, 'helpUnknown'));
  });

  logger.info('Bot handlerlari ro\'yxatdan o\'tdi');
}

module.exports = { registerBotHandlers };
