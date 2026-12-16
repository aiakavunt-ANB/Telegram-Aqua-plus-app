'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ErrorState, SectionTitle, Skeleton } from '@/components/ui/Feedback';
import { StatusPill } from '@/components/ui/Misc';
import { useI18n } from '@/hooks/useI18n';
import { adminApi, ApiError } from '@/lib/api';
import { CURRENCY, formatDateTime, money, priceLabel, STATUS_COLOR } from '@/lib/utils';
import type { AdminStats, Order } from '@/lib/types';

function StatCard({
  label,
  value,
  sub,
  tone = 'aqua',
  href,
}: {
  label: string;
  value: string | number;
  sub?: string;
  tone?: 'aqua' | 'green' | 'amber' | 'ink';
  href?: string;
}) {
  const tones = {
    aqua: 'from-aqua-500 to-aqua-700',
    green: 'from-emerald-500 to-emerald-700',
    amber: 'from-amber-500 to-amber-600',
    ink: 'from-ink-700 to-ink-900',
  };

  const inner = (
    <div className={`overflow-hidden rounded-2xl bg-gradient-to-br ${tones[tone]} p-4 text-white shadow-card`}>
      <p className="text-[12px] font-medium uppercase tracking-wide text-white/75">{label}</p>
      <p className="mt-1 text-[26px] font-bold tabular leading-none">{value}</p>
      {sub && <p className="mt-1.5 text-[12px] text-white/70">{sub}</p>}
    </div>
  );

  return href ? <Link href={href}>{inner}</Link> : inner;
}

export default function AdminDashboard() {
  const { lang, t } = useI18n();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recent, setRecent] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setError(null);
    adminApi
      .stats()
      .then((r) => {
        setStats(r.stats);
        setRecent(r.recentOrders);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : t.error));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload]);

  if (error) {
    return <ErrorState title={t.error} text={error} retryLabel={t.retry} onRetry={() => setReload((r) => r + 1)} />;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-[22px] font-bold text-ink-950">{t.adminDashboard}</h1>

      {/* ── Statistika ── */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {stats ? (
          <>
            <StatCard
              label={t.statOrders}
              value={stats.orders.total}
              sub={`${t.statToday}: ${stats.orders.today} · ${t.statWeek}: ${stats.orders.week}`}
              href="/admin/orders"
            />
            <StatCard
              label={t.statRevenue}
              value={money(stats.revenue)}
              sub={CURRENCY}
              tone="green"
            />
            <StatCard label={t.statProducts} value={stats.products} sub={`${stats.services} ${t.adminServices.toLowerCase()}`} href="/admin/products" tone="amber" />
            <StatCard label={t.statUsers} value={stats.users} href="/admin/users" tone="ink" />
          </>
        ) : (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[96px] rounded-2xl" />)
        )}
      </div>

      {/* ── Holatlar bo'yicha ── */}
      {stats && (
        <section>
          <SectionTitle>{t.orderStatus}</SectionTitle>
          <div className="scroll-x">
            {(Object.keys(stats.orders.byStatus) as (keyof typeof stats.orders.byStatus)[]).map((s) => (
              <Link
                key={s}
                href={`/admin/orders?status=${s}`}
                className="card flex min-w-[104px] flex-col items-start gap-0.5 px-3.5 py-3"
              >
                <StatusPill label={t.statuses[s] || s} className={STATUS_COLOR[s]} />
                <span className="mt-1 text-[22px] font-bold tabular text-ink-950">{stats.orders.byStatus[s]}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── So'nggi buyurtmalar ── */}
      <section>
        <SectionTitle
          action={
            <Link href="/admin/orders" className="text-[13px] font-semibold text-aqua-700">
              {t.seeAll} →
            </Link>
          }
        >
          {t.recentOrders}
        </SectionTitle>

        {recent.length === 0 && stats ? (
          <p className="card p-4 text-center text-[13.5px] text-ink-500">{t.noOrders}</p>
        ) : (
          <div className="space-y-2">
            {recent.map((o) => (
              <Link key={o.id} href={`/admin/orders?q=${o.orderNumber}`} className="card-interactive flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-bold tabular text-ink-950">#{o.orderNumber}</span>
                    <StatusPill label={t.statuses[o.status] || o.status} className={STATUS_COLOR[o.status]} />
                  </div>
                  <p className="mt-0.5 truncate text-[13px] text-ink-600">
                    {o.customer.name} · {o.customer.phone}
                  </p>
                  <p className="text-[11.5px] text-ink-400">{formatDateTime(o.createdAt, lang)}</p>
                </div>
                {o.totalPrice > 0 && (
                  <span className="shrink-0 text-[14px] font-bold tabular text-aqua-800">
                    {priceLabel(o.totalPrice, lang)}
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
