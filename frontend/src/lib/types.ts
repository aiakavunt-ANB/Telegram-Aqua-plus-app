export type Lang = 'uz' | 'ru';

export type Localized = { uz: string; ru: string };

export type Category = {
  id: number;
  kind: 'product' | 'service';
  slug: string;
  name: Localized;
  description: Localized;
  icon: string;
  image: string;
  sortOrder: number;
  isActive: boolean;
};

export type Spec = { label: Localized; value: Localized };

export type Product = {
  id: number;
  slug: string;
  categoryId: number | null;
  Category?: Pick<Category, 'id' | 'slug' | 'name' | 'icon'> | null;
  category?: Pick<Category, 'id' | 'slug' | 'name' | 'icon'> | null;
  title: Localized;
  shortDescription: Localized;
  description: Localized;
  price: number;
  oldPrice: number;
  unit: Localized;
  badge: Localized;
  images: string[];
  specs: Spec[];
  inStock: boolean;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  viewsCount: number;
};

export type Service = {
  id: number;
  slug: string;
  categoryId: number | null;
  title: Localized;
  shortDescription: Localized;
  description: Localized;
  price: number;
  priceNote: Localized;
  duration: Localized;
  icon: string;
  image: string;
  includes: Localized[];
  isFree: boolean;
  isActive: boolean;
  sortOrder: number;
};

export type OrderStatus = 'new' | 'confirmed' | 'in_progress' | 'done' | 'cancelled';
export type OrderType = 'product' | 'service' | 'consultation';

export type OrderItem = {
  kind: 'product' | 'service';
  refId: number;
  title: Localized;
  price: number;
  quantity: number;
  image: string;
};

export type Order = {
  id: number;
  orderNumber: number;
  type: OrderType;
  language: Lang;
  telegramId: number | null;
  customerName: string;
  customerPhone: string;
  customer: {
    name: string;
    phone: string;
    region: string;
    district: string;
    address: string;
    preferredDate: string;
    preferredTime: string;
    comment: string;
  };
  items: OrderItem[];
  totalPrice: number;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: string; by: number | null }[];
  adminNote: string;
  createdAt: string;
  updatedAt: string;
};

export type AppUser = {
  id: number;
  telegramId: number;
  firstName: string;
  lastName: string;
  username: string;
  language: Lang;
  phone: string;
};

export type Advantage = { icon: string; title: Localized; text: Localized };

/** Bosh sahifadagi xizmat qatori (admin tahrirlaydi) */
export type HomeTile = {
  art: string;        // ichki illyustratsiya: purifier | filter | service | install | consult
  icon: string;       // qator ikoni: drop | refresh | gear | home | phone
  image: string;      // admin yuklagan rasm — bo'lsa illyustratsiya o'rniga shu chiqadi
  href: string;
  title: Localized;
  subtitle: Localized;
};

export type Settings = Record<string, unknown> & {
  'brand.name'?: string;
  'brand.tagline'?: Localized;
  'brand.logo'?: string;
  'home.heroTitle'?: Localized;
  'home.heroSubtitle'?: Localized;
  'home.heroCta'?: Localized;
  'home.advantages'?: Advantage[];
  'home.tiles'?: HomeTile[];
  'contacts.telegram'?: string;
  'contacts.address'?: Localized;
  'contacts.workHours'?: Localized;
  'contacts.instagram'?: string;
  /** Kompaniya sayti — batafsil ma'lumot uchun */
  'contacts.website'?: string;
  'about.text'?: Localized;
  'order.regions'?: Localized[];
  'order.timeSlots'?: string[];
};

export type Bootstrap = {
  ok: true;
  categories: Category[];
  featured: Product[];
  services: Service[];
  settings: Settings;
};

export type AdminStats = {
  orders: {
    total: number;
    today: number;
    week: number;
    byStatus: Record<OrderStatus, number>;
  };
  users: number;
  products: number;
  services: number;
  revenue: number;
};

export type CartLine = {
  kind: 'product' | 'service';
  id: number;
  slug: string;
  title: Localized;
  price: number;
  image: string;
  quantity: number;
};
