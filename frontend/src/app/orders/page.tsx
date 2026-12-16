'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/Feedback';
import { LinkButton } from '@/components/ui/Button';
import { StatusPill, Thumb } from '@/components/ui/Misc';
import { useI18n } from '@/hooks/useI18n';
import { api, ApiError } from '@/lib/api';
import { formatDateTime, imageUrl, priceLabel, STATUS_COLOR } from '@/lib/utils';
import type { Order } from '@/lib/types';

export default function OrdersPage() {
  const { lang, t, L } = useI18n();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setError(null);
    setOrders(null);
    api
      .myOrders()
      .then((r) => setOrders(r.orders))
      .catch((e) => setError(e instanceof ApiError ? e.message : t.error));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload]);

  return (
    <AppShell requireAuth>
      <div className="container-app py-4">
        <h1 className="mb-4 text-[22px] font-bold text-ink-950">{t.ordersTitle}</h1>

        {error ? (
          <ErrorState title={t.error} text={error} retryLabel={t.retry} onRetry={() => setReload((r) => r + 1)} />
        ) : orders === null ? (
          <ListSkeleton rows={3} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon="📋"
            title={t.noOrders}
            text={t.noOrdersHint}
            action={<LinkButton href="/catalog">{t.goToCatalog}</LinkButton>}
          />
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <article key={o.id} className="card overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-ink-200/60 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold tabular text-ink-950">#{o.orderNumber}</p>
                    <p className="text-[12px] text-ink-500">{formatDateTime(o.createdAt, lang)}</p>
                  </div>
                  <StatusPill label={t.statuses[o.status] || o.status} className={STATUS_COLOR[o.status]} />
                </div>

                {o.items.length > 0 && (
                  <div className="divide-y divide-ink-200/50">
                    {o.items.map((item, i) => (
                      <div key={i} className="flex items-center gap-3 px-4 py-2.5">
                        <Thumb
                          src={imageUrl(item.image)}
                          alt={L(item.title)}
                          emoji={item.kind === 'service' ? '🔧' : '💧'}
                          className="h-10 w-10 rounded-lg"
                        />
                        <p className="line-clamp-2-custom min-w-0 flex-1 text-[13.5px] leading-snug text-ink-800">
                          {L(item.title)}
                          {item.quantity > 1 && <span className="text-ink-500"> × {item.quantity}</span>}
                        </p>
                        <span className="shrink-0 text-[13px] font-semibold tabular text-ink-700">
                          {priceLabel(item.price * item.quantity, lang)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 bg-ink-50/70 px-4 py-2.5">
                  <span className="text-[12.5px] text-ink-500">{t.types[o.type] || o.type}</span>
                  {o.totalPrice > 0 && (
                    <span className="text-[15px] font-bold tabular text-aqua-800">
                      {priceLabel(o.totalPrice, lang)}
                    </span>
                  )}
                </div>

                {(o.customer.address || o.customer.preferredDate) && (
                  <div className="space-y-1 px-4 py-2.5 text-[12.5px] text-ink-500">
                    {o.customer.address && (
                      <p>
                        📍 {[o.customer.region, o.customer.district, o.customer.address].filter(Boolean).join(', ')}
                      </p>
                    )}
                    {(o.customer.preferredDate || o.customer.preferredTime) && (
                      <p>🗓 {[o.customer.preferredDate, o.customer.preferredTime].filter(Boolean).join(', ')}</p>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
