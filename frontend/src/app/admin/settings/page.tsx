'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, StickyActionBar } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { ErrorState, SectionTitle, Skeleton } from '@/components/ui/Feedback';
import { BilingualField } from '@/components/features/BilingualField';
import { ImageUploader } from '@/components/features/ImageUploader';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/components/ui/Toast';
import { useAppStore } from '@/store/appStore';
import { adminApi, ApiError } from '@/lib/api';
import type { Advantage, HomeTile, Localized, Settings } from '@/lib/types';

const EMPTY_L: Localized = { uz: '', ru: '' };

export default function AdminSettingsPage() {
  const { t } = useI18n();
  const toast = useToast();
  const bumpContent = useAppStore((s) => s.bumpContent);

  const [map, setMap] = useState<Settings | null>(null);
  const [dirty, setDirty] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await adminApi.settings();
      setMap(r.map);
      setDirty({});
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const val = <T,>(key: string, fallback: T): T => {
    if (key in dirty) return dirty[key] as T;
    return (map?.[key] as T) ?? fallback;
  };

  const set = (key: string, value: unknown) => setDirty((d) => ({ ...d, [key]: value }));

  const save = async () => {
    if (!Object.keys(dirty).length) {
      toast.show(t.saved);
      return;
    }
    setSaving(true);
    try {
      const r = await adminApi.saveSettings(dirty);
      setMap(r.map);
      setDirty({});
      bumpContent();
      toast.success(t.saved);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t.error);
    } finally {
      setSaving(false);
    }
  };

  /* ── Afzalliklar ── */
  const advantages = val<Advantage[]>('home.advantages', []);
  const setAdvantage = (i: number, part: Partial<Advantage>) =>
    set('home.advantages', advantages.map((a, idx) => (idx === i ? { ...a, ...part } : a)));
  const addAdvantage = () =>
    set('home.advantages', [...advantages, { icon: '✨', title: { ...EMPTY_L }, text: { ...EMPTY_L } }]);
  const removeAdvantage = (i: number) => set('home.advantages', advantages.filter((_, idx) => idx !== i));

  /* ── Bosh sahifa qatorlari (ilovadagi eng ko'rinadigan matnlar) ── */
  const tiles = val<HomeTile[]>('home.tiles', []);
  const setTile = (i: number, part: Partial<HomeTile>) =>
    set('home.tiles', tiles.map((x, idx) => (idx === i ? { ...x, ...part } : x)));
  const addTile = () =>
    set('home.tiles', [
      ...tiles,
      { art: 'purifier', icon: 'drop', image: '', href: '/catalog', title: { ...EMPTY_L }, subtitle: { ...EMPTY_L } },
    ]);
  const removeTile = (i: number) => set('home.tiles', tiles.filter((_, idx) => idx !== i));
  const moveTile = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= tiles.length) return;
    const next = [...tiles];
    [next[i], next[j]] = [next[j], next[i]];
    set('home.tiles', next);
  };

  /* ── Hududlar ── */
  const regions = val<Localized[]>('order.regions', []);
  const setRegion = (i: number, v: Localized) => set('order.regions', regions.map((r, idx) => (idx === i ? v : r)));
  const addRegion = () => set('order.regions', [...regions, { ...EMPTY_L }]);
  const removeRegion = (i: number) => set('order.regions', regions.filter((_, idx) => idx !== i));

  if (error) return <ErrorState title={t.error} text={error} retryLabel={t.retry} onRetry={load} />;

  if (!map) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }

  const hasChanges = Object.keys(dirty).length > 0;

  return (
    <div className="space-y-6 pb-24">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold text-ink-950">{t.adminSettings}</h1>
        {hasChanges && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11.5px] font-bold text-amber-800">
            {Object.keys(dirty).length}
          </span>
        )}
      </div>

      {/* ───── Brend ───── */}
      <section className="space-y-3">
        <SectionTitle>🏷 Brend</SectionTitle>
        <Input label="Nomi" value={val('brand.name', '')} onChange={(e) => set('brand.name', e.target.value)} maxLength={60} />
        <BilingualField label="Shior (tagline)" value={val('brand.tagline', EMPTY_L)} onChange={(v) => set('brand.tagline', v)} maxLength={80} />
        <ImageUploader label="Logo" images={val('brand.logo', '') ? [val('brand.logo', '')] : []} onChange={(u) => set('brand.logo', u[0] || '')} max={1} />
      </section>

      {/* ───── Bosh sahifa ───── */}
      <section className="space-y-3">
        <SectionTitle>🏠 {t.navHome}</SectionTitle>
        <BilingualField label="Sarlavha" value={val('home.heroTitle', EMPTY_L)} onChange={(v) => set('home.heroTitle', v)} maxLength={120} />
        <BilingualField label="Tavsif" value={val('home.heroSubtitle', EMPTY_L)} onChange={(v) => set('home.heroSubtitle', v)} multiline rows={2} maxLength={300} />
        <BilingualField label="Tugma matni" value={val('home.heroCta', EMPTY_L)} onChange={(v) => set('home.heroCta', v)} maxLength={40} translateEnabled={false} />

        <div className="rounded-xl border border-ink-200 bg-ink-50/50 p-3">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-[13px] font-semibold text-ink-800">{t.whyUs}</p>
            <Button type="button" size="sm" variant="secondary" onClick={addAdvantage}>
              + {t.add}
            </Button>
          </div>
          <div className="space-y-3">
            {advantages.map((a, i) => (
              <div key={i} className="rounded-lg border border-ink-200 bg-white p-2.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11.5px] font-medium text-ink-400">#{i + 1}</span>
                  <button type="button" onClick={() => removeAdvantage(i)} className="text-[11.5px] font-semibold text-red-600">
                    {t.delete}
                  </button>
                </div>
                <Input label={t.icon} value={a.icon || ''} onChange={(e) => setAdvantage(i, { icon: e.target.value })} maxLength={4} wrapClassName="mb-2" />
                <BilingualField label={t.titleField} value={a.title} onChange={(v) => setAdvantage(i, { title: v })} maxLength={60} />
                <div className="h-2" />
                <BilingualField label={t.shortDesc} value={a.text} onChange={(v) => setAdvantage(i, { text: v })} multiline rows={2} maxLength={160} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───── Bosh sahifadagi qatorlar ───── */}
      <section className="space-y-3">
        <SectionTitle>📑 Bosh sahifadagi qatorlar</SectionTitle>
        <p className="-mt-1 text-[12.5px] leading-relaxed text-ink-500">
          Mijoz ilovani ochganda ko'radigan asosiy tugmalar. Matnni, rasmni va qaysi
          sahifaga olib borishini shu yerdan o'zgartirasiz.
        </p>

        <div className="rounded-xl border border-ink-200 bg-ink-50/50 p-3">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-[13px] font-semibold text-ink-800">{tiles.length} ta qator</p>
            <Button type="button" size="sm" variant="secondary" onClick={addTile}>
              + {t.add}
            </Button>
          </div>

          <div className="space-y-3">
            {tiles.map((tile, i) => (
              <div key={i} className="rounded-lg border border-ink-200 bg-white p-2.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11.5px] font-medium text-ink-400">#{i + 1}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => moveTile(i, -1)}
                      disabled={i === 0}
                      className="text-[13px] font-semibold text-ink-500 disabled:opacity-30"
                      aria-label="Yuqoriga"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveTile(i, 1)}
                      disabled={i === tiles.length - 1}
                      className="text-[13px] font-semibold text-ink-500 disabled:opacity-30"
                      aria-label="Pastga"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTile(i)}
                      className="text-[11.5px] font-semibold text-red-600"
                    >
                      {t.delete}
                    </button>
                  </div>
                </div>

                <BilingualField
                  label={t.titleField}
                  value={tile.title}
                  onChange={(v) => setTile(i, { title: v })}
                  maxLength={80}
                />
                <div className="h-2" />
                <BilingualField
                  label={t.shortDesc}
                  value={tile.subtitle}
                  onChange={(v) => setTile(i, { subtitle: v })}
                  multiline
                  rows={2}
                  maxLength={160}
                />
                <div className="h-2" />
                <Input
                  label="Havola"
                  value={tile.href}
                  onChange={(e) => setTile(i, { href: e.target.value })}
                  maxLength={120}
                  hint="/catalog, /service/filtr-almashtirish, /consultation"
                  wrapClassName="mb-2"
                />
                <ImageUploader
                  label={t.images}
                  images={tile.image ? [tile.image] : []}
                  onChange={(urls) => setTile(i, { image: urls[0] || '' })}
                  max={1}
                />
                <p className="mt-1 text-[11.5px] text-ink-400">
                  Rasm qo'yilmasa, tayyor chizma ishlatiladi.
                </p>
              </div>
            ))}
          </div>
        </div>

        <BilingualField
          label="Konsultatsiya bloki — sarlavha"
          value={val('home.consultTitle', EMPTY_L)}
          onChange={(v) => set('home.consultTitle', v)}
          maxLength={80}
        />
        <BilingualField
          label="Konsultatsiya bloki — matn"
          value={val('home.consultText', EMPTY_L)}
          onChange={(v) => set('home.consultText', v)}
          multiline
          rows={2}
          maxLength={300}
        />
      </section>

      {/* ───── Xizmatlar sahifasi ───── */}
      <section className="space-y-3">
        <SectionTitle>🔧 Xizmatlar sahifasi</SectionTitle>
        <BilingualField label="Sarlavha" value={val('services.heroTitle', EMPTY_L)} onChange={(v) => set('services.heroTitle', v)} maxLength={120} />
        <BilingualField label="Tavsif" value={val('services.heroSubtitle', EMPTY_L)} onChange={(v) => set('services.heroSubtitle', v)} multiline rows={2} maxLength={300} />
        <BilingualField label="Pastki blok — sarlavha" value={val('services.footerTitle', EMPTY_L)} onChange={(v) => set('services.footerTitle', v)} maxLength={120} />
        <BilingualField label="Pastki blok — matn" value={val('services.footerText', EMPTY_L)} onChange={(v) => set('services.footerText', v)} multiline rows={2} maxLength={300} />
      </section>

      {/* ───── Aloqa ───── */}
      <section className="space-y-3">
        <SectionTitle>📞 {t.contactUs}</SectionTitle>
        <Input label="Telegram" value={val('contacts.telegram', '')} onChange={(e) => set('contacts.telegram', e.target.value)} maxLength={64} hint="@username" />
        <Input label="Instagram" value={val('contacts.instagram', '')} onChange={(e) => set('contacts.instagram', e.target.value)} maxLength={120} hint={t.optional} />
        <BilingualField label={t.address} value={val('contacts.address', EMPTY_L)} onChange={(v) => set('contacts.address', v)} maxLength={200} />
        <BilingualField label="Ish vaqti" value={val('contacts.workHours', EMPTY_L)} onChange={(v) => set('contacts.workHours', v)} maxLength={120} />
      </section>

      {/* ───── Biz haqimizda ───── */}
      <section className="space-y-3">
        <SectionTitle>ℹ️ Biz haqimizda</SectionTitle>
        <BilingualField label="Matn" value={val('about.text', EMPTY_L)} onChange={(v) => set('about.text', v)} multiline rows={6} maxLength={2000} />
      </section>

      {/* ───── Buyurtma formasi ───── */}
      <section className="space-y-3">
        <SectionTitle>📋 {t.checkoutTitle}</SectionTitle>

        <div className="rounded-xl border border-ink-200 bg-ink-50/50 p-3">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-[13px] font-semibold text-ink-800">{t.region}</p>
            <Button type="button" size="sm" variant="secondary" onClick={addRegion}>
              + {t.add}
            </Button>
          </div>
          <div className="space-y-2">
            {regions.map((r, i) => (
              <div key={i} className="flex items-end gap-2">
                <Input placeholder="🇺🇿" value={r.uz || ''} onChange={(e) => setRegion(i, { ...r, uz: e.target.value })} wrapClassName="flex-1" />
                <Input placeholder="🇷🇺" value={r.ru || ''} onChange={(e) => setRegion(i, { ...r, ru: e.target.value })} wrapClassName="flex-1" />
                <button
                  type="button"
                  onClick={() => removeRegion(i)}
                  aria-label={t.delete}
                  className="mb-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Vaqt oraliqlari olib tashlandi: mijoz o'zi xohlagan vaqtini yozadi */}
      </section>

      <StickyActionBar>
        <div className="flex gap-2 pb-1">
          <Button variant="outline" onClick={load} disabled={saving || !hasChanges}>
            {t.cancel}
          </Button>
          <Button fullWidth size="lg" onClick={save} loading={saving} disabled={!hasChanges}>
            {t.save}
            {hasChanges ? ` (${Object.keys(dirty).length})` : ''}
          </Button>
        </div>
      </StickyActionBar>
    </div>
  );
}
