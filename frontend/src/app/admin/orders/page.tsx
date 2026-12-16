'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Field';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/Feedback';
import { InfoRow, StatusPill } from '@/components/ui/Misc';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/components/ui/Toast';
import { useTelegram } from '@/hooks/useTelegram';
import { adminApi, ApiError } from '@/lib/api';
import { cn, formatDateTime, priceLabel, STATUS_COLOR } from '@/lib/utils';
import type { Order, OrderStatus } from '@/lib/types';

const STATUSES: OrderStatus[] = ['new', 'confirmed', 'in_progress', 'done', 'cancelled'];

function OrdersContent() {
  const params = useSearchParams();
  const { lang, t, L } = useI18n();
  const toast = useToast();
  const { openLink } = useTelegram();

  const [status, setStatus] = useState<string>(params.get('status') || '');
  const [query, setQuery] = useState(params.get('q') || '');
  const [debounced, setDebounced] = useState(query);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<Order | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Order | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query.trim()), 350);
    return () => clearTimeout(id);
  }, [query]);

  const load = useCallback(
    async (p = 1) => {
      setError(null);
      if (p === 1) setOrders(null);
      try {
        const r = await adminApi.orders({ status: status || undefined, q: debounced || undefined, page: p });
        setOrders((prev) => (p === 1 ? r.orders : [...(prev || []), ...r.orders]));
        setTotal(r.total);
        setPages(r.pages);
        setPage(p);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : t.error);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [status, debounced]
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const openOrder = (o: Order) => {
    setSelected(o);
    setNote(o.adminNote || '');
  };

  const changeStatus = async (next: OrderStatus) => {
    if (!selected) return;
    setSaving(true);
    try {
      const r = await adminApi.updateOrder(selected.id, { status: next, adminNote: note });
      setSelected(r.order);
      setOrders((prev) => (prev || []).map((o) => (o.id === r.order.id ? r.order : o)));
      toast.success(`${t.saved} — ${t.statuses[next]}`);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t.error);
    } finally {
      setSaving(false);
    }
  };

  const saveNote = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const r = await adminApi.updateOrder(selected.id, { adminNote: note });
      setSelected(r.order);
      setOrders((prev) => (prev || []).map((o) => (o.id === r.order.id ? r.order : o)));
      toast.success(t.saved);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t.error);
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    setSaving(true);
    try {
      await adminApi.deleteOrder(confirmDelete.id);
      setOrders((prev) => (prev || []).filter((o) => o.id !== confirmDelete.id));
      setTotal((n) => Math.max(0, n - 1));
      setConfirmDelete(null);
      setSelected(null);
      toast.success(t.saved);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t.error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-[22px] font-bold text-ink-950">{t.adminOrders}</h1>
        <span className="text-[13px] text-ink-500">{total}</span>
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={`${t.search}: #1001, ${t.name.toLowerCase()}, ${t.phone.toLowerCase()}`}
        className="field"
        type="search"
      />

      <div className="scroll-x">
        <button onClick={() => setStatus('')} className={cn('chip', !status && 'chip-active')}>
          {t.all}
        </button>
        {STATUSES.map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={cn('chip', status === s && 'chip-active')}>
            {t.statuses[s]}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorState title={t.error} text={error} retryLabel={t.retry} onRetry={() => load(1)} />
      ) : orders === null ? (
        <ListSkeleton rows={4} />
      ) : orders.length === 0 ? (
        <EmptyState icon="📋" title={t.noOrders} />
      ) : (
        <>
          <div className="space-y-2">
            {orders.map((o) => (
              <button
                key={o.id}
                onClick={() => openOrder(o)}
                className="card-interactive flex w-full items-start gap-3 p-3 text-left"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14.5px] font-bold tabular text-ink-950">#{o.orderNumber}</span>
                    <StatusPill label={t.statuses[o.status] || o.status} className={STATUS_COLOR[o.status]} />
                    <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[11px] font-medium text-ink-600">
                      {t.types[o.type]}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[13.5px] font-medium text-ink-800">{o.customer.name}</p>
                  <p className="truncate text-[13px] tabular text-ink-500">{o.customer.phone}</p>
                  {o.customer.address && (
                    <p className="mt-0.5 truncate text-[12px] text-ink-400">
                      📍 {[o.customer.region, o.customer.district, o.customer.address].filter(Boolean).join(', ')}
                    </p>
                  )}
                  <p className="mt-0.5 text-[11.5px] text-ink-400">{formatDateTime(o.createdAt, lang)}</p>
                </div>
                {o.totalPrice > 0 && (
                  <span className="shrink-0 text-[14px] font-bold tabular text-aqua-800">
                    {priceLabel(o.totalPrice, lang)}
                  </span>
                )}
              </button>
            ))}
          </div>

          {page < pages && (
            <div className="flex justify-center pt-2">
              <Button variant="outline" onClick={() => load(page + 1)}>
                {t.more}
              </Button>
            </div>
          )}
        </>
      )}

      {/* ── Buyurtma tafsiloti ── */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${t.orderNo} #${selected.orderNumber}` : ''}
        size="lg"
        footer={
          selected && (
            <div className="flex gap-2">
              <Button variant="outline" fullWidth onClick={() => setSelected(null)}>
                {t.close}
              </Button>
              <Button variant="danger" onClick={() => setConfirmDelete(selected)}>
                {t.delete}
              </Button>
            </div>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            {/* Holat tugmalari */}
            <div>
              <p className="mb-2 text-[13px] font-semibold text-ink-800">{t.changeStatus}</p>
              <div className="flex flex-wrap gap-1.5">
                {STATUSES.map((s) => (
                  <button
                    key={s}
                    disabled={saving}
                    onClick={() => changeStatus(s)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold transition-all active:scale-95 disabled:opacity-50',
                      selected.status === s ? STATUS_COLOR[s] : 'border-ink-200 bg-white text-ink-600 hover:border-aqua-300'
                    )}
                  >
                    {t.statuses[s]}
                  </button>
                ))}
              </div>
            </div>

            {/* Mijoz */}
            <div className="rounded-xl border border-ink-200 bg-ink-50/50 px-3.5 py-1 divide-y divide-ink-200/60">
              <InfoRow label={t.name} value={selected.customer.name} />
              <InfoRow
                label={t.phone}
                value={
                  <a
                    href={`tel:${selected.customer.phone.replace(/\s/g, '')}`}
                    className="font-semibold text-aqua-700 underline-offset-2 hover:underline"
                  >
                    {selected.customer.phone}
                  </a>
                }
              />
              {selected.customer.region && <InfoRow label={t.region} value={selected.customer.region} />}
              {selected.customer.district && <InfoRow label={t.district} value={selected.customer.district} />}
              {selected.customer.address && <InfoRow label={t.address} value={selected.customer.address} />}
              {selected.customer.preferredDate && (
                <InfoRow
                  label={t.preferredDate}
                  value={`${selected.customer.preferredDate} ${selected.customer.preferredTime}`}
                />
              )}
              {selected.customer.comment && <InfoRow label={t.comment} value={selected.customer.comment} />}
              <InfoRow label={t.orderDate} value={formatDateTime(selected.createdAt, lang)} />
              {selected.telegramId && (
                <InfoRow
                  label="Telegram"
                  value={
                    <button
                      onClick={() => openLink(`tg://user?id=${selected.telegramId}`)}
                      className="font-semibold text-aqua-700"
                    >
                      {selected.telegramId}
                    </button>
                  }
                />
              )}
            </div>

            {/* Tarkibi */}
            {selected.items.length > 0 && (
              <div>
                <p className="mb-2 text-[13px] font-semibold text-ink-800">{t.yourOrder}</p>
                <div className="divide-y divide-ink-200/60 rounded-xl border border-ink-200">
                  {selected.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                      <span className="min-w-0 flex-1 text-[13.5px] text-ink-800">
                        {L(item.title)}
                        {item.quantity > 1 && <span className="text-ink-500"> × {item.quantity}</span>}
                      </span>
                      <span className="shrink-0 text-[13px] font-semibold tabular text-ink-900">
                        {priceLabel(item.price * item.quantity, lang)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between bg-aqua-50 px-3.5 py-2.5">
                    <span className="text-[13.5px] font-semibold text-aqua-900">{t.total}</span>
                    <span className="text-[15px] font-bold tabular text-aqua-900">
                      {priceLabel(selected.totalPrice, lang)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Admin izohi */}
            <div>
              <Textarea
                label={t.adminNote}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                maxLength={2000}
              />
              <Button size="sm" variant="secondary" className="mt-2" onClick={saveNote} loading={saving}>
                {t.save}
              </Button>
            </div>

            {/* Holat tarixi */}
            {selected.statusHistory?.length > 0 && (
              <div>
                <p className="mb-1.5 text-[13px] font-semibold text-ink-800">{t.orderStatus}</p>
                <ul className="space-y-1">
                  {selected.statusHistory.map((h, i) => (
                    <li key={i} className="flex items-center gap-2 text-[12px] text-ink-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-aqua-400" />
                      {t.statuses[h.status] || h.status} · {formatDateTime(h.at, lang)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={t.deleteConfirm}
        text={t.deleteConfirmText}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        danger
        loading={saving}
        onConfirm={doDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={4} />}>
      <OrdersContent />
    </Suspense>
  );
}
