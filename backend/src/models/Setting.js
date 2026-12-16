'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

/**
 * Sayt kontenti / sozlamalari — kalit-qiymat.
 * value JSONB: satr, son, massiv yoki { uz, ru } bo'lishi mumkin.
 */
const Setting = sequelize.define(
  'Setting',
  {
    key: { type: DataTypes.STRING(96), primaryKey: true },
    value: { type: DataTypes.JSONB, allowNull: false, defaultValue: '' },
    group: { type: DataTypes.STRING(32), defaultValue: 'general' },
    localized: { type: DataTypes.BOOLEAN, defaultValue: false },
    label: { type: DataTypes.STRING(160), defaultValue: '' },
  },
  { tableName: 'settings', indexes: [{ fields: ['group'] }] }
);

/** Barcha sozlamalarni { key: value } ko'rinishida qaytaradi */
Setting.getMap = async function getMap() {
  const rows = await Setting.findAll({ raw: true });
  return rows.reduce((acc, r) => ((acc[r.key] = r.value), acc), {});
};

/** Bir nechta kalitni birdaniga saqlaydi */
Setting.setMany = async function setMany(pairs) {
  const entries = Object.entries(pairs || {});
  for (const [key, value] of entries) {
    const group = key.split('.')[0];
    const isLoc = Boolean(value) && typeof value === 'object' && !Array.isArray(value) && ('uz' in value || 'ru' in value);
    // eslint-disable-next-line no-await-in-loop
    await Setting.upsert({ key, value, group, localized: isLoc });
  }
  return Setting.getMap();
};

module.exports = Setting;
