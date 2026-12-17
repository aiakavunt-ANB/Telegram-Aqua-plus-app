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
  /*
   * DIQQAT: signature ni O'CHIRMAYMIZ.
   *
   * Telegram'da ikki xil tekshiruv bor va ular turlicha:
   *
   *   1) Bot o'zi tekshirsa (HMAC-SHA256, bot tokeni bilan) —
   *      faqat "hash" olib tashlanadi. "signature" qolgan maydonlar
   *      qatorida qatnashadi.
   *
   *   2) Uchinchi tomon tekshirsa (Ed25519) — "hash" ham, "signature"
   *      ham olib tashlanadi va oldiga "<bot_id>:WebAppData" qo'shiladi.
   *
   * Biz birinchi usulni ishlatamiz. Ilgari bu yerda signature
   * o'chirilardi va shuning uchun haqiqiy Telegram ma'lumoti
   * "Imzo mos kelmadi" deb rad etilardi.
   */

  const dataCheckString = [...params.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(config.telegram.token).digest();
  const computed = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(hash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    /*
     * Imzo mos kelmadi. Sabab ikki xil bo'lishi mumkin:
     *   - token boshqa (boshqa botdan kelgan),
     *   - yoki biz data_check_string ni noto'g'ri yig'yapmiz.
     *
     * Ikkinchisini ajratish uchun bir nechta muqobil yig'ish usulini
     * sinab ko'ramiz. Biri mos kelsa — xato bizda va qaysi joyda ekani
     * darrov ma'lum bo'ladi. Hech biri mos kelmasa — token boshqa.
     * Bu tekshiruv hech qanday maxfiy ma'lumotni oshkor qilmaydi.
     */
    const variant = findMatchingVariant(initData, hash, secretKey);
    if (variant) return { ok: false, reason: `Imzo mos kelmadi (${variant})` };

    /*
     * Hech bir usul mos kelmadi. Oxirgi ehtimol — ma'lumot yo'lda
     * kesilib qolgan yoki boshqa botdan kelgan. Maydonlar soni va
     * uzunligi buni ajratishga yordam beradi. Maydon NOMLARI oshkor
     * qilinmaydi — faqat sanoq.
     */
    const fieldCount = [...params.keys()].length + 1; // hash ham hisobga olinadi
    return { ok: false, reason: `Imzo mos kelmadi (${fieldCount} maydon, ${initData.length} belgi)` };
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

/**
 * Imzo mos kelmaganda: muqobil yig'ish usullarini sinab ko'radi.
 * Faqat tashxis uchun — natija foydalanuvchini ichkariga kiritmaydi.
 */
function findMatchingVariant(initData, hash, secretKey) {
  const hmac = (str) => crypto.createHmac('sha256', secretKey).update(str).digest('hex');
  const same = (computed) => {
    const x = Buffer.from(computed, 'hex');
    const y = Buffer.from(hash, 'hex');
    return x.length === y.length && crypto.timingSafeEqual(x, y);
  };

  // Xom (dekodlanmagan) qiymatlar — URLSearchParams qiymatni dekodlaydi
  const rawPairs = String(initData)
    .split('&')
    .map((part) => {
      const i = part.indexOf('=');
      return i < 0 ? [part, ''] : [part.slice(0, i), part.slice(i + 1)];
    })
    .filter(([k]) => k !== 'hash');

  const decoded = rawPairs.map(([k, v]) => [k, decodeURIComponent(v.replace(/\+/g, '%20'))]);
  const plusKept = rawPairs.map(([k, v]) => [k, decodeURIComponent(v)]);

  const build = (pairs, { keepSignature, byKey }) => {
    const list = pairs.filter(([k]) => keepSignature || k !== 'signature');
    const items = list.map(([k, v]) => `${k}=${v}`);
    if (byKey) {
      list.sort((p, q) => (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0));
      return list.map(([k, v]) => `${k}=${v}`).join('\n');
    }
    return items.sort().join('\n');
  };

  const variants = [
    ['signature saqlangan', build(decoded, { keepSignature: true, byKey: false })],
    ['kalit bo\'yicha saralash', build(decoded, { keepSignature: false, byKey: true })],
    ['xom qiymatlar', build(rawPairs, { keepSignature: false, byKey: false })],
    ['xom + signature', build(rawPairs, { keepSignature: true, byKey: false })],
    ['plus belgisi saqlangan', build(plusKept, { keepSignature: false, byKey: false })],
  ];

  for (const [name, str] of variants) {
    try {
      if (same(hmac(str))) return name;
    } catch {
      /* e'tiborsiz */
    }
  }
  return null;
}

const isAdminId = (telegramId) => config.telegram.adminIds.includes(Number(telegramId));

module.exports = { verifyInitData, isAdminId };
