'use strict';
/**
 * Boshlang'ich ma'lumotlar.
 *   npm run seed         — bo'sh bo'lsa to'ldiradi (mavjudiga tegmaydi)
 *   npm run seed:reset   — katalogni tozalab, qaytadan to'ldiradi
 *
 * Bu ma'lumotlarning HAMMASINI admin panel orqali o'zgartirish mumkin.
 */
const { connectDatabase, syncDatabase, closeDatabase } = require('./database/connection');
const { Category, Product, Service, Setting } = require('./models');
const logger = require('./utils/logger');

const L = (uz, ru) => ({ uz, ru });

/* ───────────────────────────── Kategoriyalar ───────────────────────────── */

const categories = [
  {
    slug: 'osmos',
    kind: 'product',
    icon: '💧',
    sortOrder: 10,
    name: L('Teskari osmos tizimlari', 'Системы обратного осмоса'),
    description: L(
      'Suvni 5–8 bosqichda chuqur tozalovchi, ichimlik sifatiga yetkazuvchi tizimlar.',
      'Системы глубокой 5–8-ступенчатой очистки воды до питьевого качества.'
    ),
  },
  {
    slug: 'magistral-filtrlar',
    kind: 'product',
    icon: '🚿',
    sortOrder: 20,
    name: L('Magistral filtrlar', 'Магистральные фильтры'),
    description: L(
      "Butun uy bo'ylab suvni qum, zang va mexanik aralashmalardan tozalaydi.",
      'Очищают воду во всём доме от песка, ржавчины и механических примесей.'
    ),
  },
  {
    slug: 'yumshatgichlar',
    kind: 'product',
    icon: '🧂',
    sortOrder: 30,
    name: L('Suv yumshatgichlar', 'Умягчители воды'),
    description: L(
      'Qattiq suvni yumshatadi, quvur va texnikani ohakdan saqlaydi.',
      'Умягчают жёсткую воду, защищают трубы и технику от накипи.'
    ),
  },
  {
    slug: 'filtr-kozalar',
    kind: 'product',
    icon: '🫗',
    sortOrder: 40,
    name: L("Filtr-ko'zalar", 'Фильтры-кувшины'),
    description: L(
      "O'rnatishsiz, arzon va qulay yechim — ijara kvartira va ofis uchun.",
      'Недорогое и удобное решение без монтажа — для съёмной квартиры и офиса.'
    ),
  },
  {
    slug: 'kartrijlar',
    kind: 'product',
    icon: '🔁',
    sortOrder: 50,
    name: L('Almashtiriladigan kartrijlar', 'Сменные картриджи'),
    description: L(
      'Barcha mashhur tizimlar uchun original kartrij va membranalar.',
      'Оригинальные картриджи и мембраны для всех популярных систем.'
    ),
  },
  {
    slug: 'xizmatlar',
    kind: 'service',
    icon: '🔧',
    sortOrder: 60,
    name: L('Xizmatlar', 'Услуги'),
    description: L("O'rnatish, texnik xizmat va ta'mirlash.", 'Монтаж, обслуживание и ремонт.'),
  },
];

/* ───────────────────────────── Mahsulotlar ───────────────────────────── */

