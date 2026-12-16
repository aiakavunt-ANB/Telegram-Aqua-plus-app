'use client';

import { useEffect } from 'react';
import { LinkButton } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18n';
import { useTelegram } from '@/hooks/useTelegram';

export function OrderSuccess({ orderNumber }: { orderNumber: number }) {
  const { t } = useI18n();
  const { haptic } = useTelegram();

  useEffect(() => {
    haptic('success');
  }, [haptic]);

  return (
    <div className="container-app flex min-h-[70vh] flex-col items-center justify-center py-10 text-center animate-slide-up">
      <div className="relative mb-5">
        <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/25" />
        <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-4xl">
          ✅
        </span>
      </div>

      <h1 className="text-[22px] font-bold text-ink-950">{t.successTitle}</h1>

      <div className="mt-4 rounded-2xl border border-aqua-200 bg-aqua-50 px-5 py-3.5">
        <p className="text-[12.5px] font-medium uppercase tracking-wide text-aqua-700">{t.successOrderNo}</p>
        <p className="mt-0.5 text-[26px] font-bold tabular leading-none text-aqua-900">#{orderNumber}</p>
      </div>

      <p className="mt-4 max-w-[30ch] text-[14px] leading-relaxed text-ink-600">{t.successText}</p>

      <div className="mt-7 flex w-full max-w-xs flex-col gap-2.5">
        <LinkButton href="/orders" fullWidth>
          {t.myOrders}
        </LinkButton>
        <LinkButton href="/" variant="outline" fullWidth>
          {t.backHome}
        </LinkButton>
      </div>
    </div>
  );
}
