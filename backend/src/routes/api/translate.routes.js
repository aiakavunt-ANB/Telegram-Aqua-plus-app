'use strict';
const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { translateText, translateFields, isConfigured } = require('../../services/translate');
const { requireTelegramAuth } = require('../../middlewares/auth.middleware');
const { requireAdmin } = require('../../middlewares/admin.middleware');
const { asyncHandler } = require('../../middlewares/error.middleware');

const limiter = rateLimit({ windowMs: 60_000, max: 30, legacyHeaders: false, standardHeaders: true });

router.use(requireTelegramAuth, requireAdmin, limiter);

/** GET /api/translate/status */
router.get('/status', (_req, res) => res.json({ ok: true, configured: isConfigured() }));

/** POST /api/translate  body:{ text, from, to } */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { text, from = 'uz', to = 'ru' } = req.body || {};
    if (String(text || '').length > 5000) {
      return res.status(413).json({ ok: false, error: 'Matn juda uzun (maks. 5000 belgi)' });
    }
    const result = await translateText(text, from, to);
    if (!result.ok) return res.status(502).json(result);
    res.json({ ok: true, text: result.text, from, to });
  })
);

/** POST /api/translate/fields  body:{ fields:{title:"...",description:"..."}, from, to } */
router.post(
  '/fields',
  asyncHandler(async (req, res) => {
    const { fields, from = 'uz', to = 'ru' } = req.body || {};
    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({ ok: false, error: 'fields obyekti kerak' });
    }
    if (Object.keys(fields).length > 12) {
      return res.status(400).json({ ok: false, error: 'Maksimum 12 ta maydon' });
    }
    const translations = await translateFields(fields, from, to);
    res.json({ ok: true, translations, from, to });
  })
);

module.exports = router;