const products = [
  {
    slug: 'aqua-plus-ro-5',
    cat: 'osmos',
    isFeatured: true,
    sortOrder: 10,
    price: 6900,
    oldPrice: 8500,
    badge: L('Xit', 'Хит'),
    title: L('Aqua Plus RO-5 — 5 bosqichli osmos', 'Aqua Plus RO-5 — 5-ступенчатый осмос'),
    shortDescription: L(
      'Oila uchun eng mashhur yechim. Kuniga 190 litrgacha toza suv.',
      'Самое популярное решение для семьи. До 190 литров чистой воды в сутки.'
    ),
    description: L(
      "Aqua Plus RO-5 — 5 bosqichli teskari osmos tizimi. Mexanik tozalash, ikki bosqichli ko'mir filtri, teskari osmos membranasi va post-karbon bosqichlaridan iborat.\n\nSuvdagi xlor, og'ir metallar, nitrat, bakteriya va ohakni 98% gacha yo'qotadi. 12 litrlik bak bilan — suv har doim tayyor.\n\nKomplektda: tizim, bak, alohida kran, o'rnatish to'plami va qo'llanma.",
      'Aqua Plus RO-5 — система обратного осмоса из 5 ступеней: механическая очистка, два угольных фильтра, мембрана обратного осмоса и постугольный картридж.\n\nУдаляет до 98% хлора, тяжёлых металлов, нитратов, бактерий и накипи. Бак на 12 литров — чистая вода всегда под рукой.\n\nВ комплекте: система, бак, отдельный кран, монтажный набор и инструкция.'
    ),
    unit: L('komplekt', 'комплект'),
    specs: [
      { label: L('Bosqichlar', 'Ступеней'), value: L('5 ta', '5') },
      { label: L('Unumdorlik', 'Производительность'), value: L('190 l/sutka', '190 л/сутки') },
      { label: L('Bak hajmi', 'Объём бака'), value: L('12 litr', '12 литров') },
      { label: L('Ishchi bosim', 'Рабочее давление'), value: L('3–6 bar', '3–6 бар') },
      { label: L('Kafolat', 'Гарантия'), value: L('24 oy', '24 месяца') },
    ],
  },
  {
    slug: 'aqua-plus-ro-7-mineral',
    cat: 'osmos',
    isFeatured: true,
    sortOrder: 20,
    price: 9500,
    badge: L('Mineralizator bilan', 'С минерализатором'),
    title: L('Aqua Plus RO-7 Mineral', 'Aqua Plus RO-7 Mineral'),
    shortDescription: L(
      "7 bosqich + mineralizator va strukturizator. Suv ta'mi tabiiy buloq suvidek.",
      '7 ступеней + минерализатор и структуризатор. Вкус воды как у родниковой.'
    ),
    description: L(
      "RO-7 Mineral — kengaytirilgan tizim: 5 ta asosiy bosqich ustiga mineralizator (kalsiy va magniy qaytariladi) hamda strukturizator qo'shilgan.\n\nOsmosdan keyin suv \"bo'sh\" bo'lib qolmaydi — organizm uchun zarur minerallar tiklanadi. Bolali oilalar uchun tavsiya etiladi.",
      'RO-7 Mineral — расширенная система: к 5 основным ступеням добавлены минерализатор (возвращает кальций и магний) и структуризатор.\n\nПосле осмоса вода не остаётся «пустой» — восстанавливаются необходимые организму минералы. Рекомендуем семьям с детьми.'
    ),
    unit: L('komplekt', 'комплект'),
    specs: [
      { label: L('Bosqichlar', 'Ступеней'), value: L('7 ta', '7') },
      { label: L('Unumdorlik', 'Производительность'), value: L('280 l/sutka', '280 л/сутки') },
      { label: L('Bak hajmi', 'Объём бака'), value: L('12 litr', '12 литров') },
      { label: L('Kafolat', 'Гарантия'), value: L('24 oy', '24 месяца') },
    ],
  },
  {
    slug: 'aqua-plus-ro-pump',
    cat: 'osmos',
    sortOrder: 30,
    price: 11500,
    title: L('Aqua Plus RO-6 Pump (nasosli)', 'Aqua Plus RO-6 Pump (с помпой)'),
    shortDescription: L(
      'Past bosimli quvurlar uchun — ichki nasos bilan. Yuqori qavatlarga ideal.',
      'Для труб с низким давлением — со встроенной помпой. Идеально для верхних этажей.'
    ),
    description: L(
      "Agar uyingizda suv bosimi 2.5 bardan past bo'lsa, oddiy osmos sekin ishlaydi. RO-6 Pump ichki nasos va bosim datchigi bilan jihozlangan — bosim past bo'lsa ham to'liq unumdorlikda ishlaydi.",
      'Если давление воды в доме ниже 2.5 бар, обычный осмос работает медленно. RO-6 Pump оснащён встроенной помпой и датчиком давления — работает на полную мощность даже при низком давлении.'
    ),
    unit: L('komplekt', 'комплект'),
    specs: [
      { label: L('Bosqichlar', 'Ступеней'), value: L('6 ta', '6') },
      { label: L('Minimal bosim', 'Мин. давление'), value: L('0.5 bar', '0.5 бар') },
      { label: L('Unumdorlik', 'Производительность'), value: L('380 l/sutka', '380 л/сутки') },
      { label: L('Kafolat', 'Гарантия'), value: L('24 oy', '24 месяца') },
    ],
  },
  {
    slug: 'magistral-bb10',
    cat: 'magistral-filtrlar',
    isFeatured: true,
    sortOrder: 40,
    price: 2500,
    title: L('Magistral filtr Big Blue 10"', 'Магистральный фильтр Big Blue 10"'),
    shortDescription: L(
      'Butun kvartira uchun. Qum, zang va loyqani ushlab qoladi.',
      'Для всей квартиры. Задерживает песок, ржавчину и муть.'
    ),
    description: L(
      "Big Blue 10\" korpusi suv hisoblagichidan keyin o'rnatiladi va butun uydagi suvni mexanik aralashmalardan tozalaydi.\n\nKir yuvish mashinasi, isitish qozoni va santexnikani zang hamda qumdan himoya qiladi. Kartrij 3–6 oyda almashtiriladi.",
      'Корпус Big Blue 10" устанавливается после счётчика воды и очищает воду во всём доме от механических примесей.\n\nЗащищает стиральную машину, котёл и сантехнику от ржавчины и песка. Картридж меняется раз в 3–6 месяцев.'
    ),
    unit: L('dona', 'штука'),
    specs: [
      { label: L('Ulanish', 'Подключение'), value: L('1" rezba', '1" резьба') },
      { label: L('Filtrlash', 'Фильтрация'), value: L('5 mikron', '5 микрон') },
      { label: L('Maks. bosim', 'Макс. давление'), value: L('8 bar', '8 бар') },
    ],
  },
  {
    slug: 'magistral-3-stage',
    cat: 'magistral-filtrlar',
    sortOrder: 50,
    price: 4900,
    title: L('3 bosqichli magistral tizim', '3-ступенчатая магистральная система'),
    shortDescription: L(
      "Mexanik + ko'mir + yumshatish. Xususiy uy va kottejlar uchun.",
      'Механика + уголь + умягчение. Для частных домов и коттеджей.'
    ),
    description: L(
      "Uch korpusli magistral tizim: birinchi bosqich mexanik aralashmalarni, ikkinchisi xlor va hidni, uchinchisi suv qattiqligini kamaytiradi.\n\nXususiy uy, kottej va kichik ofislar uchun optimal yechim.",
      'Трёхкорпусная магистральная система: первая ступень убирает механику, вторая — хлор и запах, третья снижает жёсткость воды.\n\nОптимальное решение для частного дома, коттеджа и небольшого офиса.'
    ),
    unit: L('komplekt', 'комплект'),
    specs: [
      { label: L('Korpuslar', 'Корпусов'), value: L('3 ta × 10"', '3 × 10"') },
      { label: L('Ulanish', 'Подключение'), value: L('1/2" yoki 3/4"', '1/2" или 3/4"') },
      { label: L('Kafolat', 'Гарантия'), value: L('12 oy', '12 месяцев') },
    ],
  },
  {
    slug: 'yumshatgich-cabinet-25',
    cat: 'yumshatgichlar',
    sortOrder: 60,
    price: 24900,
    title: L('Suv yumshatgich Cabinet 25L', 'Умягчитель воды Cabinet 25L'),
    shortDescription: L(
      "Avtomatik regeneratsiya. Qozon va quvurni ohakdan to'liq saqlaydi.",
      'Автоматическая регенерация. Полностью защищает котёл и трубы от накипи.'
    ),
    description: L(
      "Ion-almashinuv smolasi asosidagi avtomatik yumshatgich. Klapan belgilangan vaqtda o'zi regeneratsiya qiladi — faqat tuz solib turish kifoya.\n\nToshkent va Samarqand suvining qattiqligi uchun hisoblangan.",
      'Автоматический умягчитель на ионообменной смоле. Клапан сам выполняет регенерацию по расписанию — нужно только досыпать соль.\n\nРассчитан на жёсткость воды Ташкента и Самарканда.'
    ),
    unit: L('komplekt', 'комплект'),
    specs: [
      { label: L('Smola hajmi', 'Объём смолы'), value: L('25 litr', '25 литров') },
      { label: L('Unumdorlik', 'Производительность'), value: L('1.5 m³/soat', '1.5 м³/час') },
      { label: L('Boshqaruv', 'Управление'), value: L('Avtomatik klapan', 'Автоматический клапан') },
      { label: L('Kafolat', 'Гарантия'), value: L('24 oy', '24 месяца') },
    ],
  },
  {
    slug: 'filtr-koza-3l',
    cat: 'filtr-kozalar',
    isFeatured: true,
    sortOrder: 70,
    price: 750,
    title: L("Filtr-ko'za Aqua Plus 3.0 L", 'Фильтр-кувшин Aqua Plus 3.0 л'),
    shortDescription: L(
      "O'rnatishsiz. Bir kartrij 350 litrgacha suvni tozalaydi.",
      'Без установки. Один картридж очищает до 350 литров воды.'
    ),
    description: L(
      "3 litrli filtr-ko'za — ijara kvartira, ofis yoki dala hovli uchun eng oson yechim. Kartrij xlor, zang va hidni yo'qotadi.\n\nKomplektda 1 ta kartrij bor. O'rtacha oilaga bitta kartrij 1.5–2 oyga yetadi.",
      'Фильтр-кувшин на 3 литра — самое простое решение для съёмной квартиры, офиса или дачи. Картридж убирает хлор, ржавчину и запах.\n\nВ комплекте 1 картридж. Средней семье одного картриджа хватает на 1.5–2 месяца.'
    ),
    unit: L('dona', 'штука'),
    specs: [
      { label: L('Hajmi', 'Объём'), value: L('3.0 litr', '3.0 литра') },
      { label: L('Kartrij resursi', 'Ресурс картриджа'), value: L('350 litr', '350 литров') },
    ],
  },
  {
    slug: 'kartrij-ro-set-3',
    cat: 'kartrijlar',
    isFeatured: true,
    sortOrder: 80,
    price: 950,
    title: L("Osmos uchun kartrij to'plami (1–2–3)", 'Комплект картриджей для осмоса (1–2–3)'),
    shortDescription: L(
      'Dastlabki 3 bosqich uchun. Har 6 oyda almashtirish tavsiya etiladi.',
      'Для первых 3 ступеней. Рекомендуется менять каждые 6 месяцев.'
    ),
    description: L(
      "Standart 10\" osmos tizimlari uchun: PP 5 mikron mexanik kartrij, granulali ko'mir (GAC) va pressli ko'mir (CTO).\n\nBarcha mashhur brendlarga mos keladi.",
      'Для стандартных 10" систем осмоса: механический картридж PP 5 микрон, гранулированный уголь (GAC) и прессованный уголь (CTO).\n\nПодходит ко всем популярным брендам.'
    ),
    unit: L("to'plam", 'комплект'),
    specs: [{ label: L('Mosligi', 'Совместимость'), value: L('Barcha 10" tizimlar', 'Все 10" системы') }],
  },
  {
    slug: 'membrana-ro-75',
    cat: 'kartrijlar',
    sortOrder: 90,
    price: 1400,
    title: L('Teskari osmos membranasi 75 GPD', 'Мембрана обратного осмоса 75 GPD'),
    shortDescription: L(
      'Tizimning yuragi. 18–24 oyda bir marta almashtiriladi.',
      'Сердце системы. Меняется раз в 18–24 месяца.'
    ),
    description: L(
      "75 GPD unumdorlikdagi original rulonli membrana. Suvdagi erigan tuzlar, og'ir metallar va bakteriyalarni 96–98% ushlab qoladi.",
      'Оригинальная рулонная мембрана производительностью 75 GPD. Задерживает 96–98% растворённых солей, тяжёлых металлов и бактерий.'
    ),
    unit: L('dona', 'штука'),
    specs: [
      { label: L('Unumdorlik', 'Производительность'), value: L('75 GPD (~280 l/sutka)', '75 GPD (~280 л/сутки)') },
      { label: L('Resursi', 'Ресурс'), value: L('18–24 oy', '18–24 месяца') },
    ],
  },
  {
    slug: 'kran-aqua-plus-chrome',
    cat: 'kartrijlar',
    sortOrder: 100,
    price: 550,
    title: L('Toza suv uchun kran (xrom)', 'Кран для чистой воды (хром)'),
    shortDescription: L('Osmos tizimi uchun alohida kran.', 'Отдельный кран для системы осмоса.'),
    description: L(
      "Keramik kartrijli, xromlangan kran. Osmos yoki ultrafiltratsiya tizimining toza suvi uchun alohida o'rnatiladi.",
      'Хромированный кран с керамическим картриджем. Устанавливается отдельно для чистой воды из системы осмоса или ультрафильтрации.'
    ),
    unit: L('dona', 'штука'),
    specs: [{ label: L('Material', 'Материал'), value: L('Latun + xrom', 'Латунь + хром') }],
  },
];

