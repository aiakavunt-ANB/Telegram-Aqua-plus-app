'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/Feedback';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/components/ui/Toast';
import { adminApi, ApiError } from '@/lib/api';
import { cn, formatDate, initials } from '@/lib/utils';
import type { AppUser } from '@/lib/types';

type Row = AppUser & { isBlocked: boolean; ordersCount: number; createdAt: string };

export default function AdminUsersPage() {
  const { lang, t } = useI18n();
  const toast = useToast();

  const [users, setUsers] = useState<Row[] | null>(null);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await adminApi.users(query ? { q: query } : {});
      setUsers(r.users as Row[]);
      setTotal(r.total);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    const id = setTimeout(load, query ? 350 : 0);
    return () => clearTimeout(id);
  }, [load, query]);

  const toggleBlock = async (u: Row) => {
    setBusyId(u.id);
    try {
      await adminApi.setUserBlocked(u.id, !u.isBlocked);
      setUsers((prev) => (prev || []).map((x) => (x.id === u.id ? { ...x, isBlocked: !x.isBlocked } : x)));
      toast.success(t.saved);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t.error);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-[22px] font-bold text-ink-950">{t.adminUsers}</h1>
        <span className="text-[13px] text-ink-500">{total}</span>
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={`${t.search}: ${t.name.toLowerCase()}, @username, ${t.phone.toLowerCase()}`}
        className="field"
        type="search"
      />

      {error ? (
        <ErrorState title={t.error} text={error} retryLabel={t.retry} onRetry={load} />
      ) : users === null ? (
        <ListSkeleton rows={5} />
      ) : users.length === 0 ? (
        <EmptyState icon="👥" title={t.nothingFound} />
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u.id} className={cn('card flex items-center gap-3 p-3', u.isBlocked && 'opacity-60')}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-aqua-400 to-aqua-700 text-[13px] font-bold text-white">
                {initials([u.firstName, u.lastName].filter(Boolean).join(' ') || 'U')}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-ink-950">
                  {[u.firstName, u.lastName].filter(Boolean).join(' ') || `#${u.telegramId}`}
                  {u.isBlocked && <span className="ml-1.5 text-[11px] font-bold text-red-600">· {t.blocked}</span>}
                </p>
                <p className="truncate text-[12.5px] text-ink-500">
                  {u.username ? `@${u.username}` : u.telegramId}
                  {u.phone ? ` · ${u.phone}` : ''}
                </p>
                <p className="text-[11.5px] text-ink-400">
                  {u.language?.toUpperCase() || '—'} · {u.ordersCount} {t.navOrders.toLowerCase()} ·{' '}
                  {formatDate(u.createdAt, lang)}
                </p>
              </div>

              <Button
                size="sm"
                variant={u.isBlocked ? 'outline' : 'ghost'}
                onClick={() => toggleBlock(u)}
                loading={busyId === u.id}
                className={cn(!u.isBlocked && '!text-red-600 hover:!bg-red-50')}
              >
                {u.isBlocked ? t.unblock : t.block}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
