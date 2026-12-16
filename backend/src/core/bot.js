'use strict';
const { Telegraf } = require('telegraf');
const { config } = require('../config/default');
const logger = require('../utils/logger');

let bot = null;

/** Yagona bot instansiyasi */
function getBot() {
  if (bot) return bot;
  if (!config.telegram.token) {
    logger.warn('BOT_TOKEN yo\'q — bot ishga tushmaydi, faqat API ishlaydi.');
    return null;
  }
  bot = new Telegraf(config.telegram.token, { handlerTimeout: 30_000 });

  bot.catch((err, ctx) => {
    logger.error(`Bot xatosi [${ctx?.updateType}]:`, err?.message || err);
  });

  return bot;
}

module.exports = { getBot };