/* ───────────────────────────── Xizmatlar ───────────────────────────── */

const services = [
  {
    slug: 'konsultatsiya',
    sortOrder: 10,
    icon: '💬',
    isFree: true,
    price: 0,
    title: L('Bepul konsultatsiya', 'Бесплатная консультация'),
    shortDescription: L(
      'Mutaxassis suvingizni baholab, qaysi tizim kerakligini aytadi.',
      'Специалист оценит вашу воду и подскажет, какая система нужна.'
    ),
    description: L(
      "Qaysi filtr kerakligini bilmayapsizmi? Ariza qoldiring — mutaxassisimiz qo'ng'iroq qilib, uyingizdagi suv va ehtiyojingizga mos yechimni tavsiya qiladi.\n\nKonsultatsiya mutlaqo bepul va hech qanday majburiyat yuklamaydi.",
      'Не знаете, какой фильтр нужен? Оставьте заявку — наш специалист перезвонит и подберёт решение под вашу воду и потребности.\n\nКонсультация полностью бесплатная и ни к чему не обязывает.'
    ),
    priceNote: L('Bepul', 'Бесплатно'),
    duration: L('10–15 daqiqa', '10–15 минут'),
    includes: [
      L('Telefon orqali suv sifatini baholash', 'Оценка качества воды по телефону'),
      L('Mos tizimni tanlash', 'Подбор подходящей системы'),
      L("Narx va o'rnatish muddatini aytish", 'Расчёт стоимости и сроков монтажа'),
    ],
  },
  {
    // Alohida buyurtma qilinmaydi — o'rnatish qurilma narxiga kiradi
    isActive: false,
    slug: 'ornatish',
    sortOrder: 20,
    icon: '🛠',
    price: 750,
    title: L("Uyga o'rnatish", 'Установка на дому'),
    shortDescription: L(
      "Sertifikatlangan usta kelib, tizimni to'liq o'rnatib, sinab beradi.",
      'Сертифицированный мастер приедет, полностью установит и протестирует систему.'
    ),
    description: L(
      "Usta kelishilgan vaqtda keladi, tizimni o'rnatadi, ulanishlarni germetiklashtiradi, birinchi yuvishni bajaradi va ishlashini tekshiradi.\n\nO'rnatishdan so'ng tizimdan qanday foydalanish va kartrijlarni qachon almashtirish kerakligini tushuntiradi.",
      'Мастер приезжает в согласованное время, устанавливает систему, герметизирует соединения, выполняет первую промывку и проверяет работу.\n\nПосле установки объясняет, как пользоваться системой и когда менять картриджи.'
    ),
    priceNote: L('dan boshlab', 'от'),
    duration: L('1–2 soat', '1–2 часа'),
    includes: [
      L("Joyni tayyorlash va o'rnatish", 'Подготовка места и монтаж'),
      L("Kranni o'rnatish va teshik ochish", 'Установка крана и сверление отверстия'),
      L('Birinchi yuvish va germetiklik testi', 'Первая промывка и тест на герметичность'),
      L("Foydalanish bo'yicha qisqa brifing", 'Короткий инструктаж по эксплуатации'),
    ],
  },
  {
    slug: 'filtr-almashtirish',
    sortOrder: 30,
    icon: '🔁',
    price: 450,
    title: L('Filtr almashtirish', 'Замена фильтров'),
    shortDescription: L(
      'Kartrijlarni almashtirish + tizimni yuvish. Kartrij narxi alohida.',
      'Замена картриджей + промывка системы. Стоимость картриджей отдельно.'
    ),
    description: L(
      "Kartrijlar o'z vaqtida almashtirilmasa, filtr suvni tozalashdan to'xtaydi va hatto zararli bo'lib qolishi mumkin.\n\nUstamiz keladi, eski kartrijlarni chiqaradi, korpuslarni tozalaydi, yangilarini o'rnatadi va tizimni yuvadi. Keyingi almashtirish sanasini aytadi.\n\nXizmat narxi — 1 200 TL. Kartrijlar narxi tizimga qarab hisoblanadi.",
      'Если картриджи не менять вовремя, фильтр перестаёт очищать воду и может стать источником вреда.\n\nМастер приедет, снимет старые картриджи, промоет корпуса, установит новые и промоет систему. Подскажет дату следующей замены.\n\nСтоимость услуги — 1 200 TL. Стоимость картриджей рассчитывается по системе.'
    ),
    priceNote: L('dan boshlab (ish haqi)', 'от (работа)'),
    duration: L('25–30 daqiqa', '25–30 минут'),
    includes: [
      L('Eski kartrijlarni chiqarish', 'Снятие старых картриджей'),
      L('Korpuslarni tozalash va dezinfeksiya', 'Чистка и дезинфекция корпусов'),
      L("Yangi kartrijlarni o'rnatish", 'Установка новых картриджей'),
      L('Tizimni yuvish va tekshirish', 'Промывка и проверка системы'),
    ],
  },
  {
    slug: 'texnik-xizmat',
    sortOrder: 40,
    icon: '🧰',
    price: 600,
    title: L("Texnik xizmat va ta'mirlash", 'Техобслуживание и ремонт'),
    shortDescription: L(
      "Suv oqmoqdami, bosim tushdimi yoki ta'm o'zgardimi — tuzatamiz.",
      'Течёт, упало давление или изменился вкус — починим.'
    ),
    description: L(
      "Diagnostika va ta'mirlash: oqishlar, bosim pasayishi, bak to'lmasligi, kran shovqini, membrana ishdan chiqishi va boshqa nosozliklar.\n\nUsta nosozlikni joyida aniqlaydi va narxni ish boshlashdan oldin aytadi. Ehtiyot qismlar alohida hisoblanadi.",
      'Диагностика и ремонт: протечки, падение давления, бак не наполняется, шум крана, выход мембраны из строя и другие неисправности.\n\nМастер определяет причину на месте и называет стоимость до начала работ. Запчасти считаются отдельно.'
    ),
    priceNote: L("dan — diagnostika va ta'mirlash", 'от — диагностика и ремонт'),
    duration: L('25–30 daqiqa', '25–30 минут'),
    includes: [
      L("To'liq diagnostika", 'Полная диагностика'),
      L('Oqishlarni bartaraf etish', 'Устранение протечек'),
      L('Ehtiyot qismlarni almashtirish', 'Замена запчастей'),
      L('Ishdan keyin 3 oy kafolat', 'Гарантия 3 месяца на работы'),
    ],
  },
  {
    slug: 'suv-tahlili',
    sortOrder: 50,
    icon: '🔬',
    price: 0,
    isFree: true,
    title: L("Suv tahlili (TDS o'lchash)", 'Анализ воды (замер TDS)'),
    shortDescription: L(
      'Usta kelganda suvdagi tuz miqdorini bepul o\'lchab beradi.',
      'Мастер бесплатно замерит содержание солей в воде при визите.'
    ),
    description: L(
      "TDS-metr yordamida suvdagi erigan tuzlar miqdori o'lchanadi va natijaga qarab mos tizim tavsiya qilinadi.\n\nO'rnatish yoki filtr almashtirish buyurtmasi bilan birga — bepul.",
      'С помощью TDS-метра измеряется содержание растворённых солей в воде, и по результату подбирается подходящая система.\n\nВместе с заказом на установку или замену фильтров — бесплатно.'
    ),
    priceNote: L('Buyurtma bilan birga bepul', 'Бесплатно вместе с заказом'),
    duration: L('10 daqiqa', '10 минут'),
    includes: [
      L("Kirish suvining TDS ko'rsatkichi", 'Показатель TDS входящей воды'),
      L('Tozalangan suv bilan solishtirish', 'Сравнение с очищенной водой'),
      L('Yozma tavsiya', 'Письменная рекомендация'),
    ],
  },
];

