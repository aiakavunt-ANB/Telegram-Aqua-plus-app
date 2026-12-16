'use strict';
const { sequelize, Sequelize } = require('../database/connection');

const User = require('./User');
const Category = require('./Category');
const Product = require('./Product');
const Service = require('./Service');
const Order = require('./Order');
const Setting = require('./Setting');
const Upload = require('./Upload');

/* ─────────────────────────── Bog'lanishlar ─────────────────────────── */

Category.hasMany(Product, { foreignKey: 'categoryId', onDelete: 'SET NULL' });
Product.belongsTo(Category, { foreignKey: 'categoryId' });

Category.hasMany(Service, { foreignKey: 'categoryId', onDelete: 'SET NULL' });
Service.belongsTo(Category, { foreignKey: 'categoryId' });

User.hasMany(Order, { foreignKey: 'userId', onDelete: 'SET NULL' });
Order.belongsTo(User, { foreignKey: 'userId' });

module.exports = { sequelize, Sequelize, User, Category, Product, Service, Order, Setting, Upload };
