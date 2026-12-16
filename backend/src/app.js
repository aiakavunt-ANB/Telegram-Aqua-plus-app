'use strict';
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { config } = require('./config/default');
const { notFound, errorHandler } = require('./middlewares/error.middleware');
const logger = require('./utils/logger');

function createApp() {
  const app = express();

  // Faqat loopback ishonchli: /api so'rovlari o'z Next.js proxymizdan keladi.
  // 'loopback' tashqi mijoz X-Forwarded-For ni soxtalashtirishiga yo'l qo'ymaydi.
  app.set('trust proxy', 'loopback');
  app.disable('x-powered-by');

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }, // rasmlar boshqa domendan ochilishi uchun
      contentSecurityPolicy: false,
    })
  );
  app.use(compression());

  // ── CORS: faqat Mini App domenlari ──
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin) return cb(null, true); // bot / server-to-server
        // Ro'yxat har so'rovda o'qiladi — tunnel manzili jonli o'zgarishi mumkin
        if (config.webAppUrls.includes(origin.replace(/\/+$/, ''))) return cb(null, true);
        if (!config.isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
        return cb(new Error(`CORS: ${origin} ruxsat etilmagan`));
      },
      credentials: false,
      maxAge: 86400,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // ── Umumiy rate limit ──
  app.use(
    '/api',
    rateLimit({
      windowMs: 60_000,
      max: 240,
      standardHeaders: true,
      legacyHeaders: false,
      // Mini App so'rovlari Next.js proxy orqali keladi, ya'ni IP hamma uchun bitta.
      // Shuning uchun limit sessiya bo'yicha hisoblanadi — bitta foydalanuvchi
      // boshqalarni bloklab qo'ymaydi. Avtorizatsiyasiz so'rovlar IP bo'yicha.
      keyGenerator: (req) => {
        const auth = req.get('authorization') || '';
        if (auth) return 'u:' + crypto.createHash('sha1').update(auth).digest('base64url').slice(0, 22);
        return 'ip:' + (req.ip || 'unknown');
      },
      message: { ok: false, error: 'Juda ko\'p so\'rov yuborildi. Biroz kuting.' },
    })
  );

  // ── So'rovlarni log qilish (dev) ──
  if (!config.isProd) {
    app.use((req, _res, next) => {
      logger.debug(`${req.method} ${req.originalUrl}`);
      next();
    });
  }

  // ── Statik rasmlar ──
  app.use(
    '/uploads',
    express.static(config.upload.dir, {
      maxAge: '30d',
      immutable: true,
      fallthrough: true,
      index: false,
      dotfiles: 'deny',
    })
  );

  /*
   * Diskda topilmagan rasm BAZADAN beriladi.
   *
   * Repodan kelgan boshlang'ich rasmlar diskda turadi va yuqoridagi
   * express.static ularni beradi. Admin keyinchalik yuklagan rasmlar esa
   * bazada saqlanadi — chunki bepul hostingda (Render va h.k.) disk
   * server qayta ishga tushganda tozalanib ketadi.
   */
  app.get('/uploads/:name', async (req, res, next) => {
    const name = String(req.params.name);
    if (!/^[\w.-]{1,128}$/.test(name)) return res.status(400).end();
    try {
      const { Upload } = require('./models');
      const row = await Upload.findByPk(name);
      if (!row) return next();
      res.set({
        'Content-Type': row.mime || 'image/webp',
        'Cache-Control': 'public, max-age=2592000, immutable',
        'Content-Length': String(row.size || row.data.length),
      });
      return res.end(row.data);
    } catch (e) {
      return next(e);
    }
  });

  app.get('/', (_req, res) =>
    res.json({ ok: true, name: 'Aqua Plus API', docs: '/api/health', version: '1.0.0' })
  );

  app.use('/api', require('./routes/api'));

  /*
   * Telegram webhook shu yerga ulanadi (index.js uni to'ldiradi).
   *
   * MUHIM: joyi aynan shu — notFound dan OLDIN. Agar webhook keyinroq
   * qo'shilsa, Telegram yuborgan har bir so'rov notFound ga tushib
   * 404 oladi va bot umuman javob bermaydi.
   */
  app.locals.webhook = express.Router();
  app.use(app.locals.webhook);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
