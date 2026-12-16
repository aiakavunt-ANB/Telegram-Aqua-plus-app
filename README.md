# 💧 Aqua Plus — Telegram Mini App ekotizimi

Suv tozalash uskunalari savdosi, filtr almashtirish, texnik xizmat, o'rnatish va bepul
konsultatsiya uchun to'liq ishlaydigan Telegram Mini App + bot + admin panel.

> **Demo emas** — barcha funksiyalar haqiqiy: ma'lumotlar PostgreSQL (Neon) bazasida,
> buyurtmalar Telegram orqali adminga yuboriladi, admin paneldagi o'zgarishlar
> Mini App'da avtomatik ko'rinadi.

---

## 📦 Arxitektura

```
telegram app/
├── backend/          Node.js + Express + Telegraf + Sequelize (PostgreSQL)
│   ├── src/
│   │   ├── config/default.js          markaziy konfiguratsiya
│   │   ├── core/bot.js                Telegraf singleton
│   │   ├── database/connection.js     Sequelize ulanish + sync
│   │   ├── models/                    User, Category, Product, Service, Order, Setting
│   │   ├── controllers/               startController, cartController
│   │   ├── routes/
│   │   │   ├── bot.routes.js          bot handlerlari
│   │   │   └── api/                   auth, catalog, orders, admin, upload, translate
│   │   ├── middlewares/               auth, admin, error
│   │   ├── services/                  telegramAuth, orderService, notify, translate
│   │   ├── utils/                     keyboards, i18n, logger, format
│   │   ├── app.js                     Express app
│   │   ├── index.js                   kirish nuqtasi
│   │   └── seed.js                    boshlang'ich kontent
│   └── scripts/                       make-initdata.cjs, smoke-test.cjs
│
└── frontend/         Next.js 14 (App Router) + TypeScript + Tailwind + Zustand
    ├── src/
    │   ├── app/                       sahifalar (Mini App + /admin)
    │   ├── components/{ui,features,layout}
    │   ├── hooks/                     useTelegram, useCart, useI18n
    │   ├── lib/                       api, i18n, types, utils
    │   ├── providers/TelegramProvider.tsx
    │   ├── store/                     appStore, cartStore
    │   └── styles/globals.css
    └── public/images
```

### Texnologiyalar

| Qatlam | Texnologiya |
|---|---|
| Bot | Telegraf 4 (long-polling yoki webhook) |
| API | Express 4, helmet, cors, rate-limit, zod |
| Baza | PostgreSQL (Neon) + Sequelize 6 |
| Auth | Telegram `initData` HMAC-SHA256 → JWT |
| Rasm | multer + sharp (→ WebP, max 1400px) |
| Front | Next.js 14, React 18, TypeScript 5 (strict) |
| UI | Tailwind CSS 3 (aqua ko'k-oq premium palitra) |
| State | Zustand + persist |
| Tarjima | Anthropic Claude yoki OpenAI (ixtiyoriy) |

---

## 🚀 Ishga tushirish

### 1. Backend

```powershell
cd "C:\Users\hp\OneDrive\Videos\Desktop\telegram app\backend"
npm install
```

`.env` faylini to'ldiring (namuna: `.env.example`):

```ini
PORT=4000
PUBLIC_WEBAPP_URL=http://localhost:3000
PUBLIC_API_URL=http://localhost:4000

BOT_TOKEN=<@BotFather bergan token>
BOT_USERNAME=Aqua_plus67_bot
ADMIN_IDS=705787771

DATABASE_URL=postgresql://...  # Neon connection string
JWT_SECRET=<uzun tasodifiy satr>

TRANSLATE_PROVIDER=none        # none | anthropic | openai
# ANTHROPIC_API_KEY=
# OPENAI_API_KEY=

CURRENCY=TL                    # valyuta belgisi (TL, UZS, USD ...)
```

Bazani tayyorlang va kontentni to'ldiring:

```powershell
npm run db:sync
```

```powershell
npm run seed
```

Serverni ishga tushiring:

```powershell
npm start
```

| Buyruq | Vazifasi |
|---|---|
| `npm start` | Server + bot (production) |
| `npm run dev` | `node --watch` bilan |
| `npm run db:sync` | Jadvallarni yaratish/yangilash |
| `npm run seed` | Kontent qo'shish (mavjudini o'chirmaydi) |
| `npm run seed:reset` | Mahsulot/xizmat/kategoriyani tozalab qayta to'ldirish (buyurtma va foydalanuvchilarga tegmaydi) |

