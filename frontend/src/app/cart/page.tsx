'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Button, LinkButton, StickyActionBar } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';
import { QuantityStepper, Thumb } from '@/components/ui/Misc';
import { ConfirmDialog } from '@/components/ui/Modal';
import { RecentOrders } from '@/components/features/RecentOrders';
import { useI18n } from '@/hooks/useI18n';
import { useCart } from '@/hooks/useCart';
import { useTelegram } from '@/hooks/useTelegram';
import { imageUrl, priceLabel } from '@/lib/utils';

export default function CartPage() {
  const router = useRouter();
  const { lang, t, L } = useI18n();
  const { lines, total, count, isEmpty, hydrated, setQuantity, remove, clear } = useCart();
  const { haptic } = useTelegram();
  const [confirmClear, setConfirmClear] = useState(false);

  if (!hydrated) {
    return (
      <AppShell>
        <div className="container-app space-y-3 py-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-24" />
          ))}
        </div>
      </AppShell>
    );
  }

  if (isEmpty) {
    /*
     * Savat bo'sh. Lekin mijoz endigina buyurtma bergan bo'lishi
     * mumkin — o'shanda savat tozalanadi. Faqat "Savat bo'sh" deb
     * qo'yish chalg'itadi, shuning uchun oxirgi buyurtmalar ham
     * shu yerda ko'rsatiladi.
     */
    return (
      <AppShell>
        <EmptyState
          icon="🛒"
          title={t.cartEmpty}
          text={t.cartEmptyHint}
          action={<LinkButton href="/catalog">{t.goToCatalog}</LinkButton>}
        />
        <div className="container-app pb-6">
          <RecentOrders />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="container-app py-4">
        <div className="mb-3.5 flex items-baseline justify-between">
          <h1 className="text-[22px] font-bold text-ink-950">{t.cartTitle}</h1>
          <button
            onClick={() => setConfirmClear(true)}
            className="text-[13px] font-medium text-red-600 hover:underline"
          >
            {t.clearCart}
          </button>
        </div>

        <div className="space-y-2.5">
          {lines.map((line) => (
            <div key={`${line.kind}:${line.id}`} className="card flex gap-3 p-3">
              <Link href={line.kind === 'product' ? `/product/${line.slug}` : `/service/${line.slug}`}>
                <Thumb
                  src={imageUrl(line.image)}
                  alt={L(line.title)}
                  emoji={line.kind === 'service' ? '🔧' : '💧'}
                  className="h-20 w-20 rounded-xl"
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start gap-2">
                  <Link
                    href={line.kind === 'product' ? `/product/${line.slug}` : `/service/${line.slug}`}
                    className="line-clamp-2-custom min-w-0 flex-1 text-[14px] font-semibold leading-snug text-ink-950"
                  >
                    {L(line.title)}
                  </Link>
                  <button
                    onClick={() => {
                      remove(line.kind, line.id);
                      haptic('light');
                    }}
                    aria-label={t.remove}
                    className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>

                <p className="mt-0.5 text-[13px] tabular text-ink-500">{priceLabel(line.price, lang)}</p>

                <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                  {line.kind === 'product' ? (
                    <QuantityStepper
                      value={line.quantity}
                      onChange={(v) => setQuantity(line.kind, line.id, v)}
                      size="sm"
                    />
                  ) : (
                    <span className="rounded-lg bg-aqua-50 px-2.5 py-1 text-[12px] font-semibold text-aqua-700">
                      {t.types.service}
                    </span>
                  )}
                  <span className="text-[15px] font-bold tabular text-aqua-800">
                    {priceLabel(line.price * line.quantity, lang)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Yakun ── */}
        <div className="mt-4 card p-4">
          <div className="flex items-center justify-between py-1.5 text-[13.5px] text-ink-600">
            <span>
              {count} {t.items}
            </span>
            <span className="tabular">{priceLabel(total, lang)}</span>
          </div>
          <hr className="my-2.5 border-ink-200/70" />
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold text-ink-950">{t.total}</span>
            <span className="text-[20px] font-bold tabular text-aqua-800">{priceLabel(total, lang)}</span>
          </div>
        </div>

        {/* Savatda narsa bo'lsa ham, avvalgi buyurtmalar holati kerak */}
        <div className="mt-5">
          <RecentOrders limit={2} />
        </div>

        <div className="h-24" />
      </div>

      <StickyActionBar className="bottom-[68px]">
        <div className="pb-1">
          <Button
            fullWidth
            size="lg"
            onClick={() => {
              haptic('medium');
              router.push('/checkout');
            }}
          >
            {t.checkout}
          </Button>
        </div>
      </StickyActionBar>

      <ConfirmDialog
        open={confirmClear}
        title={t.clearCart}
        text={t.deleteConfirmText}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        onConfirm={() => {
          clear();
          setConfirmClear(false);
          haptic('warning');
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </AppShell>
  );
}