/* ───────────────────────────── Sozlamalar ───────────────────────────── */

const settings = {
  'brand.name': 'Aqua Plus',
  'brand.tagline': L("Toza suv — sog'lom hayot", 'Чистая вода — здоровая жизнь'),
  'brand.logo': '',

  'home.heroTitle': L('Toza suv — yaxshiroq hayot', 'Чистая вода — лучшая жизнь'),
  'home.heroSubtitle': L(
    'Uyingiz uchun sof va xavfsiz suv',
    'Чистая и безопасная вода для вашего дома'
  ),
  'home.heroCta': L('Xizmatlarimiz', 'Наши услуги'),

  // Bosh sahifadagi 2×2 kartalar. image bo'sh bo'lsa — ichki illyustratsiya ishlatiladi.
  // art: purifier | filter | service | install
  'home.tiles': [
    {
      art: 'purifier',
      image: '',
      href: '/catalog',
      title: L("Suv aritish qurilmasini sotib olish va o'rnatish", 'Купить и установить водоочиститель'),
      subtitle: L("Qurilmani tanlang — o'rnatish narxga kiradi.", 'Выберите устройство — установка входит в стоимость.'),
    },
    {
      art: 'filter',
      image: '',
      href: '/service/filtr-almashtirish',
      title: L('Filtr almashtirish', 'Замена фильтров'),
      subtitle: L('Filtr almashtirishga buyurtma.', 'Заказ на замену фильтров.'),
    },
    {
      art: 'service',
      image: '',
      href: '/service/texnik-xizmat',
      title: L("Texnik xizmat va ta'mirlash", 'Техобслуживание и ремонт'),
      subtitle: L("Qurilmani tekshirish va ta'mirlash.", 'Проверка и ремонт устройства.'),
    },
    {
      art: 'consult',
      image: '',
      href: '/consultation',
      title: L('Bepul konsultatsiya', 'Бесплатная консультация'),
      subtitle: L("Mutaxassis bilan bog'lanish.", 'Связаться со специалистом.'),
    },
  ],


  'home.consultTitle': L('Bepul maslahat', 'Бесплатная консультация'),
  'home.consultText': L(
    'Bizning mutaxassislardan maslahat oling',
    'Получите совет от наших специалистов'
  ),

  'services.heroTitle': L('Bizning xizmatlarimiz', 'Наши услуги'),
  'services.heroSubtitle': L(
    'Toza suv uchun zamonaviy yechimlar',
    'Современные решения для чистой воды'
  ),
  'services.footerTitle': L('Toza suv. Sog\'lom hayot.', 'Чистая вода. Здоровая жизнь.'),
  'services.footerText': L(
    'Aqua Plus — ishonchli hamkoringiz!',
    'Aqua Plus — ваш надёжный партнёр!'
  ),

  'home.advantages': [
    {
      icon: '🚚',
      title: L('Bepul yetkazib berish', 'Бесплатная доставка'),
      text: L("Toshkent bo'ylab buyurtmangizni bepul yetkazamiz.", 'По Ташкенту доставим ваш заказ бесплатно.'),
    },
    {
      icon: '🛠',
      title: L("Professional o'rnatish", 'Профессиональный монтаж'),
      text: L("Sertifikatlangan ustalar, 1–2 soatda tayyor.", 'Сертифицированные мастера, готово за 1–2 часа.'),
    },
    {
      icon: '🛡',
      title: L('24 oy kafolat', 'Гарантия 24 месяца'),
      text: L('Barcha tizimlarga rasmiy kafolat beriladi.', 'На все системы предоставляется официальная гарантия.'),
    },
    {
      icon: '📞',
      title: L("Doimiy qo'llab-quvvatlash", 'Постоянная поддержка'),
      text: L('Filtr almashtirish vaqtini eslatib turamiz.', 'Напомним, когда пора менять фильтры.'),
    },
  ],

  // Kompaniya telefoni yo'q — aloqa faqat Telegram orqali
  'contacts.telegram': '@NBM82',
  'contacts.address': L('Başakşehir, İstanbul', 'Başakşehir, İstanbul'),
  'contacts.workHours': L('Dush–Shan: 09:00–19:00, Yak: 10:00–16:00', 'Пн–Сб: 09:00–19:00, Вс: 10:00–16:00'),
  'contacts.instagram': '',
  // Kompaniya sayti — konsultatsiya sahifasida "Batafsil ma'lumot" bo'lib chiqadi
  'contacts.website': 'https://aqua-plusvercelapp.vercel.app/',

  'about.text': L(
    "*Aqua Plus* — suv tozalash tizimlarini sotish, o'rnatish va ularga texnik xizmat ko'rsatish.",
    '*Aqua Plus* — продажа, установка и обслуживание систем очистки воды.'
  ),

  // Xizmat ko'rsatiladigan hudud. Admin panelidan qo'shish mumkin.
  'order.regions': [L('Başakşehir', 'Башакшехир')
  ],
  'order.timeSlots': ['09:00 - 12:00', '12:00 - 15:00', '15:00 - 18:00', '18:00 - 21:00'],
};

