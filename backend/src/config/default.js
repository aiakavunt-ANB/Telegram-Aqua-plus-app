'use strict';
require('dotenv').config();
const path = require('path');
const fs = require('fs');

const list = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);

const env = process.env.NODE_ENV || 'development';

const config = {
  env,
  isProd: env === 'production',
  port: Number(process.env.PORT || 4000),

  publicApiUrl: (process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 4000}`).replace(/\/+$/, ''),
  webAppUrls: list(process.env.PUBLIC_WEBAPP_URL || 'http://localhost:3000').map((u) => u.replace(/\/+$/, '')),

  telegram: {
    token: process.env.BOT_TOKEN || '',
    username: (process.env.BOT_USERNAME || '').replace(/^@/, ''),
    adminIds: list(process.env.ADMIN_IDS).map(Number).filter((n) => Number.isFinite(n) && n > 0),
    ordersChatId: process.env.ORDERS_CHAT_ID || '',
    webhookDomain: (process.env.BOT_WEBHOOK_DOMAIN || '').replace(/\/+$/, ''),
    webhookSecret: process.env.BOT_WEBHOOK_SECRET || '',
    webhookPath: '/api/telegram/webhook',
  },

  db: {
    url: process.env.DATABASE_URL || '',
    // Neon va boshqa bulutli PostgreSQL lar SSL talab qiladi
    ssl: /sslmode=require/i.test(process.env.DATABASE_URL || ''),
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-insecure-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  translate: {
    provider: (process.env.TRANSLATE_PROVIDER || 'none').toLowerCase(),
    anthropicKey: process.env.ANTHROPIC_API_KEY || '',
    anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
    openaiKey: process.env.OPENAI_API_KEY || '',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },

  upload: {
    dir: path.resolve(__dirname, '../../uploads'),
    maxBytes: 8 * 1024 * 1024,
    allowed: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  },

  initDataMaxAgeSec: 24 * 60 * 60,
  orderNumberBase: 1000, // buyurtma raqami = base + id
};

config.miniAppUrl = config.webAppUrls[0];

/**
 * Ommaviy manzillarni .env dan qayta o'qiydi (server qayta ishga tushirilmasdan).
 * Tunnel manzili o'zgarganda ishlatiladi.
 * @returns {{changed: boolean, miniAppUrl: string}}
 */
function reloadPublicUrls() {
  const envPath = path.join(__dirname, '..', '..', '.env');
  let raw = '';
  try {
    raw = fs.readFileSync(envPath, 'utf8');
  } catch {
    return { changed: false, miniAppUrl: config.miniAppUrl };
  }

  const read = (key) => {
    const m = raw.match(new RegExp('^' + key + '=(.*)$', 'm'));
    return m ? m[1].trim() : '';
  };

  const webapp = read('PUBLIC_WEBAPP_URL');
  const api = read('PUBLIC_API_URL');
  const before = config.miniAppUrl;

  if (webapp) {
    config.webAppUrls = list(webapp).map((u) => u.replace(/\/+$/, ''));
    config.miniAppUrl = config.webAppUrls[0];
  }
  if (api) config.publicApiUrl = api.replace(/\/+$/, '');

  return { changed: config.miniAppUrl !== before, miniAppUrl: config.miniAppUrl };
}

function assertConfig() {
  const problems = [];
  if (!config.telegram.token) problems.push("BOT_TOKEN belgilanmagan (.env)");
  if (!config.telegram.adminIds.length) problems.push('ADMIN_IDS belgilanmagan (.env)');
  if (!config.db.url) problems.push('DATABASE_URL belgilanmagan (.env)');
  if (config.isProd && config.jwt.secret.includes('change')) {
    problems.push("JWT_SECRET production uchun o'zgartirilishi shart");
  }
  return problems;
}

module.exports = { config, assertConfig, reloadPublicUrls };
