'use strict';
/** Jadvallarni yaratish/yangilash:  npm run db:sync */
const { connectDatabase, syncDatabase, closeDatabase } = require('./connection');
const logger = require('../utils/logger');

(async () => {
  try {
    await connectDatabase();
    await syncDatabase({ alter: true });
    await closeDatabase();
    logger.info('✅ Baza tayyor');
    process.exit(0);
  } catch (e) {
    logger.error('Sinxronlash xatosi:', e.message);
    await closeDatabase();
    process.exit(1);
  }
})();
