'use strict';
const { config } = require('../config/default');
const logger = require('../utils/logger');

const LANG_NAME = { uz: "o'zbek (lotin)", ru: 'rus' };

const SYSTEM_PROMPT = [
  'Sen suv tozalash uskunalari sotuvchi "Aqua Plus" kompaniyasi uchun professional tarjimonsan.',
  'Marketing va texnik matnlarni tabiiy, savdoga mos tarzda tarjima qilasan.',
  'QOIDALAR:',
  '1. Faqat tarjimani qaytar — hech qanday izoh, qo\'shtirnoq yoki sarlavha qo\'shma.',
  '2. Brend nomlarini (Aqua Plus, Aquaphor, Geyser, RO, UV) o\'zgartirma.',
  '3. Raqam, o\'lcham birligi va narxlarni saqlab qol.',
  '4. Emoji va matn formatini (qator uzilishlari) saqlab qol.',
  '5. O\'zbek tiliga tarjima qilganda LOTIN alifbosidan foydalan.',
].join('\n');

async function callAnthropic(text, from, to) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': config.translate.anthropicKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.translate.anthropicModel,
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Quyidagi matnni ${LANG_NAME[from]} tilidan ${LANG_NAME[to]} tiliga tarjima qil:\n\n${text}`,
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return (data.content || []).map((c) => c.text || '').join('').trim();
}

async function callOpenAI(text, from, to) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${config.translate.openaiKey}`,
    },
    body: JSON.stringify({
      model: config.translate.openaiModel,
      temperature: 0.2,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Quyidagi matnni ${LANG_NAME[from]} tilidan ${LANG_NAME[to]} tiliga tarjima qil:\n\n${text}`,
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return (data.choices?.[0]?.message?.content || '').trim();
}

function isConfigured() {
  const p = config.translate.provider;
  if (p === 'anthropic') return Boolean(config.translate.anthropicKey);
  if (p === 'openai') return Boolean(config.translate.openaiKey);
  return false;
}

/**
 * Matnni tarjima qiladi. Kalit sozlanmagan bo'lsa { ok:false } qaytaradi —
 * admin baribir qo'lda yozishi mumkin.
 */
async function translateText(text, from, to) {
  const clean = String(text || '').trim();
  if (!clean) return { ok: true, text: '' };
  if (!['uz', 'ru'].includes(from) || !['uz', 'ru'].includes(to) || from === to) {
    return { ok: false, error: 'Til juftligi noto\'g\'ri' };
  }
  if (!isConfigured()) {
    return { ok: false, error: 'AI tarjima sozlanmagan. .env da TRANSLATE_PROVIDER va API kalitni kiriting.' };
  }

  try {
    const translated =
      config.translate.provider === 'anthropic'
        ? await callAnthropic(clean, from, to)
        : await callOpenAI(clean, from, to);
    if (!translated) return { ok: false, error: 'Tarjima bo\'sh qaytdi' };
    return { ok: true, text: translated };
  } catch (e) {
    logger.error('Tarjima xatosi:', e.message);
    return { ok: false, error: e.message };
  }
}

/** Bir nechta maydonni birdaniga tarjima qilish */
async function translateFields(fields, from, to) {
  const entries = Object.entries(fields || {});
  const out = {};
  for (const [key, value] of entries) {
    // ketma-ket — rate-limit ga tushmaslik uchun
    // eslint-disable-next-line no-await-in-loop
    const r = await translateText(value, from, to);
    out[key] = r.ok ? r.text : '';
    if (!r.ok && r.error) out[`${key}__error`] = r.error;
  }
  return out;
}

module.exports = { translateText, translateFields, isConfigured };
