'use strict';

/** Bot uchun matnlar (Mini App o'z i18n fayliga ega) */
const texts = {
  uz: {
    chooseLanguage: '🌐 Tilni tanlang / Выберите язык',
    languageSet: '✅ Til o\'zgartirildi: O\'zbekcha',
    welcome: (name) =>
      `Assalomu alaykum${name ? `, ${name}` : ''}! 👋\n\n` +
      `💧 *Aqua Plus* — toza suv mutaxassislari.\n\n` +
      `Biz quyidagilarni taklif etamiz:\n` +
      `• Suv tozalash qurilmalarini sotish\n` +
      `• Filtrlarni almashtirish\n` +
      `• Texnik xizmat va ta'mirlash\n` +
      `• Uyga professional o'rnatish\n` +
      `• Bepul konsultatsiya\n\n` +
      `Katalogni ko'rish va buyurtma berish uchun pastdagi tugmani bosing 👇`,
    openApp: '🛒 Katalogni ochish',
    contact: '📞 Aloqa',
    about: 'ℹ️ Biz haqimizda',
    changeLanguage: '🌐 Tilni o\'zgartirish',
    myOrders: '📋 Buyurtmalarim',
    sharePhone: '📱 Raqamni yuborish',
    phoneSaved: '✅ Raqamingiz saqlandi. Rahmat!',
    askPhone: 'Tez bog\'lanishimiz uchun telefon raqamingizni yuboring:',
    contactInfo: (s) =>
      `✈️ *Aloqa*\n\n` +
      `Telegram: ${s.telegram}\n` +
      `Manzil: ${s.address}\n` +
      `Ish vaqti: ${s.workHours}`,
    noOrders: 'Sizda hali buyurtmalar yo\'q.',
    ordersTitle: '📋 *Buyurtmalaringiz*',
    helpUnknown: 'Buyruq tushunarsiz. Katalogni ochish uchun tugmadan foydalaning 👇',
    orderStatusChanged: (n, s) => `🔔 Buyurtma #${n} holati o'zgardi: *${s}*`,
    adminPanel: '⚙️ Admin panel',
    admTitle: '⚙️ *Admin panel*',
    admTotal: (n) => 'Jami buyurtma: *' + n + '*',
    admEarned: (sum) => 'Bajarilgan buyurtmalar summasi: *' + sum + '*',
    admPickStatus: 'Qaysi buyurtmalarni ko\'rasiz?',
    admAll: '📋 Barcha buyurtmalar',
    admOrders: 'buyurtmalar',
    admRefresh: '🔄 Yangilash',
    admBack: '⬅️ Orqaga',
    admBackToList: '⬅️ Ro\'yxatga',
    admPickOrder: 'Batafsil ko\'rish uchun buyurtmani tanlang:',
    admEmpty: 'Bu bo\'limda buyurtma yo\'q.',
    admStatus: 'Holat',
    admNotFound: 'Buyurtma topilmadi',
    admBadStatus: 'Noto\'g\'ri holat',
    admDenied: '🔒 Bu bo\'lim faqat administrator uchun',
    statuses: {
      new: 'Yangi',
      confirmed: 'Tasdiqlandi',
      in_progress: 'Jarayonda',
      done: 'Bajarildi',
      cancelled: 'Bekor qilindi',
    },
    // Buyurtma YUBORILGANDA (hali admin ko'rmagan)
    orderReceived: (n) =>
      `📨 Buyurtmangiz yuborildi!\n\nBuyurtma raqami: *#${n}*\n\n` +
      `Tez orada ko'rib chiqamiz va tasdiqlaymiz.`,
    // Admin QABUL QILGANDA
    orderAccepted: (n) =>
      `✅ Buyurtmangiz qabul qilindi!\n\nBuyurtma raqami: *#${n}*\n\n` +
      `Operatorimiz tez orada siz bilan bog'lanadi. Rahmat! 💙`,
    // Admin RAD ETGANDA — holat nomi emas, aniq gap kerak
    orderRejected: (n) =>
      `❌ Buyurtmangiz rad etildi.\n\nBuyurtma raqami: *#${n}*\n\n` +
      `Savollaringiz bo'lsa biz bilan bog'laning.`,
    // Ish boshlanganda
    orderInProgress: (n) =>
      `🚚 Buyurtmangiz bajarilmoqda.\n\nBuyurtma raqami: *#${n}*`,
    // Tugaganda
    orderDone: (n) =>
      `🏁 Buyurtmangiz bajarildi!\n\nBuyurtma raqami: *#${n}*\n\n` +
      `Xizmatimizdan foydalanganingiz uchun rahmat! 💙`,
  },

  ru: {
    chooseLanguage: '🌐 Tilni tanlang / Выберите язык',
    languageSet: '✅ Язык изменён: Русский',
    welcome: (name) =>
      `Здравствуйте${name ? `, ${name}` : ''}! 👋\n\n` +
      `💧 *Aqua Plus* — специалисты по чистой воде.\n\n` +
      `Мы предлагаем:\n` +
      `• Продажу систем очистки воды\n` +
      `• Замену фильтров\n` +
      `• Техническое обслуживание и ремонт\n` +
      `• Профессиональный монтаж на дому\n` +
      `• Бесплатную консультацию\n\n` +
      `Нажмите кнопку ниже, чтобы открыть каталог и оформить заказ 👇`,
    openApp: '🛒 Открыть каталог',
    contact: '📞 Контакты',
    about: 'ℹ️ О нас',
    changeLanguage: '🌐 Сменить язык',
    myOrders: '📋 Мои заказы',
    sharePhone: '📱 Отправить номер',
    phoneSaved: '✅ Ваш номер сохранён. Спасибо!',
    askPhone: 'Отправьте ваш номер телефона, чтобы мы могли быстро связаться:',
    contactInfo: (s) =>
      `✈️ *Контакты*\n\n` +
      `Telegram: ${s.telegram}\n` +
      `Адрес: ${s.address}\n` +
      `Время работы: ${s.workHours}`,
    noOrders: 'У вас пока нет заказов.',
    ordersTitle: '📋 *Ваши заказы*',
    helpUnknown: 'Команда не распознана. Используйте кнопку, чтобы открыть каталог 👇',
    orderStatusChanged: (n, s) => `🔔 Статус заказа #${n} изменён: *${s}*`,
    adminPanel: '⚙️ Админ-панель',
    admTitle: '⚙️ *Админ-панель*',
    admTotal: (n) => 'Всего заказов: *' + n + '*',
    admEarned: (sum) => 'Сумма выполненных заказов: *' + sum + '*',
    admPickStatus: 'Какие заказы показать?',
    admAll: '📋 Все заказы',
    admOrders: 'заказы',
    admRefresh: '🔄 Обновить',
    admBack: '⬅️ Назад',
    admBackToList: '⬅️ К списку',
    admPickOrder: 'Выберите заказ для подробностей:',
    admEmpty: 'В этом разделе заказов нет.',
    admStatus: 'Статус',
    admNotFound: 'Заказ не найден',
    admBadStatus: 'Неверный статус',
    admDenied: '🔒 Этот раздел только для администратора',
    statuses: {
      new: 'Новый',
      confirmed: 'Подтверждён',
      in_progress: 'В работе',
      done: 'Выполнен',
      cancelled: 'Отменён',
    },
    orderReceived: (n) =>
      `📨 Ваш заказ отправлен!\n\nНомер заказа: *#${n}*\n\n` +
      `Мы скоро его рассмотрим и подтвердим.`,
    orderAccepted: (n) =>
      `✅ Ваш заказ принят!\n\nНомер заказа: *#${n}*\n\n` +
      `Наш оператор свяжется с вами в ближайшее время. Спасибо! 💙`,
    orderRejected: (n) =>
      `❌ Ваш заказ отклонён.\n\nНомер заказа: *#${n}*\n\n` +
      `Если у вас есть вопросы, свяжитесь с нами.`,
    orderInProgress: (n) =>
      `🚚 Ваш заказ выполняется.\n\nНомер заказа: *#${n}*`,
    orderDone: (n) =>
      `🏁 Ваш заказ выполнен!\n\nНомер заказа: *#${n}*\n\n` +
      `Спасибо, что воспользовались нашими услугами! 💙`,
  },
};

const t = (lang, key, ...args) => {
  const pack = texts[lang] || texts.uz;
  const val = key.split('.').reduce((o, k) => (o ? o[k] : undefined), pack);
  return typeof val === 'function' ? val(...args) : val ?? key;
};

module.exports = { texts, t };
