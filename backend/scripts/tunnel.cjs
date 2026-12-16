#!/usr/bin/env node
'use strict';
/**
 * Tunnel nazoratchisi — Mini App uchun BARQAROR ommaviy HTTPS manzil.
 *
 * Nega shunday:
 *  - localhost.run ga SSH KALIT bilan ulansak, domen o'zgarmaydi. Kalitsiz ulanishda
 *    u vaqti-vaqti bilan almashadi va Telegram eski manzilda "No tunnel here" ko'rsatadi.
 *  - Telegram WebView ogohlantirish sahifalarini ochmaydi (localtunnel HTTP 511 beradi),
 *    shuning uchun har bir manzil BRAUZER sifatida tekshiriladi.
 *  - Kuzatuvchi har 60 soniyada manzilni tekshiradi; javob bermasa tunnelni qayta ochadi.
 *
 * Ishlatish:  npm run tunnel      (serverlar ishga tushgandan keyin)
 * To'xtatish: Ctrl+C
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

require('dotenv').config();

const ENV_PATH = path.join(__dirname, '..', '.env');
const KEY_PATH = path.join(__dirname, '..', '.tunnel', 'id_ed25519');
const PORT = Number(process.env.FRONTEND_PORT || 3000);
const TOKEN = process.env.BOT_TOKEN || '';
const MENU_TEXT = process.env.MENU_BUTTON_TEXT || 'Aqua Plus';
const RETRY_MS = 5000;
const URL_TIMEOUT_MS = 45000;
const WATCH_MS = 60_000;

const APP_MARKER = '_next/static';
/**
 * Telegram WebView qanday so'rasa, shunday so'raymiz.
 * MUHIM: faqat User-Agent yetmaydi — serveo kabi xizmatlar ogohlantirish sahifasini
 * Accept/Sec-Fetch sarlavhalariga qarab ko'rsatadi. Ularsiz tekshiruv yolg'on 'OK' beradi.
 */
const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Sec-Fetch-User': '?1',
  'Upgrade-Insecure-Requests': '1',
};

const SSH_BASE = [
  '-o', 'StrictHostKeyChecking=no',
  '-o', 'UserKnownHostsFile=/dev/null',
  '-o', 'ServerAliveInterval=20',
  '-o', 'ServerAliveCountMax=3',
  '-o', 'ExitOnForwardFailure=yes',
];

/** Kalit bo'lsa — barqaror domen; bo'lmasa tasodifiy */
const hasKey = fs.existsSync(KEY_PATH);
const keyArgs = hasKey ? ['-i', KEY_PATH, '-o', 'IdentitiesOnly=yes'] : [];

/**
 * Ixtiyoriy doimiy subdomen. Serveo'da SSH kalit ro'yxatdan o'tkazilgan bo'lsa ishlaydi:
 *   .env → TUNNEL_SUBDOMAIN=aquaplus67   →   https://aquaplus67.serveo.net
 * Ro'yxatdan o'tkazilmagan bo'lsa serveo tasodifiy nom beradi (baribir ishlaydi).
 */
const SUBDOMAIN = (process.env.TUNNEL_SUBDOMAIN || '').trim();
const serveoBind = SUBDOMAIN ? `${SUBDOMAIN}:80:localhost:${PORT}` : `80:localhost:${PORT}`;

const PROVIDERS = [
  {
    // localhost.run: ogohlantirish sahifasi YO'Q — Telegram ochadi.
    // Kamchiligi: bepul rejimda domen bir necha daqiqada almashadi,
    // shuning uchun kuzatuvchi uni darhol ilg'ab, menyu tugmasini yangilaydi.
    name: 'localhost.run',
    cmd: 'ssh',
    args: [...keyArgs, ...SSH_BASE, '-R', `80:localhost:${PORT}`, 'localhost.run'],
    re: /https:\/\/[a-z0-9.-]+\.lhr\.life/i,
    note: 'Telegram ochadi; domen vaqti-vaqti bilan almashadi',
  },
  {
    // Serveo: BEPUL rejimda brauzerga ogohlantirish sahifasi chiqaradi,
    // ya'ni Telegram ocholmaydi. Faqat doimiy nom sozlangan (Pro/ro'yxatdan
    // o'tgan kalit) holatda foydali — shuning uchun ikkinchi o'rinda.
    name: 'serveo',
    cmd: 'ssh',
    args: [...keyArgs, ...SSH_BASE, '-R', serveoBind, 'serveo.net'],
    re: /https:\/\/[a-z0-9.-]+\.(?:serveo\.net|serveousercontent\.com)/i,
    note: SUBDOMAIN ? `doimiy nom: ${SUBDOMAIN}` : 'bepul rejimda ogohlantirish sahifasi bor',
  },
  {
    name: 'cloudflared',
    cmd: 'cloudflared',
    args: ['tunnel', '--url', `http://localhost:${PORT}`],
    re: /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i,
    note: 'zaxira — ayrim tarmoqlarda DNS bermaydi',
  },
];

let child = null;
let stopping = false;
let currentUrl = '';
let pendingUrl = '';
let providerIndex = 0;
let urlTimer = null;
let watchTimer = null;
let restarting = false;

const log = (m) => console.log(`[tunnel] ${new Date().toISOString().slice(11, 19)} ${m}`);

