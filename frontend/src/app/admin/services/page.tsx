'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Input, Select, Switch } from '@/components/ui/Field';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Misc';
import { BilingualField, TranslateAllButton } from '@/components/features/BilingualField';
import { ImageUploader } from '@/components/features/ImageUploader';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/components/ui/Toast';
import { useAppStore } from '@/store/appStore';
import { adminApi, ApiError } from '@/lib/api';
import { cn, imageUrl, money } from '@/lib/utils';
import type { Category, Localized, Service } from '@/lib/types';

const EMPTY_L: Localized = { uz: '', ru: '' };

const blank = (): Partial<Service> => ({
  title: { ...EMPTY_L },
  shortDescription: { ...EMPTY_L },
  description: { ...EMPTY_L },
  priceNote: { ...EMPTY_L },
  duration: { ...EMPTY_L },
  includes: [],
  price: 0,
  icon: '🔧',
  image: '',
  isFree: false,
  isActive: true,
  sortOrder: 100,
  categoryId: null,
});

export default function AdminServicesPage() {
  const { t, L } = useI18n();
  const toast = useToast();
  const bumpContent = useAppStore((s) => s.bumpContent);

  const [items, setItems] = useState<Service[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Service | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [s, c] = await Promise.all([
        adminApi.list<Service>('services'),
        adminApi.list<Category>('categories'),
      ]);
      setItems(s.items);
      setCategories(c.items);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categoryOptions = useMemo(
    () => [
      { value: '', label: t.noCategory },
      ...categories.map((c) => ({ value: String(c.id), label: `${c.icon} ${L(c.name)}` })),
    ],
    [categories, L, t.noCategory]
  );

  const setField = <K extends keyof Service>(key: K, value: Service[K]) =>
    setEditing((e) => (e ? { ...e, [key]: value } : e));

  const includes: Localized[] = editing?.includes || [];
  const setInclude = (i: number, v: Localized) =>
    setField('includes', includes.map((x, idx) => (idx === i ? v : x)) as Localized[]);
  const addInclude = () => setField('includes', [...includes, { ...EMPTY_L }] as Localized[]);
  const removeInclude = (i: number) => setField('includes', includes.filter((_, idx) => idx !== i) as Localized[]);

  const save = async () => {
    if (!editing) return;
    if (!editing.title?.uz?.trim() && !editing.title?.ru?.trim()) {
      toast.error(t.required);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...editing,
        price: Number(editing.price || 0),
        sortOrder: Number(editing.sortOrder ?? 100),
        categoryId: editing.categoryId ? Number(editing.categoryId) : null,
      };
      delete (payload as Record<string, unknown>).Category;
      delete (payload as Record<string, unknown>).category;

      if (editing.id) await adminApi.update<Service>('services', editing.id, payload);
      else await adminApi.create<Service>('services', payload);

      toast.success(t.saved);
      setEditing(null);
      bumpContent();
      await load();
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
      await adminApi.remove('services', confirmDelete.id);
      setItems((prev) => (prev || []).filter((s) => s.id !== confirmDelete.id));
      setConfirmDelete(null);
      bumpContent();
      toast.success(t.saved);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t.error);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (s: Service) => {
    try {
      const r = await adminApi.update<Service>('services', s.id, { isActive: !s.isActive });
      setItems((prev) => (prev || []).map((x) => (x.id === s.id ? r.item : x)));
      bumpContent();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t.error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold text-ink-950">{t.adminServices}</h1>
        <Button size="sm" onClick={() => setEditing(blank())}>
          + {t.newItem}
        </Button>
      </div>

      {error ? (
        <ErrorState title={t.error} text={error} retryLabel={t.retry} onRetry={load} />
      ) : items === null ? (
        <ListSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState icon="🔧" title={t.nothingFound} action={<Button onClick={() => setEditing(blank())}>+ {t.newItem}</Button>} />
      ) : (
        <div className="space-y-2">
          {items.map((s) => (
            <div key={s.id} className={cn('card flex items-center gap-3 p-3', !s.isActive && 'opacity-55')}>
              {s.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl(s.image)} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-aqua-50 text-xl">
                  {s.icon || '🔧'}
                </span>
              )}

              <button onClick={() => setEditing(s)} className="min-w-0 flex-1 text-left">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[14px] font-semibold leading-snug text-ink-950">{L(s.title)}</span>
                  {(s.isFree || s.price <= 0) && <Badge tone="green">{t.free}</Badge>}
                </div>
                <p className="mt-0.5 text-[13px] font-semibold tabular text-aqua-800">
                  {s.price > 0 ? money(s.price) : L(s.priceNote) || t.free}
                </p>
                <p className="text-[11.5px] text-ink-400">
                  #{s.id} · {s.slug} · {t.sortOrder}: {s.sortOrder}
                </p>
              </button>

              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <button
                  onClick={() => toggleActive(s)}
                  className={cn(
                    'rounded-md px-2 py-1 text-[11px] font-bold uppercase',
                    s.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-ink-200 text-ink-600'
                  )}
                >
                  {s.isActive ? t.active : t.inactive}
                </button>
                <button
                  onClick={() => setConfirmDelete(s)}
                  className="rounded-md px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                >
                  {t.delete}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => !saving && setEditing(null)}
        title={editing?.id ? t.edit : t.newItem}
        size="lg"
        footer={
          <div className="flex gap-2">
            <Button variant="outline" fullWidth onClick={() => setEditing(null)} disabled={saving}>
              {t.cancel}
            </Button>
            <Button fullWidth onClick={save} loading={saving}>
              {t.save}
            </Button>
          </div>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="rounded-xl bg-aqua-50 p-3">
              <p className="mb-2 text-[12px] font-semibold text-aqua-900">✨ {t.translate}</p>
              <div className="flex flex-wrap gap-2">
                <TranslateAllButton
                  from="uz"
                  fields={{
                    title: editing.title || EMPTY_L,
                    shortDescription: editing.shortDescription || EMPTY_L,
                    description: editing.description || EMPTY_L,
                  }}
                  onApply={(tr) =>
                    setEditing((e) =>
                      e
                        ? {
                            ...e,
                            title: { ...(e.title || EMPTY_L), ru: tr.title ?? e.title?.ru ?? '' },
                            shortDescription: {
                              ...(e.shortDescription || EMPTY_L),
                              ru: tr.shortDescription ?? e.shortDescription?.ru ?? '',
                            },
                            description: {
                              ...(e.description || EMPTY_L),
                              ru: tr.description ?? e.description?.ru ?? '',
                            },
                          }
                        : e
                    )
                  }
                />
                <TranslateAllButton
                  from="ru"
                  fields={{
                    title: editing.title || EMPTY_L,
                    shortDescription: editing.shortDescription || EMPTY_L,
                    description: editing.description || EMPTY_L,
                  }}
                  onApply={(tr) =>
                    setEditing((e) =>
                      e
                        ? {
                            ...e,
                            title: { ...(e.title || EMPTY_L), uz: tr.title ?? e.title?.uz ?? '' },
                            shortDescription: {
                              ...(e.shortDescription || EMPTY_L),
                              uz: tr.shortDescription ?? e.shortDescription?.uz ?? '',
                            },
                            description: {
                              ...(e.description || EMPTY_L),
                              uz: tr.description ?? e.description?.uz ?? '',
                            },
                          }
                        : e
                    )
                  }
                />
              </div>
            </div>

            <BilingualField label={t.titleField} required value={editing.title} onChange={(v) => setField('title', v)} maxLength={200} />
            <BilingualField label={t.shortDesc} value={editing.shortDescription} onChange={(v) => setField('shortDescription', v)} multiline rows={2} maxLength={300} />
            <BilingualField label={t.fullDesc} value={editing.description} onChange={(v) => setField('description', v)} multiline rows={6} maxLength={4000} />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label={t.icon}
                value={editing.icon || ''}
                onChange={(e) => setField('icon', e.target.value)}
                maxLength={4}
                hint="🔧 🛠 🔁 💬 🔬"
              />
              <Input
                label={t.price}
                type="number"
                inputMode="numeric"
                min={0}
                value={String(editing.price ?? 0)}
                onChange={(e) => setField('price', Number(e.target.value))}
                hint={money(editing.price || 0)}
              />
            </div>

            <BilingualField label={`${t.price} — ${t.badge}`} value={editing.priceNote} onChange={(v) => setField('priceNote', v)} maxLength={60} translateEnabled={false} hint="«dan boshlab» / «от»" />
            <BilingualField label={t.duration} value={editing.duration} onChange={(v) => setField('duration', v)} maxLength={60} translateEnabled={false} />

            <ImageUploader
              label={t.images}
              images={editing.image ? [editing.image] : []}
              onChange={(urls) => setField('image', urls[0] || '')}
              max={1}
            />

            <Select
              label={t.category}
              value={editing.categoryId ? String(editing.categoryId) : ''}
              onChange={(e) => setField('categoryId', e.target.value ? Number(e.target.value) : null)}
              options={categoryOptions}
            />

            {/* ── Xizmat tarkibi ── */}
            <div className="rounded-xl border border-ink-200 bg-ink-50/50 p-3">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-[13px] font-semibold text-ink-800">{t.includes}</p>
                <Button type="button" size="sm" variant="secondary" onClick={addInclude}>
                  + {t.add}
                </Button>
              </div>
              <div className="space-y-2.5">
                {includes.map((item, i) => (
                  <div key={i} className="rounded-lg border border-ink-200 bg-white p-2.5">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[11.5px] font-medium text-ink-400">#{i + 1}</span>
                      <button type="button" onClick={() => removeInclude(i)} className="text-[11.5px] font-semibold text-red-600">
                        {t.delete}
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input placeholder="🇺🇿" value={item.uz || ''} onChange={(e) => setInclude(i, { ...item, uz: e.target.value })} />
                      <Input placeholder="🇷🇺" value={item.ru || ''} onChange={(e) => setInclude(i, { ...item, ru: e.target.value })} />
                    </div>
                  </div>
                ))}
                {includes.length === 0 && <p className="py-1 text-center text-[12.5px] text-ink-400">—</p>}
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-ink-200 bg-ink-50/50 p-3.5">
              <Switch label={t.active} checked={Boolean(editing.isActive)} onChange={(v) => setField('isActive', v)} />
              <Switch label={t.free} checked={Boolean(editing.isFree)} onChange={(v) => setField('isFree', v)} />
              <Input
                label={t.sortOrder}
                type="number"
                inputMode="numeric"
                value={String(editing.sortOrder ?? 100)}
                onChange={(e) => setField('sortOrder', Number(e.target.value))}
              />
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={t.deleteConfirm}
        text={confirmDelete ? L(confirmDelete.title) : ''}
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