const settingGroup = (key) => key.split('.')[0];
const isLocalized = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v) && ('uz' in v || 'ru' in v);

/* ───────────────────────────── Yozish ───────────────────────────── */

async function run() {
  const reset = process.argv.includes('--reset');

  await connectDatabase();
  await syncDatabase({ alter: true });

  if (reset) {
    logger.warn('--reset: katalog tozalanmoqda (buyurtma va foydalanuvchilarga tegilmaydi)');
    await Product.destroy({ where: {}, truncate: false });
    await Service.destroy({ where: {}, truncate: false });
    await Category.destroy({ where: {}, truncate: false });
  }

  // ── Kategoriyalar ──
  const catMap = {};
  for (const c of categories) {
    const [row] = await Category.findOrCreate({ where: { slug: c.slug }, defaults: c });
    catMap[c.slug] = row.id;
  }
  logger.info(`Kategoriyalar: ${Object.keys(catMap).length} ta`);

  // ── Mahsulotlar ──
  let newProducts = 0;
  for (const { cat, ...p } of products) {
    const [, created] = await Product.findOrCreate({
      where: { slug: p.slug },
      defaults: { ...p, categoryId: catMap[cat] ?? null },
    });
    if (created) newProducts += 1;
  }
  logger.info(`Mahsulotlar: +${newProducts} yangi (jami ${await Product.count()})`);

  // ── Xizmatlar ──
  let newServices = 0;
  for (const s of services) {
    const [, created] = await Service.findOrCreate({
      where: { slug: s.slug },
      defaults: { ...s, categoryId: catMap.xizmatlar ?? null },
    });
    if (created) newServices += 1;
  }
  logger.info(`Xizmatlar: +${newServices} yangi (jami ${await Service.count()})`);

  // ── Sozlamalar (mavjudini o'zgartirmaydi) ──
  let newSettings = 0;
  for (const [key, value] of Object.entries(settings)) {
    const [, created] = await Setting.findOrCreate({
      where: { key },
      defaults: { key, value, group: settingGroup(key), localized: isLocalized(value) },
    });
    if (created) newSettings += 1;
  }
  logger.info(`Sozlamalar: +${newSettings} yangi (jami ${await Setting.count()})`);

  await closeDatabase();
  logger.info('✅ Seed tugadi');
}

run().catch(async (e) => {
  logger.error('Seed xatosi:', e.stack || e.message);
  await closeDatabase().catch(() => {});
  process.exit(1);
});
