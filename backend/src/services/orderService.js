'use strict';
const { z } = require('zod');
const { Op } = require('sequelize');
const { Order, Product, Service, User, sequelize } = require('../models');
const logger = require('../utils/logger');

const PHONE_RE = /^\+?[0-9\s()\-]{7,20}$/;

const itemSchema = z.object({
  kind: z.enum(['product', 'service']),
  id: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
});

const orderSchema = z.object({
  type: z.enum(['product', 'service', 'consultation']).default('product'),
  language: z.enum(['uz', 'ru']).default('uz'),
  telegramId: z.coerce.number().int().positive().optional(),
  customer: z.object({
    name: z.string().trim().min(2, 'Ism juda qisqa').max(120),
    phone: z.string().trim().regex(PHONE_RE, "Telefon raqami noto'g'ri").max(32),
    region: z.string().trim().max(96).default(''),
    district: z.string().trim().max(96).default(''),
    address: z.string().trim().max(400).default(''),
    preferredDate: z.string().trim().max(20).default(''),
    preferredTime: z.string().trim().max(32).default(''),
    comment: z.string().trim().max(1000).default(''),
  }),
  items: z.array(itemSchema).max(30).default([]),
});

class ValidationError extends Error {
  constructor(issues) {
    super("Ma'lumotlar noto'g'ri");
    this.name = 'ValidationError';
    this.status = 422;
    this.issues = issues;
  }
}

/**
 * Buyurtma yaratadi.
 * MUHIM: narx va nomlar MIJOZDAN emas, BAZADAN olinadi — narxni qalbakilashtirib bo'lmaydi.
 */
async function createOrder(raw) {
  const parsed = orderSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })));
  }
  const data = parsed.data;

  if (data.type !== 'consultation' && data.items.length === 0) {
    throw new ValidationError([{ path: 'items', message: "Savat bo'sh" }]);
  }

  // ── Mahsulot/xizmatlarni bazadan olish ──
  const productIds = [...new Set(data.items.filter((i) => i.kind === 'product').map((i) => i.id))];
  const serviceIds = [...new Set(data.items.filter((i) => i.kind === 'service').map((i) => i.id))];

  const [products, services] = await Promise.all([
    productIds.length
      ? Product.findAll({ where: { id: { [Op.in]: productIds }, isActive: true }, raw: true })
      : [],
    serviceIds.length
      ? Service.findAll({ where: { id: { [Op.in]: serviceIds }, isActive: true }, raw: true })
      : [],
  ]);

  const found = new Map();
  products.forEach((p) => found.set(`product:${p.id}`, p));
  services.forEach((s) => found.set(`service:${s.id}`, s));

  const items = [];
  for (const it of data.items) {
    const row = found.get(`${it.kind}:${it.id}`);
    if (!row) {
      throw new ValidationError([
        { path: 'items', message: `Topilmadi yoki faol emas: ${it.kind} #${it.id}` },
      ]);
    }
    items.push({
      kind: it.kind,
      refId: row.id,
      title: { uz: row.title?.uz || '', ru: row.title?.ru || '' },
      price: Number(row.price || 0),
      quantity: it.quantity,
      image: it.kind === 'product' ? row.images?.[0] || '' : row.image || '',
    });
  }

  const totalPrice = items.reduce((s, i) => s + i.price * i.quantity, 0);

  // ── Foydalanuvchini bog'lash + buyurtmani yaratish (bitta tranzaksiyada) ──
  return sequelize.transaction(async (tx) => {
    let user = null;
    if (data.telegramId) {
      [user] = await User.findOrCreate({
        where: { telegramId: data.telegramId },
        defaults: { telegramId: data.telegramId, language: data.language },
        transaction: tx,
      });
      if (user.isBlocked) {
        const err = new Error('Foydalanuvchi bloklangan');
        err.status = 403;
        throw err;
      }
      const patch = { lastSeenAt: new Date(), ordersCount: (user.ordersCount || 0) + 1 };
      if (data.language) patch.language = data.language;
      if (!user.phone && data.customer.phone) patch.phone = data.customer.phone;
      await user.update(patch, { transaction: tx });
    }

    const c = data.customer;
    const order = await Order.create(
      {
        type: data.type,
        language: data.language,
        telegramId: data.telegramId || null,
        userId: user?.id || null,
        customerName: c.name,
        customerPhone: c.phone,
        region: c.region,
        district: c.district,
        address: c.address,
        preferredDate: c.preferredDate,
        preferredTime: c.preferredTime,
        comment: c.comment,
        items,
        totalPrice,
      },
      { transaction: tx }
    );

    logger.info(`Yangi buyurtma #${order.getOrderNumber()} (${order.type}) — ${totalPrice}`);
    return order;
  });
}

module.exports = { createOrder, orderSchema, ValidationError };
