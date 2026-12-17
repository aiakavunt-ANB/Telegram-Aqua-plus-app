import type {
  AdminStats,
  Bootstrap,
  Category,
  Lang,
  Order,
  Product,
  Service,
  Settings,
  AppUser,
} from './types';

/**
 * API manzili. Bo'sh bo'lsa — so'rovlar nisbiy yo'l bilan ketadi (/api/...)
 * va next.config.mjs dagi rewrite ularni backendga uzatadi.
 * Shu tufayli ilova istalgan domenda (tunnel, hosting) qayta sozlashsiz ishlaydi.
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

/* ───────────────────────── Token boshqaruvi ───────────────────────── */

const TOKEN_KEY = 'aquaplus_token';
let memoryToken: string | null = null;
/** Telegram initData — JWT bo'lmaganda zaxira sifatida ishlatiladi */
let initDataRaw: string | null = null;

export function setToken(token: string | null) {
  memoryToken = token;
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* localStorage mavjud emas */
  }
}

export function getToken(): string | null {
  if (memoryToken) return memoryToken;
  try {
    memoryToken = localStorage.getItem(TOKEN_KEY);
  } catch {
    memoryToken = null;
  }
  return memoryToken;
}

export function setInitData(raw: string | null) {
  initDataRaw = raw;
}

export function getInitData() {
  return initDataRaw;
}

function authHeader(): Record<string, string> {
  const token = getToken();
  if (token) return { authorization: `Bearer ${token}` };
  if (initDataRaw) return { authorization: `tma ${initDataRaw}` };
  return {};
}

/* ───────────────────────── So'rov yuborish ───────────────────────── */

export class ApiError extends Error {
  status: number;
  issues?: { path: string; message: string }[];

  constructor(message: string, status: number, issues?: { path: string; message: string }[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.issues = issues;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  signal?: AbortSignal;
  formData?: FormData;
  /** Kutish chegarasi (ms). 0 — chegarasiz. */
  timeoutMs?: number;
  /** Ichki: 401 dan keyingi takroriy urinish (cheksiz aylanishning oldini oladi) */
  retried?: boolean;
};

/** Sekin tarmoqda so'rov abadiy osilib qolmasligi uchun chegara */
const DEFAULT_TIMEOUT_MS = 25_000;

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = false, signal, formData, timeoutMs = DEFAULT_TIMEOUT_MS, retried = false } = opts;

  const headers: Record<string, string> = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (auth) Object.assign(headers, authHeader());

  // Chaqiruvchining signali va vaqt chegarasini birlashtiramiz
  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) ctrl.abort();
    else signal.addEventListener('abort', onAbort, { once: true });
  }
  const timer = timeoutMs > 0 ? setTimeout(() => ctrl.abort(), timeoutMs) : null;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
      signal: ctrl.signal,
      // GET uchun brauzer keshi ishlasin (ETag → 304, sekin tarmoqda katta yutuq).
      // O'zgartiruvchi so'rovlar hech qachon keshlanmaydi.
      cache: method === 'GET' ? 'default' : 'no-store',
    });
  } catch (e) {
    // Chaqiruvchi bekor qilgan bo'lsa — o'sha xatoni uzatamiz
    if (signal?.aborted) throw e;
    if ((e as Error).name === 'AbortError') {
      throw new ApiError('Server javob bermadi. Internetni tekshirib, qayta urining.', 0);
    }
    throw new ApiError('Serverga ulanib bo\'lmadi', 0);
  } finally {
    if (timer) clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onAbort);
  }

  let data: any = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text.slice(0, 200) };
    }
  }

  /*
   * Saqlangan JWT rad etildi, lekin Telegram initData qo'limizda.
   *
   * Bu odatda server kaliti (JWT_SECRET) almashganda bo'ladi — masalan
   * ilova yangi hostingga ko'chganda. Eski token brauzerda qolib ketadi
   * va har bir so'rovda 401 beradi. Foydalanuvchi buning sababini bilmaydi,
   * shunchaki "Autentifikatsiya muvaffaqiyatsiz" degan xabarni ko'radi.
   *
   * Shuning uchun: eski tokenni tashlaymiz, initData bilan qaytadan
   * kiramiz va so'rovni BIR MARTA takrorlaymiz. Foydalanuvchi hech narsa
   * sezmaydi.
   */
  if (res.status === 401 && auth && !retried && initDataRaw && getToken()) {
    setToken(null);
    try {
      const fresh = await request<{ token: string }>('/api/auth/telegram', {
        method: 'POST',
        body: { initData: initDataRaw },
        timeoutMs,
      });
      if (fresh?.token) setToken(fresh.token);
    } catch {
      /* qaytadan kirish ham yiqildi — pastdagi asl xato qaytadi */
    }
    return request<T>(path, { ...opts, retried: true });
  }

  if (!res.ok) {
    throw new ApiError(data?.error || `Xatolik (${res.status})`, res.status, data?.issues);
  }
  return data as T;
}

/* ───────────────────────── Ochiq endpointlar ───────────────────────── */

