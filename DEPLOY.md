# Internetga joylash

Mini App ikki qismdan iborat va ular ikki joyga qo'yiladi:

| Qism | Qayerga | Nima qiladi |
|---|---|---|
| `frontend/` | **Vercel** | Mijoz ko'radigan ilova |
| `backend/` | **Render** | API, bot, buyurtmalar |
| Baza | **Neon** | Allaqachon ishlayapti |

Rasmlar ham bazada saqlanadi, shuning uchun server qayta ishga tushganda
yoki yangi versiya chiqqanda hech narsa yo'qolmaydi.

---

## Tartib muhim

Render va Vercel bir-birining manzilini bilishi kerak. Shuning uchun:

1. Avval **Render** (manzil olinadi)
2. Keyin **Vercel** (Render manzilini kiritasiz)
3. Oxirida **Render'ga qaytib** Vercel manzilini kiritasiz

---

## 1-qadam. Backend → Render

### Servisni yaratish

1. [render.com](https://render.com) ga GitHub orqali kiring
2. **New → Blueprint**
3. `Telegram-Aqua-plus-app` reposini tanlang
4. Render repodagi `render.yaml` ni o'zi topadi va kerakli maydonlarni so'raydi

### So'raladigan qiymatlar

| Maydon | Nima yoziladi |
|---|---|
| `DATABASE_URL` | Neon'dagi ulanish manzili |
| `BOT_TOKEN` | @BotFather bergan token |
| `BOT_USERNAME` | Bot nomi, `@` siz |
| `ADMIN_IDS` | Sizning Telegram ID ingiz |
| `PUBLIC_WEBAPP_URL` | Hozircha `https://example.com` — 3-qadamda to'g'irlaymiz |
| `PUBLIC_API_URL` | Render bergan manzil, masalan `https://aqua-plus-api.onrender.com` |
| `BOT_WEBHOOK_DOMAIN` | `PUBLIC_API_URL` bilan **bir xil** |

`JWT_SECRET` va `BOT_WEBHOOK_SECRET` ni Render o'zi yaratadi — tegmang.

### Manzilni bilish

Servis nomi `aqua-plus-api` bo'lsa, manzil `https://aqua-plus-api.onrender.com`
bo'ladi. Render uni Dashboard'ning yuqorisida ko'rsatadi.

Birinchi deploy 3-5 daqiqa oladi. Tayyor bo'lgach tekshiring:

```
https://aqua-plus-api.onrender.com/api/health
```

`{"ok":true,...}` chiqsa — backend ishlayapti.

---

## 2-qadam. Frontend → Vercel

1. [vercel.com](https://vercel.com) ga GitHub orqali kiring
2. **Add New → Project** → o'sha reponi tanlang
3. **Root Directory** ni `frontend` qilib belgilang — bu juda muhim
4. Framework o'zi `Next.js` deb aniqlanadi

### Environment Variables

| Nomi | Qiymati |
|---|---|
| `BACKEND_ORIGIN` | `https://aqua-plus-api.onrender.com` |
| `NEXT_PUBLIC_BOT_USERNAME` | Bot nomi, `@` siz |
| `NEXT_PUBLIC_CURRENCY` | `TL` |
| `NEXT_PUBLIC_PHONE_CC` | `90` |

`NEXT_PUBLIC_API_URL` ni **kiritmang**. Bo'sh qolsa, so'rovlar Vercel orqali
backendga uzatiladi va hammasi bitta domendan ishlaydi — bu Telegram uchun
qulay va xavfsizroq.

**Deploy** ni bosing. Manzil `https://...vercel.app` ko'rinishida bo'ladi.

---

## 3-qadam. Ikkalasini bog'lash

Render Dashboard → `aqua-plus-api` → **Environment**:

- `PUBLIC_WEBAPP_URL` ni Vercel manziliga o'zgartiring

Saqlasangiz, Render servisni o'zi qayta ishga tushiradi.

Bu qadamsiz brauzer so'rovlarni bloklaydi (CORS).

---

## 4-qadam. Telegram sozlash

@BotFather'da:

```
/mybots → botingiz → Bot Settings → Menu Button → Edit menu button URL
```

Vercel manzilini kiriting.

Keyin botga `/start` yuboring va tugmani bosib tekshiring.

---

## 5-qadam. Serverni uyg'oq tutish

Render'ning bepul rejasida servis **15 daqiqa tinch tursa uxlab qoladi**.
Keyingi so'rov uni uyg'otadi, lekin bu 30-60 soniya oladi — mijoz uchun sekin.

Repoda shu muammoni hal qiladigan ish bor. Yoqish uchun:

```
GitHub repo → Settings → Secrets and variables → Actions →
Variables → New repository variable
```

- Nomi: `API_URL`
- Qiymati: `https://aqua-plus-api.onrender.com`

Shundan keyin GitHub har 10 daqiqada serverga so'rov yuborib turadi.
Ochiq repolarda bu bepul.

---

## Bepul rejalar nimani bermaydi

**Render (bepul):**
- Oyiga 750 soat — bitta servis uchun yetadi
- Uxlab qolish muammosi yuqorida hal qilindi
- Server Frankfurtda — Turkiyadan javob ~40-60 ms

**Vercel (bepul):**
- Shaxsiy loyihalar uchun cheklovsiz
- Tijorat uchun ishlatish shartlarida cheklov bor — hozircha muammo emas

**Neon (bepul):**
- 0.5 GB joy — bu loyiha uchun juda yetarli
- Baza 5 daqiqa tinch tursa uxlaydi, lekin ~1 soniyada uyg'onadi

Agar kelajakda yuklama oshsa, Render'ning $7/oy rejasi uxlashni butunlay
yo'q qiladi.

---

## Yangilanish

Kodga o'zgartirish kiritib GitHub'ga yuborsangiz, Vercel ham, Render ham
o'zi yangi versiyani chiqaradi. Qo'lda hech narsa qilish shart emas.

---

## Xavfsizlik — deploydan oldin

Bot tokeni va baza paroli yozishmalarda ko'rilgan edi. Ochiq repo bilan
ishlayotganingiz uchun ularni almashtiring:

1. @BotFather → `/revoke` → yangi token
2. Neon konsolida parolni yangilash
3. Yangi qiymatlarni Render'ning Environment bo'limiga kiriting

`JWT_SECRET` ni Render o'zi yangi yaratadi, shuning uchun eski tokenlar
avtomatik kuchini yo'qotadi.

---

## Nimadir ishlamasa

| Belgi | Sabab |
|---|---|
| Mini App ochilmayapti | BotFather'dagi Menu Button manzili noto'g'ri |
| Ilova ochiladi, ma'lumot yo'q | Vercel'da `BACKEND_ORIGIN` xato |
| Brauzerda CORS xatosi | Render'da `PUBLIC_WEBAPP_URL` xato |
| Bot javob bermayapti | `BOT_WEBHOOK_DOMAIN` kiritilmagan yoki noto'g'ri |
| Admin panel ko'rinmayapti | `ADMIN_IDS` da ID noto'g'ri |

Render → **Logs** bo'limida server nima deyotganini ko'rish mumkin.
