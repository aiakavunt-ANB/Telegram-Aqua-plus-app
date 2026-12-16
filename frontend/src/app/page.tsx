import HomeClient from './home-client';
import type { Bootstrap } from '@/lib/types';

/**
 * Bosh sahifa ma'lumoti SERVERDA olinadi.
 *
 * Nega: klient so'rovi tunnel/internet orqali ketadi va sekin tarmoqda 5 soniyagacha
 * cho'ziladi — shu vaqt davomida foydalanuvchi bo'sh skelet ko'rib turadi.
 * Server esa backendga to'g'ridan-to'g'ri localhost orqali murojaat qiladi (~25 ms),
 * shuning uchun HTML allaqachon to'ldirilgan holda yetib boradi: ilova DARHOL ochiladi.
 */
const BACKEND = (process.env.BACKEND_ORIGIN || 'http://localhost:4000').replace(/\/+$/, '');

/**
 * Sahifa QURILISH paytida emas, har so'rovda tayyorlanadi.
 * Sabab: qurilishda backend sovuq bo'lsa (baza ulanishi hali ochilmagan),
 * bo'sh "yuklanmoqda" holati HTMLga muzlab qolardi va hech qachon yangilanmasdi.
 * Backendning o'z keshi bor, shuning uchun bu ~3 ms turadi — lekin kontent
 * doim yangi bo'ladi: admin o'zgartirsa darhol ko'rinadi.
 */
export const dynamic = 'force-dynamic';

async function getBootstrap(): Promise<Bootstrap | null> {
  try {
    const res = await fetch(`${BACKEND}/api/catalog/bootstrap`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    return (await res.json()) as Bootstrap;
  } catch {
    // Backend javob bermasa sahifa baribir ochiladi — klient o'zi qayta so'raydi
    return null;
  }
}

export default async function HomePage() {
  const initial = await getBootstrap();
  return <HomeClient initial={initial} />;
}