> Jadval sxemasini server start paytida avtomatik yangilash uchun `SYNC_DB=true`,
> SQL loglarini ko'rish uchun `VERBOSE_SQL=true`.

### 2. Frontend

```powershell
cd "C:\Users\hp\OneDrive\Videos\Desktop\telegram app\frontend"
npm install
```

`.env.local`:

```ini
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_BOT_USERNAME=Aqua_plus67_bot
NEXT_PUBLIC_CURRENCY=TL
```

```powershell
npm run dev
```

Brauzerda: http://localhost:3000 — Telegram'dan tashqarida ham ochiladi
(katalog, xizmatlar ko'rinadi; buyurtma berish uchun Telegram kerak).

Production build:

```powershell
npm run build
```

---

## 🔗 Telegram'ga ulash (HTTPS majburiy)

Telegram Mini App faqat **HTTPS** manzilni qabul qiladi.

### Bitta domen sxemasi

Frontend `/api/*` va `/uploads/*` so'rovlarini `next.config.mjs` dagi rewrite orqali
backendga uzatadi (`BACKEND_ORIGIN`, default `http://localhost:4000`). Shu tufayli:

- **bitta tunnel yetarli** — backend uchun alohida domen kerak emas;
- frontend so'rovlari nisbiy (`/api/...`), ya'ni ilova **istalgan domenda** qayta sozlashsiz ishlaydi;
- CORS muammosi yo'q.

`NEXT_PUBLIC_API_URL` bo'sh qoldiriladi. Uni faqat backend boshqa domenda turganda to'ldiring.

### Tunnel ochish (avtomatik)

Serverlar ishga tushgandan **keyin**:

```powershell
cd backend; npm run tunnel
```

Bu nazoratchi skript (`backend/scripts/tunnel.cjs`) hammasini o'zi qiladi:

1. 3000-port uchun ommaviy HTTPS manzil ochadi. Provayderlar tartib bo'yicha sinaladi:
   **localhost.run → serveo → cloudflared → localtunnel**;
2. manzilni **brauzer sifatida tekshiradi** — javob 200 bo'lishi va sahifada ilovaning
   o'zi kelishi shart. O'tmasa, keyingi provayderga o'tadi;
3. manzilni `backend/.env` ga yozadi — backend uni 2 soniya ichida o'zi o'qib oladi,
   **qayta ishga tushirish kerak emas**;
4. Telegram bot menyu tugmasini yangi manzilga yo'naltiradi;
5. tunnel uzilsa yoki manzil almashsa — avtomatik qayta ochadi va 2–4-qadamlarni takrorlaydi.

To'xtatish: Ctrl+C.

> **Nega tekshiruv kerak?** Telegram WebView ogohlantirish sahifalarini ochmaydi.
> Tekshiruv To'LIQ brauzer sarlavhalari bilan yuboriladi (`Accept`, `Sec-Fetch-*`) —
> faqat `User-Agent` yetmaydi: serveo ogohlantirishni aynan shu sarlavhalarga qarab
> ko'rsatadi va `curl -A` bilan tekshirilganda yolg'on "ishlayapti" natijasi chiqadi.

### ⚠️ Bepul tunnel chegaralari

O'lchangan natijalar (mahalliy ↔ tunnel):

| | Mahalliy | Bepul tunnel |
|---|---|---|
| Bosh sahifa | 25 ms | 2–3 s |
| bootstrap | 25 ms | 5 s |
| Rasm (28 KB) | 5 ms | 7 s |

Bundan tashqari bepul tunnellarning har birida jiddiy kamchilik bor:

| Xizmat | Ogohlantirish sahifasi | Doimiy manzil |
|---|---|---|
| localhost.run | yo'q ✅ | **yo'q** — bir necha daqiqada almashadi |
| serveo (bepul) | **bor** ❌ | yo'q (kalit ro'yxatdan o'tsa — bor) |
| localtunnel | **bor** (HTTP 511) ❌ | yo'q |
| cloudflared (quick) | yo'q ✅ | yo'q; ayrim tarmoqlarda DNS bermaydi |

Shuning uchun **tunnel faqat sinov uchun**. Mijozlarga berish uchun haqiqiy hosting kerak:
frontend — Vercel, backend — Render yoki Railway (baza allaqachon bulutda, Neon).
Unda manzil o'zgarmaydi, ogohlantirish sahifasi yo'q va tezlik mahalliy darajada bo'ladi.

### Ulash tartibi

```powershell
cd backend; npm start
```

```powershell
cd frontend; npm run build; npm start
```

```powershell
cd backend; npm run tunnel
```

Tartib muhim: tunnel 3000-portga ulanadi, shuning uchun frontend undan oldin ishlashi kerak.
Keyin botga `/start` yuboring → til tanlang → menyu tugmasi yoki **Ilovani ochish**.

> Menyu tugmasini qo'lda sozlash kerak emas — nazoratchi skript buni o'zi qiladi.
> Qo'lda kerak bo'lsa: @BotFather → `/mybots` → bot → **Bot Settings → Menu Button**.

> Tunnel manzili har safar o'zgaradi, lekin nazoratchi skript `.env` va menyu tugmasini
> o'zi yangilaydi — qo'lda hech narsa qilish kerak emas.
>
> **Tunnel — vaqtinchalik yechim:** kompyuter o'chsa yoki uxlasa ilova ishlamaydi.
> Doimiy ishlashi uchun real hosting kerak (frontend — Vercel, backend — Render/Railway/Fly;
> baza allaqachon bulutda — Neon).

> Localhost'da bot `web_app` tugmasini ko'rsata olmaydi — uning o'rniga oddiy tugma
> va ogohlantirish chiqadi. Bu kutilgan holat.

### Production webhook (ixtiyoriy)

```ini
BOT_WEBHOOK_DOMAIN=https://api.example.uz
BOT_WEBHOOK_SECRET=<tasodifiy satr>
```

Bu o'zgaruvchilar bo'lsa, long-polling o'rniga webhook ishlatiladi.

---

## 🔐 Xavfsizlik

- **Telegram autentifikatsiya** — `initData` HMAC-SHA256 (`WebAppData` secret key) bilan
  tekshiriladi, `timingSafeEqual` solishtiriladi, `auth_date` 24 soatdan eski bo'lsa rad etiladi.
- **JWT** — tekshiruvdan o'tgan foydalanuvchiga 7 kunlik token beriladi.
- **Narx soxtalashtirishdan himoya** — buyurtmadagi narx va nomlar **har doim bazadan**
  olinadi, mijoz yuborgan `price` e'tiborga olinmaydi.
- **Admin guard** — `/api/admin/*`, `/api/upload`, `/api/translate` faqat `ADMIN_IDS`
  ro'yxatidagi Telegram ID uchun ochiq.
- **Rate limit** — API 240 so'rov/min, buyurtma 8 ta/15 min, tarjima alohida limit.
- **CORS** — faqat `PUBLIC_WEBAPP_URL` ro'yxatidagi domenlar.
- **Upload** — mime whitelist, 8 MB limit, sharp orqali qayta kodlanadi, path-traversal himoyasi.
- **Bloklangan foydalanuvchi** buyurtma bera olmaydi (403).

### ⚠️ Muhim

`backend/.env` git'ga tushmaydi (`.gitignore`). Agar bot token yoki baza paroli
biror joyda ochiq ko'rsatilgan bo'lsa — **almashtiring**:

- Bot token: @BotFather → `/mybots` → Bot Settings → **Revoke current token**
- Neon paroli: Neon console → Roles → **Reset password**

---

## 🤖 Bot imkoniyatlari

| Buyruq / tugma | Vazifasi |
|---|---|
| `/start` | Til tanlash (🇺🇿 / 🇷🇺), so'ng salomlashuv + Mini App tugmasi |
| `/menu` | Asosiy menyu |
| `/lang` | Tilni almashtirish |
| `/orders` | Mening buyurtmalarim |
| `/help` | Yordam |
| `/id` | Telegram ID (admin sozlash uchun) |
| 📞 Kontakt ulashish | Telefon raqamni saqlaydi |

Yangi buyurtma kelganda admin(lar)ga Telegram xabari boradi:
mijoz ismi, telefoni, manzili, sana/vaqt, mahsulotlar va umumiy summa +
**status tugmalari** (Tasdiqlash / Jarayonda / Bajarildi / Bekor qilish).
Status o'zgarsa mijozga avtomatik xabar yuboriladi.

---

## 🛠 Admin panel

Mini App ichida `/admin` manzilida ochiladi (faqat `ADMIN_IDS` uchun; header'da
⚙️ tugmasi paydo bo'ladi).

| Bo'lim | Imkoniyatlar |
|---|---|
| **Dashboard** | Statistika, status kesimi, oxirgi buyurtmalar |
| **Buyurtmalar** | Qidiruv, status filtri, batafsil ko'rish, status o'zgartirish, admin izoh, status tarixi, o'chirish |
| **Mahsulotlar** | Qo'shish / tahrirlash / o'chirish, rasm yuklash, narx va eski narx, kategoriya, badge, xarakteristikalar (dinamik), tartib |
| **Xizmatlar** | Xuddi shunday + ikonka, "narx izohi", davomiylik, "nimalar kiradi" ro'yxati |
| **Kategoriyalar** | CRUD, mahsulotlar bilan birga o'chirish opsiyasi |
| **Sozlamalar** | Brend nomi/logo, bosh sahifa hero matni, afzalliklar, kontaktlar, "biz haqimizda", viloyatlar ro'yxati, vaqt oraliqlari |
| **Foydalanuvchilar** | Qidiruv, bloklash / blokni ochish |

### 🌐 Ikki til + AI tarjima

Har bir matn maydoni **ikki tilda** (JSONB `{uz, ru}`). Har maydon yonida ✨ tugmasi:

1. ✨ bosiladi → AI boshqa tilga tarjima qiladi
2. Tarjima **taklif** sifatida ko'rsatiladi
3. Admin **✓ Qabul qilish** yoki **Bekor qilish** ni tanlaydi

Tarjima avtomatik yozilmaydi — faqat admin tasdiqlagandan keyin.
"Hammasini tarjima qilish" tugmasi nom + qisqa tavsif + to'liq tavsifni birdan tarjima qiladi.

Yoqish uchun `backend/.env`:

```ini
TRANSLATE_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-5-5
```

yoki

```ini
TRANSLATE_PROVIDER=openai
OPENAI_API_KEY=sk-...
```

`none` bo'lsa ✨ tugmasi xato qaytaradi, lekin admin matnni qo'lda kirita oladi — panel ishlayveradi.

### 🔄 Avtomatik yangilanish

Admin biror narsani saqlasa, `contentVersion` hisoblagichi oshadi → Mini App
sahifalari ma'lumotni qayta yuklaydi. Alohida refresh shart emas.

---

## 📡 API

| Metod | Yo'l | Izoh |
|---|---|---|
| GET | `/api/health` | Holat |
| POST | `/api/auth/telegram` | `initData` → JWT |
| GET | `/api/auth/me` | Joriy foydalanuvchi |
| PATCH | `/api/auth/language` | Tilni saqlash |
| GET | `/api/catalog/bootstrap` | Kategoriya + tavsiya + xizmat + sozlama (1 so'rov) |
| GET | `/api/catalog/products` | `?category=&q=&featured=&page=&limit=` |
| GET | `/api/catalog/products/:idOrSlug` | Mahsulot + o'xshashlari |
| GET | `/api/catalog/services` | Xizmatlar |
| POST | `/api/orders` | Buyurtma berish (auth) |
| GET | `/api/orders/my` | Mening buyurtmalarim |
| GET | `/api/admin/stats` | Statistika (admin) |
| CRUD | `/api/admin/{products,services,categories}` | admin |
| GET/PATCH | `/api/admin/orders` | admin |
| GET/PUT | `/api/admin/settings` | admin |
| POST | `/api/upload` | Rasm (admin) |
| POST | `/api/translate` | AI tarjima (admin) |

---

## ✅ Tekshirish

```powershell
cd "C:\Users\hp\OneDrive\Videos\Desktop\telegram app\backend"; node scripts/smoke-test.cjs
```

27 ta tekshiruv: public API, xavfsizlik (401/422), auth, admin CRUD, buyurtma
yaratish va narxning bazadan olinishi.

Haqiqiy buyurtma yaratib ko'rish uchun (adminga Telegram xabari keladi, keyin o'chiriladi):

```powershell
cd "C:\Users\hp\OneDrive\Videos\Desktop\telegram app\backend"; node scripts/smoke-test.cjs --order
```

Frontend tiplarini tekshirish:

```powershell
cd "C:\Users\hp\OneDrive\Videos\Desktop\telegram app\frontend"; npx tsc --noEmit
```

---

## 📝 Kontent haqida

Narxlar **Turk lirasida (TL)** ko'rsatiladi. Valyuta belgisi ikki joyda sozlanadi:
`backend/.env` → `CURRENCY` va `frontend/.env.local` → `NEXT_PUBLIC_CURRENCY`.
Ikkalasini birga o'zgartiring (masalan `UZS`), so'ng frontend'ni qayta ishga tushiring.
Raqam formati turkcha: `6.900 TL`.

Seed'dagi mahsulot, xizmat va narxlar — **namunaviy ma'lumotlar** (TL bozor narxlariga
yaqinlashtirilgan). Barchasi admin paneldan to'liq tahrirlanadi:
nomi, tavsifi, narxi, rasmi, kategoriyasi — ikkala tilda.

Rasmiy sayt ma'lumotlari (aniq narxlar, logo, xizmatlar ro'yxati) bilan almashtirish uchun
admin panel → Mahsulotlar / Xizmatlar / Sozlamalar bo'limlaridan foydalaning.

## Tezlik: nima qilingan

Ilova ochilishi uchun ilgari **uchta** ketma-ket kutish bor edi:

1. HTML keladi → 2. klient `bootstrap` so'raydi → 3. Telegram autentifikatsiyasi tugaydi

Faqat shundan keyin kontent ko'rinardi. Sekin tarmoqda har biri bir necha soniya.

Hozir:

| O'zgarish | Fayl | Nima beradi |
|---|---|---|
| Bosh sahifa **serverda** tayyorlanadi | `app/page.tsx` | HTML to'ldirilgan holda keladi — ikkinchi so'rov yo'q |
| Kontent autentifikatsiyani kutmaydi | `components/layout/AppShell.tsx` | Ko'rish uchun ruxsat kerak emas; faqat `requireAuth` sahifalar kutadi |
| Bitta `bootstrap` butun ilovaga | `providers/TelegramProvider.tsx` | Katalog 3 ta so'rov o'rniga 1 ta yuboradi |
| Backend keshi | `utils/cache.js` | `bootstrap` 668 ms → 3 ms |
| So'rov vaqt chegarasi | `lib/api.ts` | Sahifa abadiy "Yuklanmoqda"da qotmaydi |

### Scroll silliqligi

| Sabab | Tuzatish |
|---|---|
| Header va pastki menyuda `backdrop-blur` | Olib tashlandi — u **har kadrda** fonni qayta blur qilardi |
| Skelet gradient animatsiyasi | Arzon shaffoflik pulsiga almashtirildi |
| Global `scroll-behavior: smooth` | Olib tashlandi — touchda native inertsiyaga xalaqit beradi |
| Ekrandan tashqaridagi kartalar chizilardi | `content-visibility: auto` (`.defer-paint`) |

O'lchangan natija: **31 fps → 60 fps**, eng yomon kadr **438 ms → 17 ms**, sekin kadrlar **18 → 0**.

> ⚠️ Bularning hammasi **mahalliy** o'lchov. Bepul tunnel orqali sahifa baribir
> 10–30 soniyada keladi, chunki tunnelning o'zi sekin (yuqoridagi jadvalga qarang).
> Foydalanuvchi bu yaxshilanishni faqat haqiqiy hostingda his qiladi.
