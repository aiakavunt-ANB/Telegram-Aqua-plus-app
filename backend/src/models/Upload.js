'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

/**
 * Admin yuklagan rasmlar — BAZADA saqlanadi, diskda emas.
 *
 * Nega: Render, Railway va shunga o'xshash bepul hostinglarda disk vaqtinchalik.
 * Server qayta ishga tushsa yoki yangi versiya chiqsa, diskdagi hamma narsa
 * o'chib ketadi. Rasmlar bazada tursa, ular doimiy saqlanadi va hostingni
 * almashtirganda ham yo'qolmaydi.
 */
const Upload = sequelize.define(
  'Upload',
  {
    name: { type: DataTypes.STRING(128), primaryKey: true },
    mime: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'image/webp' },
    size: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    data: { type: DataTypes.BLOB, allowNull: false },
  },
  { tableName: 'uploads', timestamps: true, updatedAt: false }
);

module.exports = Upload;
