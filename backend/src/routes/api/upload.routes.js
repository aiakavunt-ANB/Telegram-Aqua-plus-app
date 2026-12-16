'use strict';
const path = require('path');
const fs = require('fs/promises');
const crypto = require('crypto');
const router = require('express').Router();
const multer = require('multer');
const sharp = require('sharp');
const { config } = require('../../config/default');
const { Upload } = require('../../models');
const cache = require('../../utils/cache');
const { requireTelegramAuth } = require('../../middlewares/auth.middleware');
const { requireAdmin } = require('../../middlewares/admin.middleware');
const { asyncHandler } = require('../../middlewares/error.middleware');
const logger = require('../../utils/logger');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.upload.maxBytes, files: 8 },
  fileFilter: (_req, file, cb) => {
    if (!config.upload.allowed.includes(file.mimetype)) {
      return cb(Object.assign(new Error('Faqat JPG, PNG, WEBP yoki AVIF rasm'), { status: 415 }));
    }
    cb(null, true);
  },
});

router.use(requireTelegramAuth, requireAdmin);

/** POST /api/upload — form-data: files[] (bir yoki bir nechta rasm) */
router.post(
  '/',
  upload.array('files', 8),
  asyncHandler(async (req, res) => {
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ ok: false, error: 'Rasm yuborilmadi' });

    const urls = [];
    for (const f of files) {
      const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.webp`;
      // eslint-disable-next-line no-await-in-loop
      const buf = await sharp(f.buffer)
        .rotate()
        .resize({ width: 1400, height: 1400, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();

      // BAZAGA saqlaymiz — bepul hostingda disk qayta ishga tushganda tozalanadi
      // eslint-disable-next-line no-await-in-loop
      await Upload.create({ name, mime: 'image/webp', size: buf.length, data: buf });

      // Nisbiy yo'l saqlanadi: domen (hosting) o'zgarsa ham rasm ishlayveradi
      urls.push(`/uploads/${name}`);
      logger.info(`Rasm yuklandi: ${name} (${(buf.length / 1024).toFixed(0)} KB)`);
    }
    cache.bump();

    res.status(201).json({ ok: true, urls });
  })
);

/** DELETE /api/upload  body:{ url } */
router.delete(
  '/',
  asyncHandler(async (req, res) => {
    const url = String(req.body?.url || '');
    const name = path.basename(url);
    if (!/^[\w.-]+\.(webp|jpg|jpeg|png|avif)$/i.test(name)) {
      return res.status(400).json({ ok: false, error: 'Fayl nomi noto\'g\'ri' });
    }
    await Upload.destroy({ where: { name } }).catch(() => {});
    // Repodan kelgan boshlang'ich rasmlar diskda turadi — ularni ham o'chiramiz
    const target = path.join(config.upload.dir, name);
    if (target.startsWith(config.upload.dir)) await fs.unlink(target).catch(() => {});
    cache.bump();
    res.json({ ok: true });
  })
);

module.exports = router;
