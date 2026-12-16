'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');
const { localized, jsonArray, slugify, normLocalized } = require('./_shared');

const Product = sequelize.define(
  'Product',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    slug: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    categoryId: { type: DataTypes.INTEGER, allowNull: true },

    title: localized(),
    shortDescription: localized(),
    description: localized(),

    // Narx butun son (CURRENCY birligida). 0 → "Kelishilgan holda"
    price: { type: DataTypes.BIGINT, defaultValue: 0, validate: { min: 0 } },
    oldPrice: { type: DataTypes.BIGINT, defaultValue: 0, validate: { min: 0 } },
    unit: localized(),
    badge: localized(),

    images: jsonArray(),  // string[]
    specs: jsonArray(),   // [{ label:{uz,ru}, value:{uz,ru} }]

    inStock: { type: DataTypes.BOOLEAN, defaultValue: true },
    isFeatured: { type: DataTypes.BOOLEAN, defaultValue: false },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
    sortOrder: { type: DataTypes.INTEGER, defaultValue: 100 },
    viewsCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  },
  {
    tableName: 'products',
    indexes: [
      { fields: ['slug'], unique: true },
      { fields: ['category_id'] },
      { fields: ['is_active', 'sort_order'] },
      { fields: ['is_featured'] },
    ],
    hooks: {
      beforeValidate(p) {
        ['title', 'shortDescription', 'description', 'unit', 'badge'].forEach((f) => {
          p[f] = normLocalized(p[f]);
        });
        if (!Array.isArray(p.images)) p.images = [];
        if (!Array.isArray(p.specs)) p.specs = [];
        if (!p.slug) p.slug = `${slugify(p.title.uz || p.title.ru || 'mahsulot')}-${Date.now().toString(36).slice(-4)}`;
      },
    },
  }
);

Product.prototype.toJSON = function toJSON() {
  const v = { ...this.get() };
  v.price = Number(v.price || 0);
  v.oldPrice = Number(v.oldPrice || 0);
  if (v.Category) v.category = v.Category;
  delete v.Category;
  return v;
};

module.exports = Product;
