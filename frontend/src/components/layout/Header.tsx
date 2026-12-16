'use client';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/store/appStore';
import { useTelegram } from '@/hooks/useTelegram';
import { cn, imageUrl } from '@/lib/utils';
import { LANG_LABEL } from '@/lib/i18n';
import type { Lang } from '@/lib/types';
import { useState } from 'react';

function LangSwitch() {
  const { lang, setLang } = useI18n();
  const { haptic } = useTelegram();
  const [open, setOpen] = useState(false);

  const pick = (l: Lang) => {
    setLang(l);
    setOpen(false);
    haptic('select');
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Til"
        aria-expanded={open}
        className="flex h-9 items-center gap-1.5 rounded-full border border-ink-200 bg-white pl-2.5 pr-2 text-[13px] font-semibold text-ink-700 transition-colors hover:border-aqua-300"
      >
        <svg viewBox="0 0 24 24" aria-hidden className="h-[18px] w-[18px] text-aqua-600" fill="none" stroke="currentColor" strokeWidth={1.9}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18" />
        </svg>
        <span className="uppercase">{lang}</span>
        <svg viewBox="0 0 24 24" aria-hidden className="h-3.5 w-3.5 text-ink-400" fill="none" stroke="currentColor" strokeWidth={2.4}>
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <>
          <button className="fixed inset-0 z-10 cursor-default" aria-hidden onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-1.5 w-40 overflow-hidden rounded-xl border border-ink-200 bg-white py-1 shadow-float animate-scale-in">
            {(['uz', 'ru'] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => pick(l)}
                className={cn(
                  'flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-[14px] transition-colors hover:bg-ink-50',
                  l === lang ? 'font-semibold text-aqua-700' : 'text-ink-700'
                )}
              >
                <span aria-hidden className="w-7 text-[11px] font-bold uppercase text-ink-400">{l}</span>
                {LANG_LABEL[l]}
                {l === lang && <span className="ml-auto text-aqua-600">✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * O'ng yuqoridagi ⋮ menyu.
 * Bo'sh bezak emas — har bir bandi haqiqiy sahifaga olib boradi.
 */
function MoreMenu() {
  const { t } = useI18n();
  const isAdmin = useAppStore((s) => s.isAdmin);
  const { haptic } = useTelegram();
  const [open, setOpen] = useState(false);

  const items: { href: string; label: string; icon: string }[] = [
    { href: '/', label: t.navHome, icon: '🏠' },
    { href: '/catalog', label: t.navCatalog, icon: '💧' },
    { href: '/orders', label: t.navOrders, icon: '📋' },
    { href: '/cart', label: t.profileCart, icon: '🛒' },
    { href: '/profile', label: t.navProfile, icon: '👤' },
  ];
  if (isAdmin) items.push({ href: '/admin', label: t.navAdmin, icon: '⚙️' });

  return (
    <div className="relative">
      <button
        onClick={() => { setOpen((o) => !o); haptic('select'); }}
        aria-label={t.navProfile}
        aria-expanded={open}
        className="flex h-9 w-7 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-ink-100"
      >
        <svg viewBox="0 0 24 24" aria-hidden className="h-[18px] w-[18px]" fill="currentColor">
          <circle cx="12" cy="5" r="1.9" />
          <circle cx="12" cy="12" r="1.9" />
          <circle cx="12" cy="19" r="1.9" />
        </svg>
      </button>

      {open && (
        <>
          <button className="fixed inset-0 z-10 cursor-default" aria-hidden onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-1.5 w-44 overflow-hidden rounded-xl border border-ink-200 bg-white py-1 shadow-float animate-scale-in">
            {items.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2.5 text-[14px] text-ink-700 transition-colors hover:bg-ink-50"
              >
                <span aria-hidden className="w-5 text-center">{it.icon}</span>
                {it.label}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function Header({ title, back }: { title?: string; back?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t, L } = useI18n();
  const settings = useAppStore((s) => s.settings);

  const brandName = (settings['brand.name'] as string) || t.appName;
  const tagline = L(settings['brand.tagline'] as never);
  const logo = imageUrl(settings['brand.logo'] as string);
  const isAdminArea = pathname?.startsWith('/admin');

  return (
    <header className="sticky top-0 z-40 bg-ink-50 px-3 pb-1.5 pt-2">
      <div className="flex h-14 items-center gap-2.5 rounded-[18px] bg-white px-3 shadow-card ring-1 ring-ink-200/60">
        {back ? (
          <button
            onClick={() => router.back()}
            aria-label={t.back}
            className="-ml-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-600 transition-colors hover:bg-ink-100"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2}>
              <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ) : (
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt={brandName} className="h-8 w-8 rounded-lg object-cover" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-aqua-500 to-aqua-700 text-lg shadow-sm">
                💧
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-bold leading-tight text-ink-950">{brandName}</span>
              {tagline && <span className="block truncate text-[11px] leading-tight text-ink-500">{tagline}</span>}
            </span>
          </Link>
        )}

        {back && title && (
          <h1 className="min-w-0 flex-1 truncate text-[16px] font-semibold text-ink-950">{title}</h1>
        )}

        <div className="ml-auto flex items-center gap-2">
          {isAdminArea && (
            <Link
              href="/"
              className="flex h-9 items-center gap-1.5 rounded-full border border-ink-200 bg-white px-3 text-[12.5px] font-semibold text-ink-700"
            >
              ← {t.navHome}
            </Link>
          )}
          <LangSwitch />
          {!isAdminArea && <MoreMenu />}
        </div>
      </div>
    </header>
  );
}
