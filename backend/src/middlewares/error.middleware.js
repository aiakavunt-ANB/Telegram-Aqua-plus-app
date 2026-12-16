'use strict';
const logger = require('../utils/logger');
const { config } = require('../config/default');

function notFound(req, res) {
  res.status(404).json({ ok: false, error: `Topilmadi: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  const status = err.status || err.statusCode || 500;

  // Bizning zod-validatsiyamiz
  if (err.name === 'ValidationError' && Array.isArray(err.issues)) {
    return res.status(422).json({ ok: false, error: "Ma'lumotlar noto'g'ri", issues: err.issues });
  }

  // Sequelize validatsiyasi
  if (err.name === 'SequelizeValidationError') {
    const issues = (err.errors || []).map((e) => ({ path: e.path, message: e.message }));
    return res.status(422).json({ ok: false, error: "Ma'lumotlar noto'g'ri", issues });
  }
  if (err.name === 'SequelizeUniqueConstraintError') {
    const issues = (err.errors || []).map((e) => ({ path: e.path, message: 'Bunday qiymat allaqachon mavjud' }));
    return res.status(409).json({ ok: false, error: 'Takrorlanuvchi qiymat', issues });
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(409).json({ ok: false, error: "Bog'langan yozuv mavjud — avval uni o'chiring" });
  }
  if (err.name === 'SequelizeDatabaseError') {
    logger.error('DB xatosi:', err.message);
    return res.status(400).json({ ok: false, error: config.isProd ? "So'rov noto'g'ri" : err.message });
  }
  if (err.name === 'SequelizeConnectionError' || err.name === 'SequelizeConnectionRefusedError') {
    logger.error('DB ulanish xatosi:', err.message);
    return res.status(503).json({ ok: false, error: "Ma'lumotlar bazasiga ulanib bo'lmadi" });
  }

  // Multer
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ ok: false, error: 'Fayl hajmi juda katta (maks. 8 MB)' });
  }

  if (status >= 500) logger.error(`${req.method} ${req.originalUrl}:`, err.stack || err.message);
  res.status(status).json({
    ok: false,
    error: status >= 500 && config.isProd ? 'Server xatosi' : err.message || 'Server xatosi',
  });
}

/** async route'larni try/catch'siz yozish uchun */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { notFound, errorHandler, asyncHandler };
