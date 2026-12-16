'use strict';
const router = require('express').Router();
const { Op, fn, col, literal, where: sqlWhere } = require('sequelize');
const { Category, Product, Service, Order, User, Setting, sequelize } = require('../../models');
const { ORDER_STATUSES, ORDER_TYPES } = require('../../models/Order');
const { requireTelegramAuth } = require('../../middlewares/auth.middleware');
const { requireAdmin } = require('../../middlewares/admin.middleware');
const { asyncHandler } = require('../../middlewares/error.middleware');
const { notifyCustomerStatus } = require('../../services/notify');
const { config } = require('../../config/default');
const cache = require('../../utils/cache');

router.use(requireTelegramAuth, requireAdmin);

// Admin biror narsani o'zgartirsa — ommaviy kesh darhol bekor bo'ladi,
// shunda o'zgarish Mini App'da kechikmasdan ko'rinadi.
router.use((req, res, next) => {
  if (req.method === 'GET') return next();
  res.on('finish', () => {
    if (res.statusCode >= 200 && res.statusCode < 300) cache.bump();
  });
  next();
});

const snake = (s) => String(s).replace(/[A-Z]/g, (m) => '_' + m.toLowerCase());
/** JSONB ustun ichidagi matn bo'yicha qidirish (ustun nomi snake_case ga o'giriladi) */
const jsonLike = (column, key, value) =>
  sqlWhere(literal(`"${snake(column)}"->>'${key}'`), { [Op.iLike]: `%${value}%` });
const esc = (s) => String(s).replace(/[%_]/g, (m) => `\\${m}`);

/* ─────────────────────────── Dashboard ─────────────────────────── */

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const weekAgo = new Date(Date.now() - 7 * 864e5);

    const [grouped, total, today, week, users, products, services, revenue, recent] = await Promise.all([
      Order.findAll({ attributes: ['status', [fn('COUNT', col('id')), 'count']], group: ['status'], raw: true }),
      Order.count(),
      Order.count({ where: { createdAt: { [Op.gte]: startOfDay } } }),
      Order.count({ where: { createdAt: { [Op.gte]: weekAgo } } }),
      User.count(),
      Product.count({ where: { isActive: true } }),
      Service.count({ where: { isActive: true } }),
      Order.sum('totalPrice', { where: { status: 'done' } }),
      Order.findAll({ order: [['createdAt', 'DESC']], limit: 8 }),
    ]);

    res.json({
      ok: true,
      stats: {
        orders: {
          total,
          today,
          week,
          byStatus: Object.fromEntries(
            ORDER_STATUSES.map((s) => [s, Number(grouped.find((g) => g.status === s)?.count || 0)])
          ),
        },
        users,
        products,
        services,
        revenue: Number(revenue || 0),
      },
      recentOrders: recent.map((o) => o.toJSON()),
    });
  })
);

/* ─────────────────────────── Buyurtmalar ─────────────────────────── */

router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));

    const where = {};
    if (ORDER_STATUSES.includes(req.query.status)) where.status = req.query.status;
    if (ORDER_TYPES.includes(req.query.type)) where.type = req.query.type;

    if (req.query.q) {
      const q = esc(String(req.query.q).trim().slice(0, 60));
      const or = [
        { customerName: { [Op.iLike]: `%${q}%` } },
        { customerPhone: { [Op.iLike]: `%${q}%` } },
        { address: { [Op.iLike]: `%${q}%` } },
      ];
      const asNumber = Number(q);
      if (Number.isFinite(asNumber)) {
        // #1042 → id 42
        or.push({ id: asNumber > config.orderNumberBase ? asNumber - config.orderNumberBase : asNumber });
      }
      where[Op.or] = or;
    }

    const { rows, count } = await Order.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      offset: (page - 1) * limit,
      limit,
    });

    res.json({
      ok: true,
      orders: rows.map((o) => o.toJSON()),
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit),
    });
  })
);

router.get(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const order = await Order.findByPk(Number(req.params.id) || 0, {
      include: [{ model: User, attributes: ['id', 'telegramId', 'username', 'phone', 'ordersCount'] }],
    });
    if (!order) return res.status(404).json({ ok: false, error: 'Buyurtma topilmadi' });
    res.json({ ok: true, order: order.toJSON() });
  })
);

router.patch(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const order = await Order.findByPk(Number(req.params.id) || 0);
    if (!order) return res.status(404).json({ ok: false, error: 'Buyurtma topilmadi' });

    const patch = {};
    let statusChanged = false;

    const { status, adminNote } = req.body || {};
    if (status && ORDER_STATUSES.includes(status) && status !== order.status) {
      patch.status = status;
      patch.statusHistory = [
        ...(order.statusHistory || []),
        { status, at: new Date().toISOString(), by: req.telegramId },
      ];
      statusChanged = true;
    }
    if (typeof adminNote === 'string') patch.adminNote = adminNote.slice(0, 2000);

    await order.update(patch);
    if (statusChanged) notifyCustomerStatus(order).catch(() => {});

    res.json({ ok: true, order: order.toJSON() });
  })
);

router.delete(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const n = await Order.destroy({ where: { id: Number(req.params.id) || 0 } });
    if (!n) return res.status(404).json({ ok: false, error: 'Buyurtma topilmadi' });
    res.json({ ok: true });
  })
);

/* ─────────────────────── Umumiy CRUD generator ─────────────────────── */