function setEnvValue(key, value) {
  let raw = fs.readFileSync(ENV_PATH, 'utf8');
  const re = new RegExp('^' + key + '=.*$', 'm');
  raw = re.test(raw) ? raw.replace(re, `${key}=${value}`) : raw.trimEnd() + `\n${key}=${value}\n`;
  fs.writeFileSync(ENV_PATH, raw);
}

async function setMenuButton(url) {
  if (!TOKEN) return log("BOT_TOKEN yo'q — menyu tugmasi sozlanmadi");
  try {
    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/setChatMenuButton`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ menu_button: { type: 'web_app', text: MENU_TEXT, web_app: { url } } }),
    });
    const j = await r.json();
    log(j.ok ? 'bot menyu tugmasi yangilandi' : `menyu tugmasi XATO: ${j.description || ''}`);
  } catch (e) {
    log(`menyu tugmasi yuborilmadi: ${e.message}`);
  }
}

/** Bir marta brauzer sifatida so'rov: Telegram ocha oladimi? */
async function checkOnce(url, timeoutMs = 15000) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), timeoutMs);
    const r = await fetch(url, { signal: ac.signal, headers: BROWSER_HEADERS });
    const body = await r.text();
    clearTimeout(t);
    if (r.status === 200 && body.includes(APP_MARKER)) return { ok: true, why: '' };
    return { ok: false, why: r.status !== 200 ? `HTTP ${r.status}` : 'ogohlantirish sahifasi' };
  } catch (e) {
    return { ok: false, why: e.name === 'AbortError' ? 'vaqt tugadi' : 'ulanish yo\'q' };
  }
}

async function probe(url, tries = 6, waitMs = 5000) {
  let last = { ok: false, why: 'javob yo\'q' };
  for (let i = 1; i <= tries; i++) {
    last = await checkOnce(url);
    if (last.ok) return last;
    if (i < tries) await new Promise((r) => setTimeout(r, waitMs));
  }
  return last;
}

/** Manzil o'lib qolsa — tunnelni qayta ochadi */
function startWatchdog() {
  clearInterval(watchTimer);
  watchTimer = setInterval(async () => {
    if (stopping || restarting || !currentUrl) return;
    const { ok, why } = await checkOnce(currentUrl, 20000);
    if (ok) return;
    // Bir marta xato — tasdiqlash uchun qayta urinamiz
    const again = await checkOnce(currentUrl, 20000);
    if (again.ok || stopping || restarting) return;
    log(`manzil javob bermayapti (${why}) — tunnel qayta ochilmoqda`);
    restarting = true;
    currentUrl = '';
    if (child) child.kill();
  }, WATCH_MS);
}

async function onUrl(url) {
  if (url === pendingUrl || url === currentUrl) return;
  pendingUrl = url;
  clearTimeout(urlTimer);
  log(`manzil berildi: ${url} — brauzer sifatida tekshirilmoqda...`);

  const { ok, why } = await probe(url);
  if (!ok) {
    log(`manzil Telegram uchun yaroqsiz (${why}) — keyingi provayderga o'tamiz`);
    pendingUrl = '';
    if (child) child.kill();
    return;
  }

  currentUrl = url;
  log(`MANZIL TAYYOR: ${url}`);
  setEnvValue('PUBLIC_WEBAPP_URL', url);
  setEnvValue('PUBLIC_API_URL', url);
  log(".env yangilandi — backend 2 soniya ichida o'zi o'qib oladi");
  await setMenuButton(url);
  startWatchdog();
}

function start() {
  if (stopping) return;
  restarting = false;
  const p = PROVIDERS[providerIndex % PROVIDERS.length];
  log(`${p.name} ishga tushmoqda (port ${PORT}) — ${p.note}`);

  child = spawn(p.cmd, p.args, { stdio: ['ignore', 'pipe', 'pipe'] });

  const scan = (buf) => {
    const m = String(buf).match(p.re);
    if (m) onUrl(m[0]);
  };
  child.stdout.on('data', scan);
  child.stderr.on('data', scan);
  child.on('error', (e) => log(`${p.name} ishga tushmadi: ${e.message}`));

  clearTimeout(urlTimer);
  urlTimer = setTimeout(() => {
    if (!pendingUrl && !currentUrl && child) {
      log(`${p.name} ${URL_TIMEOUT_MS / 1000}s da manzil bermadi — keyingisiga o'tamiz`);
      child.kill();
    }
  }, URL_TIMEOUT_MS);

  child.on('exit', (code) => {
    child = null;
    clearTimeout(urlTimer);
    if (stopping) return;
    // Manzil olingan bo'lsa — o'sha provayderda qolamiz (barqaror domen saqlanadi)
    if (!currentUrl && !restarting) providerIndex++;
    log(`${p.name} to'xtadi (kod ${code}) — ${RETRY_MS / 1000}s dan keyin qayta urinish`);
    currentUrl = '';
    pendingUrl = '';
    setTimeout(start, RETRY_MS);
  });
}

function shutdown() {
  stopping = true;
  clearTimeout(urlTimer);
  clearInterval(watchTimer);
  log("to'xtatilmoqda...");
  if (child) child.kill();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

log(hasKey ? 'SSH kalit topildi — domen barqaror bo\'ladi' : 'SSH kalit yo\'q — domen almashishi mumkin');
start();
