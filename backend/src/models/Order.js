'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/connection');
const { jsonArray } = require('./_shared');
const { config } = require('../config/default');

const ORDER_STATUSES = ['new', 'confirmed', 'in_progress', 'done', 'cancelled'];
const ORDER_TYPES = ['product', 'service', 'consultation'];

const Order = sequelize.define(
  'Order',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    type: { type: DataTypes.ENUM(...ORDER_TYPES), defaultValue: 'product' },
    userId: { type: DataTypes.INTEGER, allowNull: true },
    telegramId: { type: DataTypes.BIGINT, allowNull: true },
    language: { type: DataTypes.STRING(2), defaultValue: 'uz' },

    // ── Mijoz ma'lumotlari ──
    customerName: { type: DataTypes.STRING(120), allowNull: false },
    customerPhone: { type: DataTypes.STRING(32), allowNull: false },
    region: { type: DataTypes.STRING(96), defaultValue: '' },
    district: { type: DataTypes.STRING(96), defaultValue: '' },
    address: { type: DataTypes.STRING(400), defaultValue: '' },
    preferredDate: { type: DataTypes.STRING(20), defaultValue: '' },
    preferredTime: { type: DataTypes.STRING(32), defaultValue: '' },
    comment: { type: DataTypes.TEXT, defaultValue: '' },

    // ── Tarkibi (buyurtma paytidagi snapshot) ──
    items: jsonArray(),
    totalPrice: { type: DataTypes.BIGINT, defaultValue: 0 },

    status: { type: DataTypes.ENUM(...ORDER_STATUSES), defaultValue: 'new' },
    statusHistory: jsonArray(),
    adminNote: { type: DataTypes.TEXT, defaultValue: '' },
    notifiedAt: { type: DataTypes.DATE, allowNull: true },
  },
  {
    tableName: 'orders',
    indexes: [
      { fields: ['status'] },
      { fields: ['type'] },
      { fields: ['telegram_id'] },
      { fields: ['created_at'] },
    ],
    hooks: {
      beforeCreate(order) {
        if (!Array.isArray(order.statusHistory) || !order.statusHistory.length) {
          order.statusHistory = [{ status: order.status || 'new', at: new Date().toISOString(), by: null }];
        }
      },
    },
  }
);

/** Mijozga ko'rinadigan buyurtma raqami */
Order.prototype.getOrderNumber = function getOrderNumber() {
  return config.orderNumberBase + Number(this.id);
};

Order.prototype.toJSON = function toJSON() {
  const v = { ...this.get() };
  v.orderNumber = config.orderNumberBase + Number(v.id);
  v.totalPrice = Number(v.totalPrice || 0);
  v.telegramId = v.telegramId == null ? null : Number(v.telegramId);
  // Frontend qulayligi uchun mijoz ma'lumotlarini guruhlab beramiz
  v.customer = {
    name: v.customerName,
    phone: v.customerPhone,
    region: v.region,
    district: v.district,
    address: v.address,
    preferredDate: v.preferredDate,
    preferredTime: v.preferredTime,
    comment: v.comment,
  };
  return v;
};

Order.STATUSES = ORDER_STATUSES;
Order.TYPES = ORDER_TYPES;

module.exports = Order;
module.exports.ORDER_STATUSES = ORDER_STATUSES;
module.exports.ORDER_TYPES = ORDER_TYPES;