function crud(path, Model, { include, titleField = 'title', order = [['sortOrder', 'ASC'], ['createdAt', 'DESC']] } = {}) {
  // Ro'yxat
  router.get(
    `/${path}`,
    asyncHandler(async (req, res) => {
      const where = {};
      if (req.query.kind) where.kind = req.query.kind;
      if (req.query.categoryId) where.categoryId = Number(req.query.categoryId) || null;
      if (req.query.active === 'true') where.isActive = true;
      if (req.query.active === 'false') where.isActive = false;
      if (req.query.q) {
        const q = esc(String(req.query.q).trim().slice(0, 60));
        where[Op.or] = [
          jsonLike(titleField, 'uz', q),
          jsonLike(titleField, 'ru', q),
          { slug: { [Op.iLike]: `%${q}%` } },
        ];
      }

      const items = await Model.findAll({ where, order, ...(include ? { include } : {}) });
      res.json({ ok: true, items: items.map((i) => i.toJSON()), total: items.length });
    })
  );

  // Bitta yozuv
  router.get(
    `/${path}/:id`,
    asyncHandler(async (req, res) => {
      const item = await Model.findByPk(Number(req.params.id) || 0);
      if (!item) return res.status(404).json({ ok: false, error: 'Topilmadi' });
      res.json({ ok: true, item: item.toJSON() });
    })
  );

  // Yaratish
  router.post(
    `/${path}`,
    asyncHandler(async (req, res) => {
      const body = { ...req.body };
      delete body.id;
      delete body.createdAt;
      delete body.updatedAt;
      delete body.category;
      const item = await Model.create(body);
      res.status(201).json({ ok: true, item: item.toJSON() });
    })
  );

  // Tahrirlash
  router.patch(
    `/${path}/:id`,
    asyncHandler(async (req, res) => {
      const item = await Model.findByPk(Number(req.params.id) || 0);
      if (!item) return res.status(404).json({ ok: false, error: 'Topilmadi' });

      const body = { ...req.body };
      delete body.id;
      delete body.createdAt;
      delete body.updatedAt;
      delete body.category;
      await item.update(body);
      res.json({ ok: true, item: item.toJSON() });
    })
  );

  // O'chirish
  router.delete(
    `/${path}/:id`,
    asyncHandler(async (req, res) => {
      const n = await Model.destroy({ where: { id: Number(req.params.id) || 0 } });
      if (!n) return res.status(404).json({ ok: false, error: 'Topilmadi' });
      res.json({ ok: true });
    })
  );

  // Tartibni ommaviy yangilash: body { order: [{ id, sortOrder }] }
  router.post(
    `/${path}/reorder`,
    asyncHandler(async (req, res) => {
      const list = Array.isArray(req.body?.order) ? req.body.order : [];
      await sequelize.transaction(async (tx) => {
        for (const row of list) {
          const id = Number(row.id);
          if (!id) continue;
          // eslint-disable-next-line no-await-in-loop
          await Model.update({ sortOrder: Number(row.sortOrder) || 0 }, { where: { id }, transaction: tx });
        }
      });
      res.json({ ok: true, updated: list.length });
    })
  );
}

crud('categories', Category, { titleField: 'name' });
crud('products', Product, { include: [{ model: Category, attributes: ['id', 'slug', 'name', 'icon'] }] });
crud('services', Service, { include: [{ model: Category, attributes: ['id', 'slug', 'name', 'icon'] }] });

/** Kategoriyani ichidagilar bilan birga o'chirish */
router.delete(
  '/categories/:id/with-items',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id) || 0;
    const result = await sequelize.transaction(async (tx) => {
      const p = await Product.destroy({ where: { categoryId: id }, transaction: tx });
      const s = await Service.destroy({ where: { categoryId: id }, transaction: tx });
      await Category.destroy({ where: { id }, transaction: tx });
      return { p, s };
    });
    res.json({ ok: true, deletedProducts: result.p, deletedServices: result.s });
  })
);

/* ─────────────────────────── Sozlamalar ─────────────────────────── */

router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const rows = await Setting.findAll({ order: [['group', 'ASC'], ['key', 'ASC']], raw: true });
    res.json({ ok: true, settings: rows, map: await Setting.getMap() });
  })
);

router.put(
  '/settings',
  asyncHandler(async (req, res) => {
    const pairs = req.body?.settings;
    if (!pairs || typeof pairs !== 'object' || Array.isArray(pairs)) {
      return res.status(400).json({ ok: false, error: 'settings obyekti kerak' });
    }
    if (Object.keys(pairs).length > 100) return res.status(400).json({ ok: false, error: "Juda ko'p maydon" });
    res.json({ ok: true, map: await Setting.setMany(pairs) });
  })
);

router.delete(
  '/settings/:key',
  asyncHandler(async (req, res) => {
    const n = await Setting.destroy({ where: { key: String(req.params.key) } });
    if (!n) return res.status(404).json({ ok: false, error: 'Topilmadi' });
    res.json({ ok: true });
  })
);

/* ─────────────────────── Foydalanuvchilar ─────────────────────── */

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 30);

    const where = {};
    if (req.query.q) {
      const q = esc(String(req.query.q).trim().slice(0, 60));
      where[Op.or] = [
        { firstName: { [Op.iLike]: `%${q}%` } },
        { username: { [Op.iLike]: `%${q}%` } },
        { phone: { [Op.iLike]: `%${q}%` } },
      ];
    }

    const { rows, count } = await User.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      offset: (page - 1) * limit,
      limit,
    });

    res.json({ ok: true, users: rows.map((u) => u.toJSON()), total: count, page, pages: Math.ceil(count / limit) });
  })
);

router.patch(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const user = await User.findByPk(Number(req.params.id) || 0);
    if (!user) return res.status(404).json({ ok: false, error: 'Topilmadi' });
    if (typeof req.body?.isBlocked === 'boolean') await user.update({ isBlocked: req.body.isBlocked });
    res.json({ ok: true, user: user.toJSON() });
  })
);

module.exports = router;
