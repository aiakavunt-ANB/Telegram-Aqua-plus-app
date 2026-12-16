'use strict';
const crypto = require('crypto');
const { config } = require('../config/default');

/**
 * Telegram WebApp initData ni tekshiradi.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 *
 * @param {string} initData - window.Telegram.WebApp.initData (query-string)
 * @returns {{ok:true, user:object, authDate:number, queryId?:string}|{ok:false, reason:string}}
 */
function verifyInitData(initData) {
  if (!initData || typeof initData !== 'string') return { ok: false, reason: 'initData yo\'q' };
  if (!config.telegram.token) return { ok: false, reason: 'BOT_TOKEN sozlanmagan' };

  let params;
  try {
    params = new URLSearchParams(initData);
  } catch {
    return { ok: false, reason: 'initData formati buzilgan' };
  }

  const hash = params.get('hash');
  if (!hash) return { ok: false, reason: 'hash yo\'q' };
  params.delete('hash');
  // signature — Telegram ning yangi Ed25519 imzosi, HMAC hisobiga kirmaydi
  params.delete('signature');

  const dataCheckString = [...params.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(config.telegram.token).digest();
  const computed = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, reason: 'Imzo mos kelmadi' };
  }

  const authDate = Number(params.get('auth_date') || 0);
  const ageSec = Math.floor(Date.now() / 1000) - authDate;
  if (!authDate || ageSec > config.initDataMaxAgeSec) {
    return { ok: false, reason: 'initData muddati tugagan' };
  }

  let user = null;
  try {
    user = JSON.parse(params.get('user') || 'null');
  } catch {
    return { ok: false, reason: 'user maydoni buzilgan' };
  }
  if (!user || !user.id) return { ok: false, reason: 'user aniqlanmadi' };

  return {
    ok: true,
    user,
    authDate,
    queryId: params.get('query_id') || undefined,
    startParam: params.get('start_param') || undefined,
  };
}

const isAdminId = (telegramId) => config.telegram.adminIds.includes(Number(telegramId));

module.exports = { verifyInitData, isAdminId };
