'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');
const { localized, slugify, normLocalized } = require('./_shared');

const Category = sequelize.define(
  'Category',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    // 'product' — mahsulot katalogi, 'service' — xizmatlar
    kind: { type: DataTypes.ENUM('product', 'service'), defaultValue: 'product' },
    slug: { type: DataTypes.STRING(96), allowNull: false, unique: true },
    name: localized(),
    description: localized(),
    icon: { type: DataTypes.STRING(16), defaultValue: '💧' },
    image: { type: DataTypes.TEXT, defaultValue: '' },
    sortOrder: { type: DataTypes.INTEGER, defaultValue: 100 },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  {
    tableName: 'categories',
    indexes: [{ fields: ['slug'], unique: true }, { fields: ['kind', 'is_active', 'sort_order'] }],
    hooks: {
      beforeValidate(cat) {
        cat.name = normLocalized(cat.name);
        cat.description = normLocalized(cat.description);
        if (!cat.slug) cat.slug = slugify(cat.name.uz || cat.name.ru);
      },
    },
  }
);

module.exports = Category;
