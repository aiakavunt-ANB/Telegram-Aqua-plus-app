'use client';

import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { useI18n } from '@/hooks/useI18n';
import { useTelegram } from '@/hooks/useTelegram';
import { useCart } from '@/hooks/useCart';
import { useAppStore } from '@/store/appStore';
import { cn } from '@/lib/utils';
import { LANG_LABEL } from '@/lib/i18n';
import type { Lang, Localized } from '@/lib/types';

/** Ro'yxatdagi bitta qator */
function Row({
  icon,
  label,
  value,
  href,
  onClick,
  badge,
}: {
  icon: string;
  label: string;
  value?: string;
  href?: string;
  onClick?: () => void;
  badge?: number;
}) {
  const inner = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-aqua-50 text-base">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold text-ink-900">{label}</span>
      {Boolean(badge) && (
        <span className="flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-aqua-600 px-1.5 text-[11px] font-bold text-white">
          {badge}
        </span>
      )}
      {value && <span className="truncate text-[13.5px] text-ink-500">{value}</span>}
      {(href || onClick) && <span className="text-ink-300">›</span>}
    </>
  );

  const cls = 'flex w-full items-center gap-3 py-3 text-left';
  if (href) return <Link href={href} className={cls}>{inner}</Link>;
  if (onClick) return <button onClick={onClick} className={cls}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}

export default function ProfilePage() {
  const { t, L, lang, setLang } = useI18n();
  const { user: tgUser, openLink, haptic } = useTelegram();
  const { count } = useCart();
  const appUser = useAppStore((s) => s.user);
  const isAdmin = useAppStore((s) => s.isAdmin);
  const settings = useAppStore((s) => s.settings);

  const firstName = appUser?.firstName || tgUser?.first_name || '';
  const lastName = appUser?.lastName || tgUser?.last_name || '';
  const username = appUser?.username || tgUser?.username || '';
  const fullName = [firstName, lastName].filter(Boolean).join(' ');
  const initial = (firstName || username || '?').charAt(0).toUpperCase();

  const telegram = (settings['contacts.telegram'] as string) || '';
  const address = L(settings['contacts.address'] as Localized);
  const workHours = L(settings['contacts.workHours'] as Localized);

  return (
    <AppShell>
      <div className="container-app space-y-3 py-3">
        {/* ───────── Foydalanuvchi ───────── */}
        <section className="flex items-center gap-3.5 rounded-2xl bg-gradient-to-r from-aqua-100 via-aqua-200 to-aqua-300 p-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-[22px] font-bold text-aqua-700 shadow-sm">
            {initial}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[17px] font-bold text-aqua-950">
              {fullName || t.profileGuest}
            </span>
            <span className="block truncate text-[13px] text-aqua-900/70">
              {username ? `@${username}` : t.profileNoName}
            </span>
          </span>
        </section>

        {/* ───────── Til ───────── */}
        <section className="rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-ink-200/60">
          <h2 className="mb-2 text-[12.5px] font-bold uppercase tracking-wide text-ink-400">{t.profileLang}</h2>
          <div className="grid grid-cols-2 gap-2">
            {(['uz', 'ru'] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => {
                  setLang(l);
                  haptic('select');
                }}
                className={cn(
                  'rounded-xl border px-3 py-2.5 text-[14px] font-semibold transition-colors',
                  l === lang
                    ? 'border-aqua-500 bg-aqua-50 text-aqua-700'
                    : 'border-ink-200 bg-white text-ink-600 hover:border-aqua-300'
                )}
              >
                {LANG_LABEL[l]}
                {l === lang && <span className="ml-1.5 text-aqua-600">✓</span>}
              </button>
            ))}
          </div>
        </section>

        {/* ───────── Havolalar ───────── */}
        <section className="rounded-2xl bg-white px-3.5 shadow-card ring-1 ring-ink-200/60">
          <div className="divide-y divide-ink-200/70">
            <Row icon="📋" label={t.navOrders} href="/orders" />
            <Row icon="🛒" label={t.profileCart} href="/cart" badge={count} />
            <Row icon="💧" label={t.navCatalog} href="/catalog" />
            {isAdmin && <Row icon="⚙️" label={t.navAdmin} href="/admin" />}
          </div>
        </section>

        {/* ───────── Aloqa ───────── */}
        {(telegram || address || workHours) && (
          <section className="rounded-2xl bg-white px-3.5 shadow-card ring-1 ring-ink-200/60">
            <h2 className="pt-3 text-[12.5px] font-bold uppercase tracking-wide text-ink-400">
              {t.profileContacts}
            </h2>
            <div className="divide-y divide-ink-200/70">
              {telegram && (
                <Row
                  icon="✈️"
                  label={telegram}
                  onClick={() => openLink(`https://t.me/${telegram.replace('@', '')}`)}
                />
              )}
              {address && <Row icon="📍" label={address} />}
              {workHours && <Row icon="🕒" label={workHours} />}
            </div>
          </section>
        )}

        <p className="pb-1 text-center text-[11.5px] text-ink-400">
          © {new Date().getFullYear()} {(settings['brand.name'] as string) || 'Aqua Plus'}
        </p>
      </div>
    </AppShell>
  );
}
