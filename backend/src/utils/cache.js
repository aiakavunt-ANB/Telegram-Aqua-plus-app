'use strict';
/**
 * Kichik xotira keshi — sekin tarmoq (tunnel) ortidagi takroriy so'rovlar uchun.
 *
 * Admin biror narsani o'zgartirsa `bump()` chaqiriladi va kesh darhol bekor bo'ladi,
 * shuning uchun o'zgarish Mini App'da kechikmasdan ko'rinadi.
 */

const store = new Map();
// Vaqt tamg'asidan boshlaymiz: server qayta ishga tushsa ham versiya ortib boradi,
// shuning uchun ochiq turgan ilovalar eski raqamga qaytib qolmaydi.
let version = Date.now();

/** Keshni butunlay bekor qiladi (admin yozuvidan keyin) */
function bump() {
  version = Math.max(version + 1, Date.now());
  store.clear();
}

/** Joriy versiya — ETag uchun ham ishlatiladi */
function getVersion() {
  return version;
}

/**
 * Keshdan oladi yoki hisoblab saqlaydi.
 * @param {string} key
 * @param {number} ttlMs
 * @param {() => Promise<any>} produce
 */
async function remember(key, ttlMs, produce) {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;

  const value = await produce();
  store.set(key, { value, expires: Date.now() + ttlMs });
  return value;
}

module.exports = { bump, getVersion, remember };
