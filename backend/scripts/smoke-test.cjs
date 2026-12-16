'use strict';
/**
 * API ni uchidan-uchiga sinovdan o'tkazadi (server ishlab turishi kerak).
 *   node scripts/smoke-test.cjs            — buyurtmasiz
 *   node scripts/smoke-test.cjs --order    — haqiqiy test buyurtmasi ham yaratadi
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { execFileSync } = require('child_process');
const path = require('path');

const BASE = `http://localhost:${process.env.PORT || 4000}`;
const WITH_ORDER = process.argv.includes('--order');

let pass = 0;
let fail = 0;

function check(name, cond, extra = '') {
  if (cond) {
    pass += 1;
    console.log(`  ✅ ${name}${extra ? ` — ${extra}` : ''}`);
  } else {
    fail += 1;
    console.log(`  ❌ ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

const initData = () =>
  execFileSync(process.execPath, [path.join(__dirname, 'make-initdata.cjs')], { encoding: 'utf8' });

async function api(method, pathname, { body, auth } = {}) {
  const res = await fetch(BASE + pathname, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(auth ? { authorization: auth } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* json emas */
  }
  return { status: res.status, json };
}

(async () => {
  console.log(`\n🧪 Aqua Plus API sinovi → ${BASE}\n`);

  console.log('── Ochiq endpointlar ──');
  const health = await api('GET', '/api/health');
  check('GET /api/health', health.status === 200 && health.json?.ok);

  const boot = await api('GET', '/api/catalog/bootstrap');
  check('GET /api/catalog/bootstrap', boot.status === 200 && boot.json?.ok,
    `${boot.json?.categories?.length} kategoriya, ${boot.json?.featured?.length} tavsiya, ${boot.json?.services?.length} xizmat`);

  const prods = await api('GET', '/api/catalog/products?limit=5');
  check('GET /api/catalog/products', prods.status === 200 && prods.json?.products?.length > 0,
    `jami ${prods.json?.total}`);

  const firstSlug = prods.json?.products?.[0]?.slug;
  const one = await api('GET', `/api/catalog/products/${firstSlug}`);
  check('GET /api/catalog/products/:slug', one.status === 200 && one.json?.product?.slug === firstSlug);

  const search = await api('GET', '/api/catalog/products?q=aqua');
  check('Qidiruv (q=aqua)', search.status === 200 && search.json?.total > 0, `${search.json?.total} natija`);

  const byCat = await api('GET', '/api/catalog/products?category=suv-tozalagichlar');
  check('Kategoriya bo\'yicha filtr', byCat.status === 200 && byCat.json?.products?.length > 0,
    `${byCat.json?.total} ta`);

  const svc = await api('GET', '/api/catalog/services/konsultatsiya');
  check('GET /api/catalog/services/:slug', svc.status === 200 && svc.json?.service?.isFree === true);

  console.log('\n── Xavfsizlik ──');
  const noAuth = await api('POST', '/api/orders', { body: { type: 'consultation' } });
  check('Avtorizatsiyasiz buyurtma rad etiladi', noAuth.status === 401);

  const badSig = await api('POST', '/api/auth/telegram', {
    body: { initData: 'user=%7B%22id%22%3A1%7D&auth_date=1700000000&hash=deadbeef' },
  });
  check('Soxta initData rad etiladi', badSig.status === 401, badSig.json?.error);

  const noAdmin = await api('GET', '/api/admin/stats');
  check('Admin endpoint himoyalangan', noAdmin.status === 401);

  console.log('\n── Autentifikatsiya ──');
  const auth = await api('POST', '/api/auth/telegram', { body: { initData: initData() } });
  check('Haqiqiy initData qabul qilinadi', auth.status === 200 && auth.json?.ok);
  check('Admin huquqi aniqlandi', auth.json?.isAdmin === true);
  const token = auth.json?.token;
  check('JWT token berildi', typeof token === 'string' && token.length > 20);

  const bearer = `Bearer ${token}`;
  const me = await api('GET', '/api/auth/me', { auth: bearer });
  check('GET /api/auth/me', me.status === 200 && me.json?.user?.telegramId > 0);

  console.log('\n── Admin paneli ──');
  const stats = await api('GET', '/api/admin/stats', { auth: bearer });
  check('GET /api/admin/stats', stats.status === 200 && stats.json?.ok,
    `${stats.json?.stats?.products} mahsulot, ${stats.json?.stats?.orders?.total} buyurtma`);

  const adminProducts = await api('GET', '/api/admin/products', { auth: bearer });
  check('GET /api/admin/products', adminProducts.status === 200 && adminProducts.json?.items?.length > 0);

  // CRUD: yaratish → tahrirlash → o'chirish
  const created = await api('POST', '/api/admin/products', {
    auth: bearer,
    body: {
      title: { uz: 'SINOV mahsuloti', ru: 'ТЕСТОВЫЙ товар' },
      shortDescription: { uz: 'Sinov', ru: 'Тест' },
      price: 123456,
      isActive: false,
    },
  });
  check('POST /api/admin/products (yaratish)', created.status === 201 && created.json?.item?.id > 0,
    `id=${created.json?.item?.id}, slug=${created.json?.item?.slug}`);

  const newId = created.json?.item?.id;
  const patched = await api('PATCH', `/api/admin/products/${newId}`, {
    auth: bearer,
    body: { price: 999000, badge: { uz: 'Yangi', ru: 'Новый' } },
  });
  check('PATCH /api/admin/products/:id (tahrirlash)', patched.status === 200 && patched.json?.item?.price === 999000);

  const settingsRes = await api('PUT', '/api/admin/settings', {
    auth: bearer,
    body: { settings: { 'test.smoke': { uz: 'sinov', ru: 'тест' } } },
  });
  check('PUT /api/admin/settings', settingsRes.status === 200 && settingsRes.json?.map?.['test.smoke']?.uz === 'sinov');
  await api('DELETE', '/api/admin/settings/test.smoke', { auth: bearer });

  console.log('\n── Buyurtma ──');
  const badOrder = await api('POST', '/api/orders', {
    auth: bearer,
    body: { type: 'product', customer: { name: 'A', phone: 'xxx' }, items: [] },
  });
  check('Noto\'g\'ri ma\'lumot rad etiladi (422)', badOrder.status === 422,
    badOrder.json?.issues?.map((i) => i.path).join(', '));

  const fakePrice = await api('POST', '/api/orders', {
    auth: bearer,
    body: {
      type: 'product',
      customer: { name: 'Test Mijoz', phone: '+998901234567', region: 'Toshkent shahri' },
      items: [{ kind: 'product', id: 999999, quantity: 1, price: 1 }],
    },
  });
  check('Mavjud bo\'lmagan mahsulot rad etiladi', fakePrice.status === 422);

  if (WITH_ORDER) {
    const prodId = prods.json.products[0].id;
    const realPrice = prods.json.products[0].price;
    const order = await api('POST', '/api/orders', {
      auth: bearer,
      body: {
        type: 'product',
        language: 'uz',
        customer: {
          name: 'SINOV — Aqua Plus',
          phone: '+998901234567',
          region: 'Toshkent shahri',
          district: 'Chilonzor',
          address: 'Sinov manzili 1',
          preferredDate: new Date(Date.now() + 864e5).toISOString().slice(0, 10),
          preferredTime: '09:00 - 12:00',
          comment: 'Bu avtomatik sinov buyurtmasi',
        },
        items: [{ kind: 'product', id: prodId, quantity: 2, price: 1 }], // narx 1 deb yuboramiz — e'tiborga olinmasligi kerak
      },
    });
    check('POST /api/orders (buyurtma yaratildi)', order.status === 201 && order.json?.order?.orderNumber > 0,
      `#${order.json?.order?.orderNumber}`);
    check('Narx mijozdan emas, bazadan olindi', order.json?.order?.totalPrice === realPrice * 2,
      `${order.json?.order?.totalPrice} = ${realPrice} × 2`);

    const myOrders = await api('GET', '/api/orders/my', { auth: bearer });
    check('GET /api/orders/my', myOrders.status === 200 && myOrders.json?.orders?.length > 0);

    const orderId = order.json?.order?.id;
    const statusRes = await api('PATCH', `/api/admin/orders/${orderId}`, {
      auth: bearer,
      body: { status: 'confirmed', adminNote: 'Sinov izohi' },
    });
    check('PATCH /api/admin/orders/:id (holat)', statusRes.status === 200 && statusRes.json?.order?.status === 'confirmed');

    const del = await api('DELETE', `/api/admin/orders/${orderId}`, { auth: bearer });
    check('DELETE /api/admin/orders/:id (tozalash)', del.status === 200);
  }

  // Sinov mahsulotini o'chirish
  const deleted = await api('DELETE', `/api/admin/products/${newId}`, { auth: bearer });
  check('DELETE /api/admin/products/:id (tozalash)', deleted.status === 200);

  console.log(`\n${fail === 0 ? '✅' : '❌'} Natija: ${pass} o'tdi, ${fail} xato\n`);
  process.exit(fail === 0 ? 0 : 1);
})().catch((e) => {
  console.error('\n💥 Sinov uzildi:', e.message);
  process.exit(1);
});
