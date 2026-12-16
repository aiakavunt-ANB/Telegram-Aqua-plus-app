'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { useTelegram } from '@/hooks/useTelegram';
import { cn } from '@/lib/utils';

type Item = { href: string; label: string; icon: (active: boolean) => JSX.Element; match: (p: string) => boolean };

const home = (active: boolean) =>
  active ? (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="currentColor">
      <path d="M11.3 2.6a1 1 0 0 1 1.4 0l9 8.3a1 1 0 0 1-.7 1.7H19v8a1 1 0 0 1-1 1h-4v-6h-4v6H6a1 1 0 0 1-1-1v-8H3a1 1 0 0 1-.7-1.7z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth={1.9}>
      <path d="M3 10.5 12 3l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 9.8V20a1 1 0 0 0 1 1h3.5v-5.5h5V21H18a1 1 0 0 0 1-1V9.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );

const orders = (active: boolean) =>
  active ? (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="currentColor">
      <path d="M6.5 2h11A2.5 2.5 0 0 1 20 4.5v15A2.5 2.5 0 0 1 17.5 22h-11A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2zm2 5a1 1 0 0 0 0 2h7a1 1 0 1 0 0-2zm0 4a1 1 0 1 0 0 2h7a1 1 0 1 0 0-2zm0 4a1 1 0 1 0 0 2h4a1 1 0 1 0 0-2z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth={1.9}>
      <rect x="4" y="3" width="16" height="18" rx="2.5" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4" strokeLinecap="round" />
    </svg>
  );

const profile = (active: boolean) =>
  active ? (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="currentColor">
      <circle cx="12" cy="8" r="4.2" />
      <path d="M12 14c-4.2 0-7.5 2.4-7.5 5.3 0 1 .8 1.7 1.8 1.7h11.4c1 0 1.8-.8 1.8-1.7 0-2.9-3.3-5.3-7.5-5.3z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth={1.9}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c0-3.3 3.4-5.5 7.5-5.5s7.5 2.2 7.5 5.5" strokeLinecap="round" />
    </svg>
  );

export function BottomNavigation() {
  const pathname = usePathname() || '/';
  const { t } = useI18n();
  const { haptic } = useTelegram();

  if (pathname.startsWith('/admin')) return null;

  const items: Item[] = [
    { href: '/', label: t.navHome, icon: home, match: (p) => p === '/' },
    { href: '/orders', label: t.navOrders, icon: orders, match: (p) => p.startsWith('/orders') },
    { href: '/profile', label: t.navProfile, icon: profile, match: (p) => p.startsWith('/profile') },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200/80 bg-white">
      <div className="container-app flex items-stretch px-2 pb-[max(env(safe-area-inset-bottom),4px)] pt-1.5">
        {items.map((item, i) => {
          const active = item.match(pathname);
          return (
            <div key={item.href} className="flex min-w-0 flex-1 items-stretch">
              {i > 0 && <span aria-hidden className="my-2 w-px shrink-0 bg-ink-200/80" />}
              <Link
                href={item.href}
                onClick={() => haptic('light')}
                className={cn(
                  'flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors',
                  active ? 'text-aqua-600' : 'text-ink-400 hover:text-ink-600'
                )}
              >
                {item.icon(active)}
                <span className="w-full truncate text-center text-[11px] font-semibold leading-tight">
                  {item.label}
                </span>
              </Link>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
