'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { OrderForm } from '@/components/features/OrderForm';
import { OrderSuccess } from '@/components/features/OrderSuccess';
import { EmptyState } from '@/components/ui/Feedback';
import { LinkButton } from '@/components/ui/Button';
import { Thumb } from '@/components/ui/Misc';
import { useI18n } from '@/hooks/useI18n';
import { useCart } from '@/hooks/useCart';
import { useBackButton } from '@/hooks/useTelegram';
import { imageUrl, priceLabel } from '@/lib/utils';

export default function CheckoutPage() {
  const router = useRouter();
  const { lang, t, L } = useI18n();
  const { lines, total, isEmpty, hydrated } = useCart();
  const [orderNumber, setOrderNumber] = useState<number | null>(null);

  useBackButton(orderNumber ? null : () => router.back());

  if (orderNumber) {
    return (
      <AppShell nav={false}>
        <OrderSuccess orderNumber={orderNumber} />
      </AppShell>
    );
  }

  if (hydrated && isEmpty) {
    return (
      <AppShell back title={t.checkoutTitle}>
        <EmptyState
          icon="🛒"
          title={t.cartEmpty}
          text={t.cartEmptyHint}
          action={<LinkButton href="/catalog">{t.goToCatalog}</LinkButton>}
        />
      </AppShell>
    );
  }

  const hasService = lines.some((l) => l.kind === 'service');
  const hasProduct = lines.some((l) => l.kind === 'product');
  const type = hasProduct ? 'product' : hasService ? 'service' : 'product';

  return (
    <AppShell back title={t.checkoutTitle} nav={false} padBottom={false}>
      <div className="container-app space-y-5 py-4">
        {/* ── Buyurtma tarkibi ── */}
        <section className="card overflow-hidden">
          <h2 className="px-4 pb-2 pt-3.5 text-[15px] font-semibold text-ink-950">{t.yourOrder}</h2>
          <div className="divide-y divide-ink-200/60">
            {lines.map((line) => (
              <div key={`${line.kind}:${line.id}`} className="flex items-center gap-3 px-4 py-2.5">
                <Thumb
                  src={imageUrl(line.image)}
                  alt={L(line.title)}
                  emoji={line.kind === 'service' ? '🔧' : '💧'}
                  className="h-11 w-11 rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2-custom text-[13.5px] font-medium leading-snug text-ink-900">
                    {L(line.title)}
                  </p>
                  {line.quantity > 1 && <p className="text-[12px] text-ink-500">× {line.quantity}</p>}
                </div>
                <span className="shrink-0 text-[13.5px] font-semibold tabular text-ink-900">
                  {priceLabel(line.price * line.quantity, lang)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <OrderForm
          type={type}
          total={total}
          items={lines.map((l) => ({ kind: l.kind, id: l.id, quantity: l.quantity }))}
          onSuccess={setOrderNumber}
        />
      </div>
    </AppShell>
  );
}
