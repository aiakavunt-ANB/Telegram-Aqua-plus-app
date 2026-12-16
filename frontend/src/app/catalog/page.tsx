'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { ProductCard } from '@/components/features/ProductCard';
import { EmptyState, ErrorState, ProductCardSkeleton } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/store/appStore';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { Category, Product } from '@/lib/types';

function CatalogContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { t, L } = useI18n();
  const contentVersion = useAppStore((s) => s.contentVersion);
  const cachedCategories = useAppStore((s) => s.bootstrap?.categories);

  const activeCategory = params.get('category') || '';
  const [query, setQuery] = useState(params.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  const [categories, setCategories] = useState<Category[] | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  // Qidiruvni kechiktirish
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query.trim()), 350);
    return () => clearTimeout(id);
  }, [query]);

  // Kategoriyalar — provider yuklagan nusxadan olinadi, so'rov yubormaymiz
  useEffect(() => {
    if (cachedCategories) {
      setCategories(cachedCategories.filter((c) => c.kind === 'product'));
      return;
    }
    api
      .categories('product')
      .then((r) => setCategories(r.categories))
      .catch(() => setCategories([]));
  }, [contentVersion, cachedCategories]);

  // Mahsulotlar
  useEffect(() => {
    const ac = new AbortController();
    setProducts(null);
    setError(null);
    setPage(1);

    api
      .products({ category: activeCategory || undefined, q: debouncedQuery || undefined, limit: 24 })
      .then((r) => {
        setProducts(r.products);
        setPages(r.pages);
        setTotal(r.total);
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message || t.error);
      });

    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory, debouncedQuery, reload, contentVersion]);

  const loadMore = useCallback(async () => {
    if (loadingMore || page >= pages) return;
    setLoadingMore(true);
    try {
      const next = page + 1;
      const r = await api.products({
        category: activeCategory || undefined,
        q: debouncedQuery || undefined,
        page: next,
        limit: 24,
      });
      setProducts((prev) => [...(prev || []), ...r.products]);
      setPage(next);
    } catch {
      /* jim o'tkazamiz */
    } finally {
      setLoadingMore(false);
    }
  }, [activeCategory, debouncedQuery, loadingMore, page, pages]);

  const setCategory = (slug: string) => {
    const qs = new URLSearchParams();
    if (slug) qs.set('category', slug);
    if (query.trim()) qs.set('q', query.trim());
    router.replace(`/catalog${qs.toString() ? `?${qs}` : ''}`, { scroll: false });
  };

  const activeName = useMemo(
    () => categories?.find((c) => c.slug === activeCategory),
    [categories, activeCategory]
  );

  return (
    <div className="container-app py-4">
      {/* ── Qidiruv ── */}
      <div className="relative mb-3">
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-400">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-[18px] w-[18px]">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.2-3.2" strokeLinecap="round" />
          </svg>
        </span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="field pl-10 pr-10"
          type="search"
          enterKeyHint="search"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            aria-label={t.close}
            className="absolute inset-y-0 right-3 flex items-center text-ink-400 hover:text-ink-600"
          >
            ✕
          </button>
        )}
      </div>

      {/*
        Kategoriya chiplari va sarlavhasi ko'rsatilmaydi: qurilmalar bitta
        turkumda, shuning uchun "Suv tozalagichlar" yozuvi ortiqcha edi.
        Bir nechta turkum paydo bo'lsa, chiplar o'zi qaytadi.
      */}
      {(categories || []).length > 1 && (
        <div className="scroll-x -mx-4 mb-4 px-4">
          <button onClick={() => setCategory('')} className={cn('chip', !activeCategory && 'chip-active')}>
            {t.all}
          </button>
          {(categories || []).map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.slug)}
              className={cn('chip', activeCategory === c.slug && 'chip-active')}
            >
              <span aria-hidden>{c.icon}</span>
              {L(c.name)}
            </button>
          ))}
        </div>
      )}

      {/* ── Natijalar ── */}
      {error ? (
        <ErrorState title={t.error} text={t.errorHint} retryLabel={t.retry} onRetry={() => setReload((r) => r + 1)} />
      ) : products === null ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon="🔍"
          title={t.nothingFound}
          text={debouncedQuery ? `"${debouncedQuery}"` : undefined}
          action={
            (debouncedQuery || activeCategory) && (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('');
                  setCategory('');
                }}
              >
                {t.all}
              </Button>
            )
          }
        />
      ) : (
        <>
          <p className="mb-2.5 text-[12.5px] text-ink-500">
            {total} {t.items}
          </p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {page < pages && (
            <div className="mt-5 flex justify-center">
              <Button variant="outline" onClick={loadMore} loading={loadingMore}>
                {t.more}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function CatalogPage() {
  const { t } = useI18n();
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="container-app grid grid-cols-2 gap-3 py-4 lg:grid-cols-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <CatalogContent />
      </Suspense>
    </AppShell>
  );
}
