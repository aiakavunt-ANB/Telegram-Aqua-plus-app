'use strict';
const jwt = require('jsonwebtoken');
const { config } = require('../config/default');
const { User } = require('../models');
const { verifyInitData, isAdminId } = require('../services/telegramAuth');
const logger = require('../utils/logger');

/* ────────────────────────── BOT middleware ────────────────────────── */

/** Har bir update'da foydalanuvchini bazadan topadi/yaratadi → ctx.state.user */
async function attachBotUser(ctx, next) {
  if (!ctx.from || ctx.from.is_bot) return next();

  const [user, created] = await User.findOrCreate({
    where: { telegramId: ctx.from.id },
    defaults: {
      telegramId: ctx.from.id,
      firstName: ctx.from.first_name || '',
      lastName: ctx.from.last_name || '',
      username: ctx.from.username || '',
      language: '',
      role: isAdminId(ctx.from.id) ? 'admin' : 'user',
    },
  });

  if (user.isBlocked) return; // bloklangan foydalanuvchiga javob bermaymiz

  if (!created) {
    const patch = { lastSeenAt: new Date() };
    if (user.firstName !== (ctx.from.first_name || '')) patch.firstName = ctx.from.first_name || '';
    if (user.lastName !== (ctx.from.last_name || '')) patch.lastName = ctx.from.last_name || '';
    if (user.username !== (ctx.from.username || '')) patch.username = ctx.from.username || '';
    const wantRole = isAdminId(ctx.from.id) ? 'admin' : user.role;
    if (user.role !== wantRole) patch.role = wantRole;
    await user.update(patch);
  }

  ctx.state.user = user;
  ctx.state.isNewUser = created;
  ctx.state.isAdmin = isAdminId(ctx.from.id);
  return next();
}

/* ────────────────────────── API middleware ────────────────────────── */

function signToken(payload) {
  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
}

async function upsertApiUser(tg) {
  const [user] = await User.findOrCreate({
    where: { telegramId: tg.id },
    defaults: {
      telegramId: tg.id,
      firstName: tg.first_name || '',
      lastName: tg.last_name || '',
      username: tg.username || '',
      role: isAdminId(tg.id) ? 'admin' : 'user',
    },
  });

  const patch = { lastSeenAt: new Date() };
  if (tg.first_name && user.firstName !== tg.first_name) patch.firstName = tg.first_name;
  if (tg.username !== undefined && user.username !== (tg.username || '')) patch.username = tg.username || '';
  const wantRole = isAdminId(tg.id) ? 'admin' : 'user';
  if (user.role !== wantRole) patch.role = wantRole;
  await user.update(patch);

  return user;
}

/**
 * Mini App so'rovlarini autentifikatsiya qiladi.
 * Qabul qiladi: `Authorization: tma <initData>` yoki `Authorization: Bearer <jwt>`
 */
async function requireTelegramAuth(req, res, next) {
  try {
    const header = String(req.headers.authorization || '');
    const spaceAt = header.indexOf(' ');
    const scheme = spaceAt > 0 ? header.slice(0, spaceAt) : '';
    const value = spaceAt > 0 ? header.slice(spaceAt + 1).trim() : '';

    if (!value) return res.status(401).json({ ok: false, error: 'Avtorizatsiya talab qilinadi' });

    let tgUser = null;

    if (/^tma$/i.test(scheme)) {
      const result = verifyInitData(value);
      if (!result.ok) return res.status(401).json({ ok: false, error: result.reason });
      tgUser = result.user;
    } else if (/^bearer$/i.test(scheme)) {
      let decoded;
      try {
        decoded = jwt.verify(value, config.jwt.secret);
      } catch {
        return res.status(401).json({ ok: false, error: 'Token yaroqsiz yoki muddati tugagan' });
      }
      tgUser = { id: Number(decoded.sub), first_name: decoded.name || '', username: decoded.username || '' };
    } else {
      return res.status(401).json({ ok: false, error: "Avtorizatsiya sxemasi noto'g'ri" });
    }

    const user = await upsertApiUser(tgUser);
    if (user.isBlocked) return res.status(403).json({ ok: false, error: 'Foydalanuvchi bloklangan' });

    req.user = user;
    req.telegramId = Number(tgUser.id);
    req.isAdmin = isAdminId(tgUser.id);
    return next();
  } catch (err) {
    logger.error('requireTelegramAuth:', err.message);
    return res.status(500).json({ ok: false, error: 'Autentifikatsiya xatosi' });
  }
}

/** Ixtiyoriy auth — header bo'lsa tekshiradi, bo'lmasa o'tkazib yuboradi */
async function optionalTelegramAuth(req, res, next) {
  if (!req.headers.authorization) return next();
  return requireTelegramAuth(req, res, next);
}

module.exports = { attachBotUser, requireTelegramAuth, optionalTelegramAuth, signToken, upsertApiUser };
