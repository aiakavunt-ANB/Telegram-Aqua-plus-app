'use strict';

/** requireTelegramAuth dan keyin ishlatiladi */
function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ ok: false, error: 'Avtorizatsiya talab qilinadi' });
  if (!req.isAdmin) return res.status(403).json({ ok: false, error: 'Bu bo\'lim faqat administrator uchun' });
  return next();
}

module.exports = { requireAdmin };