export const api = {
  bootstrap: (signal?: AbortSignal) => request<Bootstrap>('/api/catalog/bootstrap', { signal }),

  categories: (kind?: 'product' | 'service') =>
    request<{ categories: Category[] }>(`/api/catalog/categories${kind ? `?kind=${kind}` : ''}`),

  products: (params: { category?: string; q?: string; featured?: boolean; page?: number; limit?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.category) qs.set('category', params.category);
    if (params.q) qs.set('q', params.q);
    if (params.featured) qs.set('featured', 'true');
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    const s = qs.toString();
    return request<{ products: Product[]; total: number; page: number; pages: number }>(
      `/api/catalog/products${s ? `?${s}` : ''}`
    );
  },

  product: (idOrSlug: string | number) =>
    request<{ product: Product; related: Product[] }>(`/api/catalog/products/${idOrSlug}`),

  services: () => request<{ services: Service[] }>('/api/catalog/services'),

  service: (idOrSlug: string | number) => request<{ service: Service }>(`/api/catalog/services/${idOrSlug}`),

  settings: () => request<{ settings: Settings }>('/api/catalog/settings'),

  /** Kontent versiyasi — admin biror narsani o'zgartirganini bilish uchun */
  contentVersion: (signal?: AbortSignal) =>
    request<{ v: number }>('/api/catalog/version', { signal, timeoutMs: 8000 }),

  /* ───────────────────── Auth ───────────────────── */

  authTelegram: (initData: string) =>
    request<{ token: string; isAdmin: boolean; user: AppUser }>('/api/auth/telegram', {
      method: 'POST',
      body: { initData },
    }),

  me: () => request<{ isAdmin: boolean; user: AppUser }>('/api/auth/me', { auth: true }),

  setLanguage: (language: Lang) =>
    request<{ language: Lang }>('/api/auth/language', { method: 'PATCH', body: { language }, auth: true }),

  setPhone: (phone: string) =>
    request<{ phone: string }>('/api/auth/phone', { method: 'PATCH', body: { phone }, auth: true }),

  /* ───────────────────── Buyurtmalar ───────────────────── */

  createOrder: (payload: {
    type: 'product' | 'service' | 'consultation';
    language: Lang;
    customer: Record<string, string>;
    items: { kind: 'product' | 'service'; id: number; quantity: number }[];
  }) =>
    request<{ order: { id: number; orderNumber: number; status: string; totalPrice: number } }>('/api/orders', {
      method: 'POST',
      body: payload,
      auth: true,
    }),

  myOrders: () => request<{ orders: Order[] }>('/api/orders/my', { auth: true }),
};

/* ───────────────────────── Admin endpointlari ───────────────────────── */

export const adminApi = {
  stats: () => request<{ stats: AdminStats; recentOrders: Order[] }>('/api/admin/stats', { auth: true }),

  orders: (params: { status?: string; type?: string; q?: string; page?: number } = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && qs.set(k, String(v)));
    const s = qs.toString();
    return request<{ orders: Order[]; total: number; page: number; pages: number }>(
      `/api/admin/orders${s ? `?${s}` : ''}`,
      { auth: true }
    );
  },

  order: (id: number) => request<{ order: Order }>(`/api/admin/orders/${id}`, { auth: true }),

  updateOrder: (id: number, patch: { status?: string; adminNote?: string }) =>
    request<{ order: Order }>(`/api/admin/orders/${id}`, { method: 'PATCH', body: patch, auth: true }),

  deleteOrder: (id: number) => request<{ ok: true }>(`/api/admin/orders/${id}`, { method: 'DELETE', auth: true }),

  /* Umumiy CRUD */
  list: <T>(resource: 'products' | 'services' | 'categories', params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<{ items: T[]; total: number }>(`/api/admin/${resource}${qs ? `?${qs}` : ''}`, { auth: true });
  },

  get: <T>(resource: 'products' | 'services' | 'categories', id: number) =>
    request<{ item: T }>(`/api/admin/${resource}/${id}`, { auth: true }),

  create: <T>(resource: 'products' | 'services' | 'categories', body: unknown) =>
    request<{ item: T }>(`/api/admin/${resource}`, { method: 'POST', body, auth: true }),

  update: <T>(resource: 'products' | 'services' | 'categories', id: number, body: unknown) =>
    request<{ item: T }>(`/api/admin/${resource}/${id}`, { method: 'PATCH', body, auth: true }),

  remove: (resource: 'products' | 'services' | 'categories', id: number) =>
    request<{ ok: true }>(`/api/admin/${resource}/${id}`, { method: 'DELETE', auth: true }),

  removeCategoryWithItems: (id: number) =>
    request<{ deletedProducts: number; deletedServices: number }>(`/api/admin/categories/${id}/with-items`, {
      method: 'DELETE',
      auth: true,
    }),

  /* Sozlamalar */
  settings: () => request<{ map: Settings }>('/api/admin/settings', { auth: true }),

  saveSettings: (settings: Record<string, unknown>) =>
    request<{ map: Settings }>('/api/admin/settings', { method: 'PUT', body: { settings }, auth: true }),

  /* Foydalanuvchilar */
  users: (params: { q?: string; page?: number } = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && qs.set(k, String(v)));
    const s = qs.toString();
    return request<{ users: (AppUser & { isBlocked: boolean; ordersCount: number; createdAt: string })[]; total: number; pages: number }>(
      `/api/admin/users${s ? `?${s}` : ''}`
    , { auth: true });
  },

  setUserBlocked: (id: number, isBlocked: boolean) =>
    request<{ ok: true }>(`/api/admin/users/${id}`, { method: 'PATCH', body: { isBlocked }, auth: true }),

  /* Rasm yuklash */
  upload: async (files: File[]) => {
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    return request<{ urls: string[] }>('/api/upload', { method: 'POST', formData: fd, auth: true });
  },

  deleteUpload: (url: string) => request<{ ok: true }>('/api/upload', { method: 'DELETE', body: { url }, auth: true }),

  /* AI tarjima */
  translateStatus: () => request<{ configured: boolean }>('/api/translate/status', { auth: true }),

  translate: (text: string, from: Lang, to: Lang) =>
    request<{ text: string }>('/api/translate', { method: 'POST', body: { text, from, to }, auth: true }),

  translateFields: (fields: Record<string, string>, from: Lang, to: Lang) =>
    request<{ translations: Record<string, string> }>('/api/translate/fields', {
      method: 'POST',
      body: { fields, from, to },
      auth: true,
    }),
};
