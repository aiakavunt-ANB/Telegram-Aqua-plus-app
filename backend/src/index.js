'use strict';
const { config, assertConfig, reloadPublicUrls } = require('./config/default');
const logger = require('./utils/logger');
const { connectDatabase, syncDatabase, closeDatabase } = require('./database/connection');
const { createApp } = require('./app');
const { getBot } = require('./core/bot');
const { registerBotHandlers } = require('./routes/bot.routes');

async function main() {
  assertConfig().forEach((p) => logger.warn(`Sozlama: ${p}`));

  await connectDatabase();
  // Sxemani o'zgartirish faqat `npm run db:sync` orqali (yoki SYNC_DB=true bilan)
  if (process.env.SYNC_DB === 'true') await syncDatabase({ alter: true });

  const app = createApp();
  const bot = getBot();

  if (bot) {
    registerBotHandlers(bot);

    await bot.telegram
      .setMyCommands([
        { command: 'start', description: 'Boshlash / Начать' },
        { command: 'menu', description: 'Menyu / Меню' },
        { command: 'orders', description: 'Buyurtmalarim / Мои заказы' },
        { command: 'lang', description: 'Tilni almashtirish / Сменить язык' },
        { command: 'help', description: 'Yordam / Помощь' },
      ])
      .catch((e) => logger.warn('setMyCommands:', e.message));

    /*
     * Adminlar uchun qo'shimcha /admin buyrug'i.
     *
     * Telegram buyruqlar ro'yxatini chat bo'yicha ajrata oladi, shuning
     * uchun /admin faqat egasining chatida ko'rinadi. Oddiy foydalanuvchi
     * uni ro'yxatda umuman ko'rmaydi — ko'rib qolsa ham, bosganda
     * kontroller Telegram ID bo'yicha rad etadi.
     */
    for (const adminId of config.telegram.adminIds) {
      // eslint-disable-next-line no-await-in-loop
      await bot.telegram
        .setMyCommands(
          [
            { command: 'start', description: 'Boshlash / Начать' },
            { command: 'menu', description: 'Menyu / Меню' },
            { command: 'admin', description: 'Admin panel / Админ-панель' },
            { command: 'orders', description: 'Buyurtmalarim / Мои заказы' },
            { command: 'lang', description: 'Tilni almashtirish / Сменить язык' },
            { command: 'help', description: 'Yordam / Помощь' },
          ],
          { scope: { type: 'chat', chat_id: adminId } }
        )
        .catch((e) => logger.debug('admin setMyCommands:', e.message));
    }

    if (config.telegram.webhookDomain) {
      // ── Production: webhook ──
      const url = `${config.telegram.webhookDomain}${config.telegram.webhookPath}`;
      app.locals.webhook.use(
        bot.webhookCallback(config.telegram.webhookPath, {
          secretToken: config.telegram.webhookSecret || undefined,
        })
      );
      await bot.telegram.setWebhook(url, {
        secret_token: config.telegram.webhookSecret || undefined,
        drop_pending_updates: true,
      });
      logger.info(`Bot webhook rejimida: ${url}`);
    } else {
      // ── Development: long polling ──
      await bot.telegram.deleteWebhook({ drop_pending_updates: true }).catch(() => {});
      bot.launch({ dropPendingUpdates: true }).catch((e) => logger.error('bot.launch:', e.message));
      logger.info('Bot long-polling rejimida ishga tushdi');
    }

    const me = await bot.telegram.getMe().catch(() => null);
    if (me) logger.info(`Bot: @${me.username}`);
  }

  const server = app.listen(config.port, () => {
    logger.info(`API tayyor  → http://localhost:${config.port}`);
    logger.info(`Mini App    → ${config.miniAppUrl}`);

    // .env o'zgarsa ommaviy manzillarni qayta o'qiymiz (tunnel manzili almashganda)
    try {
      const envPath = require('path').join(__dirname, '..', '.env');
      require('fs').watchFile(envPath, { interval: 2000 }, () => {
        const r = reloadPublicUrls();
        if (r.changed) logger.info(`Mini App manzili yangilandi → ${r.miniAppUrl}`);
      });
    } catch {
      /* .env kuzatilmasa ham server ishlayveradi */
    }
    logger.info(`Adminlar    → ${config.telegram.adminIds.join(', ') || '—'}`);
  });

  const shutdown = (signal) => {
    logger.info(`${signal} — to'xtatilmoqda...`);
    const timer = setTimeout(() => process.exit(1), 10_000).unref();
    try {
      if (bot) bot.stop(signal);
    } catch {
      /* allaqachon to'xtagan */
    }
    server.close(async () => {
      await closeDatabase();
      clearTimeout(timer);
      logger.info('Xayr! 👋');
      process.exit(0);
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

process.on('unhandledRejection', (e) => logger.error('unhandledRejection:', e?.message || e));
process.on('uncaughtException', (e) => {
  logger.error('uncaughtException:', e?.stack || e);
  // Tuzatib bo'lmaydigan xatolarda to'xtaymiz (masalan port band)
  if (['EADDRINUSE', 'EACCES'].includes(e?.code)) process.exit(1);
});

main().catch((err) => {
  logger.error('Ishga tushirishda xato:', err.stack || err.message);
  process.exit(1);
});
