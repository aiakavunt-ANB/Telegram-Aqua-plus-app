'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { StatusPill } from '@/components/ui/Misc';
import { useI18n } from '@/hooks/useI18n';
import { api } from '@/lib/api';
import { formatDateTime, priceLabel, STATUS_COLOR } from '@/lib/utils';
import type { Order } from '@/lib/types';

/**
 * Mijozning oxirgi buyurtmalari — savatchada ko'rsatiladi.
 *
 * Mijoz buyurtma bergandan keyin savat bo'shaydi va "Savat bo'sh"
 * yozuvi chiqadi. Bu chalg'itadi: buyurtma ketganmi yoki yo'qmi,
 * bilib bo'lmaydi. Shuning uchun shu yerda oxirgi buyurtmalar va
 * ularning holati ko'rinib turadi.
 *
 * Kirish amalga oshmagan bo'lsa (masalan, ilova Telegramdan tashqarida
 * ochilgan) hech narsa chizilmaydi — xato ko'rsatishdan ma'no yo'q.
 */
export function RecentOrders({ limit = 3 }: { limit?: number }) {
  const { lang, t, L } = useI18n();
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    let alive = true;
    api
      .myOrders()
      .then((r) => {
        if (alive) setOrders(r.orders.slice(0, limit));
      })
      .catch(() => {
        if (alive) setOrders([]);
      });
    return () => {
      alive = false;
    };
  }, [limit]);

  if (!orders || orders.length === 0) return null;

  return (
    <section className="space-y-2.5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[15px] font-bold text-ink-950">{t.lastOrders}</h2>
        <Link href="/orders" className="text-[13px] font-medium text-aqua-700 hover:underline">
          {t.seeAllOrders}
        </Link>
      </div>

      {orders.map((o) => (
        <Link
          key={o.id}
          href="/orders"
          className="card block px-4 py-3 transition-colors hover:bg-ink-50/60"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[14.5px] font-bold tabular text-ink-950">#{o.orderNumber}</p>
              <p className="text-[12px] text-ink-500">{formatDateTime(o.createdAt, lang)}</p>
            </div>
            <StatusPill label={t.statuses[o.status] || o.status} className={STATUS_COLOR[o.status]} />
          </div>

          {o.items.length > 0 && (
            <p className="line-clamp-2-custom mt-2 text-[13px] leading-snug text-ink-700">
              {o.items.map((it) => L(it.title)).join(', ')}
            </p>
          )}

          <div className="mt-2 flex items-center justify-between gap-3">
            {/* Yangi buyurtma uchun aniq gap: yuborildi va javob kutilmoqda */}
            <span className="text-[12.5px] text-ink-500">
              {o.status === 'new' ? `📨 ${t.yourOrderSent} · ${t.awaitingConfirm}` : t.types[o.type] || o.type}
            </span>
            {o.totalPrice > 0 && (
              <span className="shrink-0 text-[14px] font-bold tabular text-aqua-800">
                {priceLabel(o.totalPrice, lang)}
              </span>
            )}
          </div>
        </Link>
      ))}
    </section>
  );
}
