'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Input, Select, Switch } from '@/components/ui/Field';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/Feedback';
import { Badge, Thumb } from '@/components/ui/Misc';
import { BilingualField, TranslateAllButton } from '@/components/features/BilingualField';
import { ImageUploader } from '@/components/features/ImageUploader';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/components/ui/Toast';
import { useAppStore } from '@/store/appStore';
import { adminApi, ApiError } from '@/lib/api';
import { cn, imageUrl, money } from '@/lib/utils';
import type { Category, Localized, Product, Spec } from '@/lib/types';

const EMPTY_L: Localized = { uz: '', ru: '' };

const blank = (): Partial<Product> => ({
  title: { ...EMPTY_L },
  shortDescription: { ...EMPTY_L },
  description: { ...EMPTY_L },
  unit: { ...EMPTY_L },
  badge: { ...EMPTY_L },
  price: 0,
  oldPrice: 0,
  images: [],
  specs: [],
  inStock: true,
  isFeatured: false,
  isActive: true,
  sortOrder: 100,
  categoryId: null,
});

export default function AdminProductsPage() {
  const { t, L } = useI18n();
  const toast = useToast();
  const bumpContent = useAppStore((s) => s.bumpContent);

  const [items, setItems] = useState<Product[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [p, c] = await Promise.all([
        adminApi.list<Product>('products', query ? { q: query } : {}),
        adminApi.list<Category>('categories', { kind: 'product' }),
      ]);
      setItems(p.items);
      setCategories(c.items);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    const id = setTimeout(load, query ? 350 : 0);
    return () => clearTimeout(id);
  }, [load, query]);

  const categoryOptions = useMemo(
    () => [
      { value: '', label: t.noCategory },
      ...categories.map((c) => ({ value: String(c.id), label: `${c.icon} ${L(c.name)}` })),
    ],
    [categories, L, t.noCategory]
  );

  const setField = <K extends keyof Product>(key: K, value: Product[K]) =>
    setEditing((e) => (e ? { ...e, [key]: value } : e));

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
        oldPrice: Number(editing.oldPrice || 0),
        sortOrder: Number(editing.sortOrder ?? 100),
        categoryId: editing.categoryId ? Number(editing.categoryId) : null,
      };
      delete (payload as Record<string, unknown>).Category;
      delete (payload as Record<string, unknown>).category;

      if (editing.id) await adminApi.update<Product>('products', editing.id, payload);
      else await adminApi.create<Product>('products', payload);

      toast.success(t.saved);
      setEditing(null);
      bumpContent();
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? `${e.message}${e.issues?.length ? `: ${e.issues.map((i) => i.message).join(', ')}` : ''}` : t.error);
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    setSaving(true);
    try {
      await adminApi.remove('products', confirmDelete.id);
      setItems((prev) => (prev || []).filter((p) => p.id !== confirmDelete.id));
      setConfirmDelete(null);
      bumpContent();
      toast.success(t.saved);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t.error);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (p: Product) => {
    try {
      const r = await adminApi.update<Product>('products', p.id, { isActive: !p.isActive });
      setItems((prev) => (prev || []).map((x) => (x.id === p.id ? r.item : x)));
      bumpContent();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t.error);
    }
  };

  /* ── Texnik xususiyatlar ── */
  const specs: Spec[] = editing?.specs || [];
  const setSpec = (i: number, part: Partial<Spec>) =>
    setField('specs', specs.map((s, idx) => (idx === i ? { ...s, ...part } : s)) as Spec[]);
  const addSpec = () =>
    setField('specs', [...specs, { label: { ...EMPTY_L }, value: { ...EMPTY_L } }] as Spec[]);
  const removeSpec = (i: number) => setField('specs', specs.filter((_, idx) => idx !== i) as Spec[]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold text-ink-950">{t.adminProducts}</h1>
        <Button size="sm" onClick={() => setEditing(blank())}>
          + {t.newItem}
        </Button>
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t.searchPlaceholder}
        className="field"
        type="search"
      />

      {error ? (
        <ErrorState title={t.error} text={error} retryLabel={t.retry} onRetry={load} />
      ) : items === null ? (
        <ListSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon="💧"
          title={t.nothingFound}
          action={<Button onClick={() => setEditing(blank())}>+ {t.newItem}</Button>}
        />
      ) : (
        <div className="space-y-2">
          {items.map((p) => (
            <div key={p.id} className={cn('card flex items-center gap-3 p-3', !p.isActive && 'opacity-55')}>
              <Thumb src={imageUrl(p.images?.[0])} alt="" className="h-14 w-14 rounded-xl" />

              <button onClick={() => setEditing(p)} className="min-w-0 flex-1 text-left">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="line-clamp-2-custom text-[14px] font-semibold leading-snug text-ink-950">
                    {L(p.title)}
                  </span>
                  {p.isFeatured && <Badge tone="amber">★</Badge>}
                  {!p.inStock && <Badge tone="gray">{t.outOfStock}</Badge>}
                </div>
                <p className="mt-0.5 text-[13px] font-semibold tabular text-aqua-800">{money(p.price)}</p>
                <p className="text-[11.5px] text-ink-400">
                  #{p.id} · {p.slug} · {t.sortOrder}: {p.sortOrder}
                </p>
              </button>

              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <button
                  onClick={() => toggleActive(p)}
                  className={cn(
                    'rounded-md px-2 py-1 text-[11px] font-bold uppercase',
                    p.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-ink-200 text-ink-600'
                  )}
                >
                  {p.isActive ? t.active : t.inactive}
                </button>
                <button
                  onClick={() => setConfirmDelete(p)}
                  className="rounded-md px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                >
                  {t.delete}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ───────────── Tahrirlash oynasi ───────────── */}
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
            {/* Hammasini tarjima qilish */}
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

            <BilingualField
              label={t.titleField}
              required
              value={editing.title}
              onChange={(v) => setField('title', v)}
              maxLength={200}
            />

            <BilingualField
              label={t.shortDesc}
              value={editing.shortDescription}
              onChange={(v) => setField('shortDescription', v)}
              multiline
              rows={2}
              maxLength={300}
            />

            <BilingualField
              label={t.fullDesc}
              value={editing.description}
              onChange={(v) => setField('description', v)}
              multiline
              rows={6}
              maxLength={4000}
            />

            <ImageUploader
              label={t.images}
              images={editing.images || []}
              onChange={(urls) => setField('images', urls)}
              max={6}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label={t.price}
                type="number"
                inputMode="numeric"
                min={0}
                value={String(editing.price ?? 0)}
                onChange={(e) => setField('price', Number(e.target.value))}
                hint={money(editing.price || 0)}
              />
              <Input
                label={t.oldPrice}
                type="number"
                inputMode="numeric"
                min={0}
                value={String(editing.oldPrice ?? 0)}
                onChange={(e) => setField('oldPrice', Number(e.target.value))}
                hint={editing.oldPrice ? money(editing.oldPrice) : t.optional}
              />
            </div>

            <Select
              label={t.category}
              value={editing.categoryId ? String(editing.categoryId) : ''}
              onChange={(e) => setField('categoryId', e.target.value ? Number(e.target.value) : null)}
              options={categoryOptions}
            />

            <BilingualField
              label={t.unit}
              value={editing.unit}
              onChange={(v) => setField('unit', v)}
              maxLength={40}
              translateEnabled={false}
            />

            <BilingualField
              label={t.badge}
              value={editing.badge}
              onChange={(v) => setField('badge', v)}
              maxLength={40}
              translateEnabled={false}
            />

            {/* ── Texnik xususiyatlar ── */}
            <div className="rounded-xl border border-ink-200 bg-ink-50/50 p-3">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-[13px] font-semibold text-ink-800">{t.specsField}</p>
                <Button type="button" size="sm" variant="secondary" onClick={addSpec}>
                  + {t.addSpec}
                </Button>
              </div>

              <div className="space-y-2.5">
                {specs.map((sp, i) => (
                  <div key={i} className="rounded-lg border border-ink-200 bg-white p-2.5">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[11.5px] font-medium text-ink-400">#{i + 1}</span>
                      <button
                        type="button"
                        onClick={() => removeSpec(i)}
                        className="text-[11.5px] font-semibold text-red-600"
                      >
                        {t.delete}
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input
                        placeholder="🇺🇿 nomi"
                        value={sp.label?.uz || ''}
                        onChange={(e) => setSpec(i, { label: { ...(sp.label || EMPTY_L), uz: e.target.value } })}
                      />
                      <Input
                        placeholder="🇺🇿 qiymati"
                        value={sp.value?.uz || ''}
                        onChange={(e) => setSpec(i, { value: { ...(sp.value || EMPTY_L), uz: e.target.value } })}
                      />
                      <Input
                        placeholder="🇷🇺 название"
                        value={sp.label?.ru || ''}
                        onChange={(e) => setSpec(i, { label: { ...(sp.label || EMPTY_L), ru: e.target.value } })}
                      />
                      <Input
                        placeholder="🇷🇺 значение"
                        value={sp.value?.ru || ''}
                        onChange={(e) => setSpec(i, { value: { ...(sp.value || EMPTY_L), ru: e.target.value } })}
                      />
                    </div>
                  </div>
                ))}
                {specs.length === 0 && (
                  <p className="py-1 text-center text-[12.5px] text-ink-400">—</p>
                )}
              </div>
            </div>

            {/* ── Sozlamalar ── */}
            <div className="space-y-3 rounded-xl border border-ink-200 bg-ink-50/50 p-3.5">
              <Switch label={t.active} checked={Boolean(editing.isActive)} onChange={(v) => setField('isActive', v)} />
              <Switch
                label={t.featured}
                hint={t.featuredTitle}
                checked={Boolean(editing.isFeatured)}
                onChange={(v) => setField('isFeatured', v)}
              />
              <Switch label={t.inStock} checked={Boolean(editing.inStock)} onChange={(v) => setField('inStock', v)} />
              <Input
                label={t.sortOrder}
                type="number"
                inputMode="numeric"
                value={String(editing.sortOrder ?? 100)}
                onChange={(e) => setField('sortOrder', Number(e.target.value))}
                hint="Kichik raqam — yuqorida turadi"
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
