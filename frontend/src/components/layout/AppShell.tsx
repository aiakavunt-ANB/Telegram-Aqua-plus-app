'use client';

import type { ReactNode } from 'react';
import { Header } from './Header';
import { BottomNavigation } from './BottomNavigation';
import { useTelegramContext } from '@/providers/TelegramProvider';
import { useI18n } from '@/hooks/useI18n';
import { PageLoader, ErrorState } from '@/components/ui/Feedback';
import { cn } from '@/lib/utils';

/**
 * Sahifalar uchun umumiy karkas: header + kontent + pastki navigatsiya.
 * Autentifikatsiya tugamaguncha yuklanish ko'rsatkichi chiqadi.
 */
export function AppShell({
  children,
  title,
  back,
  nav = true,
  padBottom = true,
  requireAuth = false,
  className,
}: {
  children: ReactNode;
  title?: string;
  back?: boolean;
  nav?: boolean;
  padBottom?: boolean;
  requireAuth?: boolean;
  className?: string;
}) {
  const { initialized, authError, retryAuth } = useTelegramContext();
  const { t } = useI18n();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-ink-50">
      <Header title={title} back={back} />

      {/*
        Kontent autentifikatsiyani KUTMAYDI.
        Avval butun sahifa `initialized` bo'lguncha yashirilardi — ya'ni katalog,
        narxlar va xizmatlar tayyor bo'lsa ham foydalanuvchi Telegram tekshiruvi
        tugaguncha aylanani ko'rib turardi. Sekin tarmoqda bu bir necha soniya.
        Ko'rish uchun ruxsat kerak emas; faqat buyurtma va shaxsiy sahifalar
        (requireAuth) kutadi. Xavfsizlik o'zgarmaydi: buyurtmani baribir backend
        initData imzosi bilan tekshiradi.
      */}
      <main className={cn('flex-1', padBottom && nav && 'pb-[76px]', className)}>
        {requireAuth && !initialized ? (
          <PageLoader text={t.loading} />
        ) : requireAuth && authError ? (
          <ErrorState title={t.authFailed} text={authError} retryLabel={t.retry} onRetry={retryAuth} />
        ) : (
          children
        )}
      </main>

      {nav && <BottomNavigation />}
    </div>
  );
}
