'use strict';
const router = require('express').Router();

router.use('/auth', require('./auth.routes'));
router.use('/catalog', require('./catalog.routes'));
router.use('/orders', require('./orders.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/upload', require('./upload.routes'));
router.use('/translate', require('./translate.routes'));

router.get('/health', (_req, res) =>
  res.json({ ok: true, service: 'aquaplus-api', time: new Date().toISOString() })
);

module.exports = router;
