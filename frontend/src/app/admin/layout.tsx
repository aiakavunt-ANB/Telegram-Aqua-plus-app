'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Header } from '@/components/layout/Header';
import { EmptyState, PageLoader } from '@/components/ui/Feedback';
import { LinkButton } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18n';
import type { Dict } from '@/lib/i18n';
import { useAppStore } from '@/store/appStore';
import { useTelegramContext } from '@/providers/TelegramProvider';
import { cn } from '@/lib/utils';

type NavItem = { href: string; key: keyof Dict; icon: string; exact?: boolean };

const NAV: NavItem[] = [
  { href: '/admin', key: 'adminDashboard', icon: '📊', exact: true },
  { href: '/admin/orders', key: 'adminOrders', icon: '📋' },
  { href: '/admin/products', key: 'adminProducts', icon: '💧' },
  { href: '/admin/services', key: 'adminServices', icon: '🔧' },
  { href: '/admin/categories', key: 'adminCategories', icon: '🗂' },
  { href: '/admin/settings', key: 'adminSettings', icon: '⚙️' },
  { href: '/admin/users', key: 'adminUsers', icon: '👥' },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '';
  const { t } = useI18n();
  const isAdmin = useAppStore((s) => s.isAdmin);
  const { initialized } = useTelegramContext();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-ink-50">
      <Header />

      {!initialized ? (
        <PageLoader text={t.loading} />
      ) : !isAdmin ? (
        <EmptyState
          icon="🔒"
          title={t.adminNoAccess}
          text={t.adminNoAccessHint}
          action={<LinkButton href="/">{t.backHome}</LinkButton>}
        />
      ) : (
        <>
          {/* ── Bo'limlar ── */}
          <div className="sticky top-14 z-30 border-b border-ink-200/70 bg-white">
            <div className="container-app scroll-x py-2.5">
              {NAV.map((item) => {
                const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn('chip whitespace-nowrap', active && 'chip-active')}
                  >
                    <span aria-hidden>{item.icon}</span>
                    {String(t[item.key])}
                  </Link>
                );
              })}
            </div>
          </div>

          <main className="container-app flex-1 py-4">{children}</main>
        </>
      )}
    </div>
  );
}
