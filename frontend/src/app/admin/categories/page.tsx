'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Input, Select, Switch } from '@/components/ui/Field';
import { EmptyState, ErrorState, ListSkeleton } from '@/components/ui/Feedback';
import { BilingualField } from '@/components/features/BilingualField';
import { ImageUploader } from '@/components/features/ImageUploader';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/components/ui/Toast';
import { useAppStore } from '@/store/appStore';
import { adminApi, ApiError } from '@/lib/api';
import { cn, imageUrl } from '@/lib/utils';
import type { Category, Localized } from '@/lib/types';

const EMPTY_L: Localized = { uz: '', ru: '' };

const blank = (): Partial<Category> => ({
  name: { ...EMPTY_L },
  description: { ...EMPTY_L },
  kind: 'product',
  icon: '💧',
  image: '',
  isActive: true,
  sortOrder: 100,
});

export default function AdminCategoriesPage() {
  const { t, L } = useI18n();
  const toast = useToast();
  const bumpContent = useAppStore((s) => s.bumpContent);

  const [items, setItems] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Category | null>(null);
  const [deleteWithItems, setDeleteWithItems] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await adminApi.list<Category>('categories');
      setItems(r.items);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setField = <K extends keyof Category>(key: K, value: Category[K]) =>
    setEditing((e) => (e ? { ...e, [key]: value } : e));

  const save = async () => {
    if (!editing) return;
    if (!editing.name?.uz?.trim() && !editing.name?.ru?.trim()) {
      toast.error(t.required);
      return;
    }

    setSaving(true);
    try {
      const payload = { ...editing, sortOrder: Number(editing.sortOrder ?? 100) };
      if (editing.id) await adminApi.update<Category>('categories', editing.id, payload);
      else await adminApi.create<Category>('categories', payload);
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
      if (deleteWithItems) await adminApi.removeCategoryWithItems(confirmDelete.id);
      else await adminApi.remove('categories', confirmDelete.id);
      setItems((prev) => (prev || []).filter((c) => c.id !== confirmDelete.id));
      setConfirmDelete(null);
      setDeleteWithItems(false);
      bumpContent();
      toast.success(t.saved);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t.error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold text-ink-950">{t.adminCategories}</h1>
        <Button size="sm" onClick={() => setEditing(blank())}>
          + {t.newItem}
        </Button>
      </div>

      {error ? (
        <ErrorState title={t.error} text={error} retryLabel={t.retry} onRetry={load} />
      ) : items === null ? (
        <ListSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState icon="🗂" title={t.nothingFound} action={<Button onClick={() => setEditing(blank())}>+ {t.newItem}</Button>} />
      ) : (
        <div className="space-y-2">
          {items.map((c) => (
            <div key={c.id} className={cn('card flex items-center gap-3 p-3', !c.isActive && 'opacity-55')}>
              {c.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl(c.image)} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-aqua-50 text-xl">
                  {c.icon}
                </span>
              )}

              <button onClick={() => setEditing(c)} className="min-w-0 flex-1 text-left">
                <p className="text-[14px] font-semibold text-ink-950">{L(c.name)}</p>
                <p className="text-[11.5px] text-ink-400">
                  {c.slug} · {c.kind === 'service' ? t.adminServices : t.adminProducts} · {t.sortOrder}: {c.sortOrder}
                </p>
              </button>

              <button
                onClick={() => setConfirmDelete(c)}
                className="shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
              >
                {t.delete}
              </button>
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
            <BilingualField label={t.titleField} required value={editing.name} onChange={(v) => setField('name', v)} maxLength={120} />
            <BilingualField label={t.shortDesc} value={editing.description} onChange={(v) => setField('description', v)} multiline rows={3} maxLength={400} />

            <div className="grid grid-cols-2 gap-3">
              <Input label={t.icon} value={editing.icon || ''} onChange={(e) => setField('icon', e.target.value)} maxLength={4} hint="💧 🚿 🧂 🫗 🔁 🔧" />
              <Select
                label={t.category}
                value={editing.kind || 'product'}
                onChange={(e) => setField('kind', e.target.value as Category['kind'])}
                options={[
                  { value: 'product', label: t.adminProducts },
                  { value: 'service', label: t.adminServices },
                ]}
              />
            </div>

            <ImageUploader label={t.images} images={editing.image ? [editing.image] : []} onChange={(urls) => setField('image', urls[0] || '')} max={1} />

            <div className="space-y-3 rounded-xl border border-ink-200 bg-ink-50/50 p-3.5">
              <Switch label={t.active} checked={Boolean(editing.isActive)} onChange={(v) => setField('isActive', v)} />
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

      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => {
          setConfirmDelete(null);
          setDeleteWithItems(false);
        }}
        title={t.deleteConfirm}
        footer={
          <div className="flex gap-2">
            <Button
              variant="outline"
              fullWidth
              onClick={() => {
                setConfirmDelete(null);
                setDeleteWithItems(false);
              }}
              disabled={saving}
            >
              {t.cancel}
            </Button>
            <Button variant="danger" fullWidth onClick={doDelete} loading={saving}>
              {t.delete}
            </Button>
          </div>
        }
      >
        <p className="mb-3 text-[14.5px] font-medium text-ink-800">{confirmDelete ? L(confirmDelete.name) : ''}</p>
        <p className="mb-4 text-[13.5px] leading-relaxed text-ink-500">{t.deleteConfirmText}</p>
        <Switch
          label={`${t.delete}: ${t.adminProducts} + ${t.adminServices}`}
          hint={deleteWithItems ? '⚠️' : "Aks holda ular 'kategoriyasiz' bo'lib qoladi"}
          checked={deleteWithItems}
          onChange={setDeleteWithItems}
        />
      </Modal>
    </div>
  );
}
