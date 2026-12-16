'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');

const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    telegramId: { type: DataTypes.BIGINT, allowNull: false, unique: true },
    firstName: { type: DataTypes.STRING(128), defaultValue: '' },
    lastName: { type: DataTypes.STRING(128), defaultValue: '' },
    username: { type: DataTypes.STRING(64), defaultValue: '' },
    // '' — til hali tanlanmagan
    language: { type: DataTypes.STRING(2), defaultValue: '' },
    phone: { type: DataTypes.STRING(32), defaultValue: '' },
    role: { type: DataTypes.ENUM('user', 'admin'), defaultValue: 'user' },
    isBlocked: { type: DataTypes.BOOLEAN, defaultValue: false },
    lastSeenAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    ordersCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  },
  {
    tableName: 'users',
    indexes: [{ fields: ['telegram_id'], unique: true }, { fields: ['created_at'] }],
  }
);

// BIGINT pg da string bo'lib keladi → number ga aylantiramiz
User.prototype.toJSON = function toJSON() {
  const v = { ...this.get() };
  v.telegramId = Number(v.telegramId);
  return v;
};

module.exports = User;
