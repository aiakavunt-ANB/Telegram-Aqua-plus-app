'use strict';
const { Sequelize } = require('sequelize');
const { config } = require('../config/default');
const logger = require('../utils/logger');

if (!config.db.url) {
  logger.warn('DATABASE_URL yo\'q — baza ulanmaydi.');
}

const sequelize = new Sequelize(config.db.url, {
  dialect: 'postgres',
  logging:
    process.env.VERBOSE_SQL === 'true'
      ? (sql) => logger.debug(sql.replace(/^Executing \(default\): /, 'SQL: '))
      : false,
  dialectOptions: {
    /*
     * Sertifikat TEKSHIRILADI — ya'ni bazaga ulanishni o'rtada hech kim
     * ushlab qola olmaydi. Neon'da haqiqiy sertifikat bor, sinab ko'rilgan.
     * Agar o'z-o'zidan imzolangan sertifikatli serverga ulansangiz,
     * .env ga DB_SSL_INSECURE=true qo'yib tekshiruvni o'chirish mumkin.
     */
    ...(config.db.ssl
      ? { ssl: { require: true, rejectUnauthorized: process.env.DB_SSL_INSECURE !== 'true' } }
      : {}),
    // Neon serverless ulanishni jimgina uzadi — TCP keepalive buni oldini oladi
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
    // Osilib qolgan so'rov butun poolni band qilmasin
    statement_timeout: 20_000,
    query_timeout: 20_000,
  },
  // evict: o'lik/bo'sh ulanishlar muntazam tozalanadi
  pool: { max: 10, min: 0, acquire: 30_000, idle: 10_000, evict: 5_000 },
  define: {
    underscored: true,      // created_at, category_id ...
    freezeTableName: false,
    timestamps: true,
  },
  // Ulanish uzilganda so'rovni qayta urinamiz (Neon uyquga ketib qaytganda)
  retry: {
    max: 3,
    backoffBase: 300,
    backoffExponent: 1.5,
    match: [
      /ConnectionError/,
      /ConnectionRefusedError/,
      /ConnectionTimedOutError/,
      /SequelizeConnectionAcquireTimeoutError/,
      /Connection terminated unexpectedly/,
      /Client has encountered a connection error/,
      /not queryable/,
      /ECONNRESET/,
      /EPIPE/,
      /ETIMEDOUT/,
    ],
  },
});

async function connectDatabase() {
  await sequelize.authenticate();
  const [{ version }] = await sequelize.query('SELECT version()', { type: Sequelize.QueryTypes.SELECT });
  logger.info(`PostgreSQL ulandi → ${String(version).split(',')[0]}`);
  return sequelize;
}

/** Jadvallarni yaratadi/yangilaydi (migratsiya o'rnida) */
async function syncDatabase({ alter = true } = {}) {
  require('../models'); // modellar ro'yxatdan o'tishi uchun
  await sequelize.sync({ alter });
  logger.info('Jadvallar sinxronlandi');
}

async function closeDatabase() {
  await sequelize.close().catch(() => {});
}

module.exports = { sequelize, Sequelize, connectDatabase, syncDatabase, closeDatabase };
