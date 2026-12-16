'use strict';
const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { Order } = require('../../models');
const { createOrder } = require('../../services/orderService');
const { notifyAdminsAboutOrder, notifyCustomerOrderReceived } = require('../../services/notify');
const { requireTelegramAuth } = require('../../middlewares/auth.middleware');
const { asyncHandler } = require('../../middlewares/error.middleware');
const logger = require('../../utils/logger');

// Spamdan himoya: HAR BIR FOYDALANUVCHI uchun 15 daqiqada 8 ta buyurtma.
//
// Muhim: Mini App so'rovlari Next.js proxy orqali keladi, shuning uchun server
// uchun hamma mijozning IP manzili bir xil ko'rinadi. IP bo'yicha hisoblansa,
// 8 ta buyurtmadan keyin BARCHA mijozlar bloklanib qolardi. Shu sababli
// limit Telegram foydalanuvchisi bo'yicha yuritiladi.
const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.telegramId ? 'tg:' + req.telegramId : 'ip:' + (req.ip || 'unknown')),
  // Formani xato to'ldirish kvotani yemasin — faqat muvaffaqiyatli buyurtma hisoblanadi
  skipFailedRequests: true,
  message: { ok: false, error: "Juda ko'p buyurtma yuborildi. Biroz kuting." },
});

/** POST /api/orders — yangi buyurtma */
router.post(
  '/',
  requireTelegramAuth,
  orderLimiter,
  asyncHandler(async (req, res) => {
    const order = await createOrder({
      ...req.body,
      telegramId: req.telegramId, // mijoz yuborgan telegramId ga ishonmaymiz
    });

    // Adminga xabar — javobni ushlab turmaslik uchun fonda
    notifyAdminsAboutOrder(order)
      .then(({ sent }) => {
        if (sent) order.update({ notifiedAt: new Date() }).catch(() => {});
      })
      .catch((e) => logger.error('notifyAdmins:', e.message));
    // Mijozga "yuborildi" deymiz; "qabul qilindi" admin tugmani bosganda ketadi
    notifyCustomerOrderReceived(order).catch(() => {});

    const o = order.toJSON();
    res.status(201).json({
      ok: true,
      order: { id: o.id, orderNumber: o.orderNumber, status: o.status, totalPrice: o.totalPrice },
    });
  })
);

/** GET /api/orders/my */
router.get(
  '/my',
  requireTelegramAuth,
  asyncHandler(async (req, res) => {
    const rows = await Order.findAll({
      where: { telegramId: req.telegramId },
      order: [['createdAt', 'DESC']],
      limit: 50,
    });
    res.json({ ok: true, orders: rows.map((r) => r.toJSON()) });
  })
);

/** GET /api/orders/my/:id */
router.get(
  '/my/:id',
  requireTelegramAuth,
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({
      where: { id: Number(req.params.id) || 0, telegramId: req.telegramId },
    });
    if (!order) return res.status(404).json({ ok: false, error: 'Buyurtma topilmadi' });
    res.json({ ok: true, order: order.toJSON() });
  })
);

module.exports = router;
