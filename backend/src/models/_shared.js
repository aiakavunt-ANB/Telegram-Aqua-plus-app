'use strict';
const { DataTypes } = require('sequelize');

/** Ikki tilli matn ustuni: JSONB { uz, ru } */
const localized = (extra = {}) => ({
  type: DataTypes.JSONB,
  allowNull: false,
  defaultValue: { uz: '', ru: '' },
  ...extra,
});

const jsonArray = (extra = {}) => ({
  type: DataTypes.JSONB,
  allowNull: false,
  defaultValue: [],
  ...extra,
});

const slugify = (s = '') =>
  String(s)
    .toLowerCase()
    .replace(/[`'’ʻʼ"]/g, '')
    .replace(/[^a-z0-9Ѐ-ӿ]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `item-${Date.now().toString(36)}`;

/** { uz, ru } ni normallashtiradi — yo'q bo'lsa bo'sh satr */
const normLocalized = (v) => {
  if (!v) return { uz: '', ru: '' };
  if (typeof v === 'string') return { uz: v, ru: v };
  return { uz: String(v.uz ?? ''), ru: String(v.ru ?? '') };
};

const pickLang = (v, lang = 'uz') => {
  if (!v) return '';
  if (typeof v === 'string') return v;
  return v[lang] || v.uz || v.ru || '';
};

module.exports = { localized, jsonArray, slugify, normLocalized, pickLang, DataTypes };
