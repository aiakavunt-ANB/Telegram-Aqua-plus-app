'use strict';
const router = require('express').Router();
const { Op, fn, col, where: sqlWhere, literal } = require('sequelize');
const { Category, Product, Service, Setting } = require('../../models');
const { asyncHandler } = require('../../middlewares/error.middleware');
const cache = require('../../utils/cache');

const catInclude = { model: Category, attributes: ['id', 'slug', 'name', 'icon'] };

const byIdOrSlug = (v) => (/^\d+$/.test(String(v)) ? { id: Number(v) } : { slug: String(v).toLowerCase() });

/** JSONB ichidagi matn bo'yicha qidirish */
const snake = (s) => String(s).replace(/[A-Z]/g, (m) => '_' + m.toLowerCase());
/** JSONB ustun ichidagi matn bo'yicha qidirish (ustun nomi snake_case ga o'giriladi) */
const jsonLike = (column, key, value) =>
  sqlWhere(literal(`"${snake(column)}"->>'${key}'`), { [Op.iLike]: `%${value}%` });

/**
 * GET /api/catalog/version — kontent o'zgarganini bilish uchun eng yengil so'rov.
 *
 * Ochiq turgan Mini App shuni vaqti-vaqti bilan so'raydi. Raqam o'zgargan bo'lsa,
 * demak admin biror narsani tahrirlagan — ilova o'zini yangilaydi.
 * Javob bir necha bayt, bazaga umuman murojaat qilinmaydi.
 */
router.get('/version', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, v: cache.getVersion() });
});

/** GET /api/catalog/bootstrap — bosh sahifa uchun hamma narsa bitta so'rovda */
router.get(
  '/bootstrap',
  asyncHandler(async (_req, res) => {
    // Xotira keshi: sekin tunnel ortida har so'rovda bazaga bormaymiz.
    // Admin o'zgartirsa cache.bump() keshni darhol bekor qiladi.
    const payload = await cache.remember('bootstrap', 30_000, async () => {
      const [categories, featured, services, settings] = await Promise.all([
        Category.findAll({ where: { isActive: true }, order: [['kind', 'ASC'], ['sortOrder', 'ASC']] }),
        Product.findAll({
          where: { isActive: true, isFeatured: true },
          order: [['sortOrder', 'ASC']],
          limit: 12,
          include: [catInclude],
        }),
        Service.findAll({ where: { isActive: true }, order: [['sortOrder', 'ASC']] }),
        Setting.getMap(),
      ]);

      return {
        ok: true,
        categories: categories.map((c) => c.toJSON()),
        featured: featured.map((p) => p.toJSON()),
        services: services.map((s) => s.toJSON()),
        settings,
      };
    });

    // Brauzer o'zgarmagan kontentni qayta yuklamasin (304 — bir necha bayt)
    res.set('Cache-Control', 'no-cache');
    res.json(payload);
  })
);

/** GET /api/catalog/categories?kind=product|service */
router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const where = { isActive: true };
    if (req.query.kind === 'product' || req.query.kind === 'service') where.kind = req.query.kind;
    const categories = await Category.findAll({ where, order: [['sortOrder', 'ASC']] });
    res.json({ ok: true, categories: categories.map((c) => c.toJSON()) });
  })
);

/** GET /api/catalog/products?category=&q=&featured=&page=&limit= */
router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(60, Math.max(1, Number(req.query.limit) || 24));

    const where = { isActive: true };

    if (req.query.category) {
      const cat = await Category.findOne({ where: { ...byIdOrSlug(req.query.category), isActive: true } });
      if (!cat) return res.json({ ok: true, products: [], total: 0, page, limit, pages: 0 });
      where.categoryId = cat.id;
    }
    if (req.query.featured === 'true') where.isFeatured = true;

    if (req.query.q) {
      const q = String(req.query.q).trim().slice(0, 60);
      where[Op.or] = [
        jsonLike('title', 'uz', q),
        jsonLike('title', 'ru', q),
        jsonLike('shortDescription', 'uz', q),
        jsonLike('shortDescription', 'ru', q),
      ];
    }

    const { rows, count } = await Product.findAndCountAll({
      where,
      order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']],
      offset: (page - 1) * limit,
      limit,
      include: [catInclude],
      distinct: true,
    });

    res.json({
      ok: true,
      products: rows.map((p) => p.toJSON()),
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit),
    });
  })
);

/** GET /api/catalog/products/:idOrSlug */
router.get(
  '/products/:idOrSlug',
  asyncHandler(async (req, res) => {
    const product = await Product.findOne({
      where: { ...byIdOrSlug(req.params.idOrSlug), isActive: true },
      include: [catInclude],
    });
    if (!product) return res.status(404).json({ ok: false, error: 'Mahsulot topilmadi' });

    Product.increment('viewsCount', { by: 1, where: { id: product.id } }).catch(() => {});

    const related = product.categoryId
      ? await Product.findAll({
          where: { id: { [Op.ne]: product.id }, categoryId: product.categoryId, isActive: true },
          limit: 6,
          order: [['sortOrder', 'ASC']],
        })
      : [];

    res.json({ ok: true, product: product.toJSON(), related: related.map((p) => p.toJSON()) });
  })
);

/** GET /api/catalog/services */
router.get(
  '/services',
  asyncHandler(async (req, res) => {
    const where = { isActive: true };
    if (req.query.category) {
      const cat = await Category.findOne({ where: byIdOrSlug(req.query.category) });
      if (cat) where.categoryId = cat.id;
    }
    const services = await Service.findAll({ where, order: [['sortOrder', 'ASC']] });
    res.json({ ok: true, services: services.map((s) => s.toJSON()) });
  })
);

/** GET /api/catalog/services/:idOrSlug */
router.get(
  '/services/:idOrSlug',
  asyncHandler(async (req, res) => {
    const service = await Service.findOne({ where: { ...byIdOrSlug(req.params.idOrSlug), isActive: true } });
    if (!service) return res.status(404).json({ ok: false, error: 'Xizmat topilmadi' });
    res.json({ ok: true, service: service.toJSON() });
  })
);

/** GET /api/catalog/settings — sayt kontenti */
router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    res.json({ ok: true, settings: await Setting.getMap() });
  })
);

module.exports = router;
