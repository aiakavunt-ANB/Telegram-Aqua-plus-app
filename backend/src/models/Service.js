'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');
const { localized, jsonArray, slugify, normLocalized } = require('./_shared');

const Service = sequelize.define(
  'Service',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    slug: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    categoryId: { type: DataTypes.INTEGER, allowNull: true },

    title: localized(),
    shortDescription: localized(),
    description: localized(),

    price: { type: DataTypes.BIGINT, defaultValue: 0, validate: { min: 0 } },
    priceNote: localized(),   // "dan boshlab" / "bepul"
    duration: localized(),    // "1-2 soat"

    icon: { type: DataTypes.STRING(16), defaultValue: '🔧' },
    image: { type: DataTypes.TEXT, defaultValue: '' },
    includes: jsonArray(),    // [{uz,ru}] — xizmat tarkibi

    isFree: { type: DataTypes.BOOLEAN, defaultValue: false },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
    sortOrder: { type: DataTypes.INTEGER, defaultValue: 100 },
  },
  {
    tableName: 'services',
    indexes: [
      { fields: ['slug'], unique: true },
      { fields: ['category_id'] },
      { fields: ['is_active', 'sort_order'] },
    ],
    hooks: {
      beforeValidate(s) {
        ['title', 'shortDescription', 'description', 'priceNote', 'duration'].forEach((f) => {
          s[f] = normLocalized(s[f]);
        });
        if (!Array.isArray(s.includes)) s.includes = [];
        s.includes = s.includes.map(normLocalized);
        if (!s.slug) s.slug = `${slugify(s.title.uz || s.title.ru || 'xizmat')}-${Date.now().toString(36).slice(-4)}`;
      },
    },
  }
);

Service.prototype.toJSON = function toJSON() {
  const v = { ...this.get() };
  v.price = Number(v.price || 0);
  if (v.Category) v.category = v.Category;
  delete v.Category;
  return v;
};

module.exports = Service;
