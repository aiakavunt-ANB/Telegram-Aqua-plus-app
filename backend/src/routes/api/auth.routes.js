'use strict';
const router = require('express').Router();
const { verifyInitData, isAdminId } = require('../../services/telegramAuth');
const { signToken, requireTelegramAuth, upsertApiUser } = require('../../middlewares/auth.middleware');
const { asyncHandler } = require('../../middlewares/error.middleware');

const publicUser = (user) => ({
  id: user.id,
  telegramId: Number(user.telegramId),
  firstName: user.firstName,
  lastName: user.lastName,
  username: user.username,
  language: user.language || 'uz',
  phone: user.phone,
});

/**
 * POST /api/auth/telegram  body:{ initData }
 * → { token, user, isAdmin }
 */
router.post(
  '/telegram',
  asyncHandler(async (req, res) => {
    const result = verifyInitData(req.body?.initData);
    if (!result.ok) return res.status(401).json({ ok: false, error: result.reason });

    const tg = result.user;
    const isAdmin = isAdminId(tg.id);
    const user = await upsertApiUser(tg);

    if (user.isBlocked) return res.status(403).json({ ok: false, error: 'Foydalanuvchi bloklangan' });

    // Telegram tilidan foydalanib birinchi marta tilni taklif qilamiz
    if (!user.language && tg.language_code) {
      await user.update({ language: tg.language_code.startsWith('ru') ? 'ru' : 'uz' });
    }

    const token = signToken({
      sub: String(user.telegramId),
      name: user.firstName,
      username: user.username,
      admin: isAdmin,
    });

    res.json({ ok: true, token, isAdmin, user: publicUser(user) });
  })
);

/** GET /api/auth/me */
router.get(
  '/me',
  requireTelegramAuth,
  asyncHandler(async (req, res) => {
    res.json({ ok: true, isAdmin: req.isAdmin, user: publicUser(req.user) });
  })
);

/** PATCH /api/auth/language  body:{ language } */
router.patch(
  '/language',
  requireTelegramAuth,
  asyncHandler(async (req, res) => {
    const language = req.body?.language === 'ru' ? 'ru' : 'uz';
    await req.user.update({ language });
    res.json({ ok: true, language });
  })
);

/** PATCH /api/auth/phone  body:{ phone } */
router.patch(
  '/phone',
  requireTelegramAuth,
  asyncHandler(async (req, res) => {
    const phone = String(req.body?.phone || '').trim().slice(0, 32);
    if (!/^\+?[0-9\s()\-]{7,20}$/.test(phone)) {
      return res.status(422).json({ ok: false, error: "Telefon raqami noto'g'ri" });
    }
    await req.user.update({ phone });
    res.json({ ok: true, phone });
  })
);

module.exports = router;
