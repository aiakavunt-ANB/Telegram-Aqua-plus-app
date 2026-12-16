'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { ProductCard } from '@/components/features/ProductCard';
import { Button, StickyActionBar } from '@/components/ui/Button';
import { Badge, QuantityStepper, InfoRow, Divider } from '@/components/ui/Misc';
import { ErrorState, PageLoader, SectionTitle } from '@/components/ui/Feedback';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/store/appStore';
import { useCart } from '@/hooks/useCart';
import { useTelegram, useBackButton } from '@/hooks/useTelegram';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { cn, discountPercent, imageUrl, money, priceLabel } from '@/lib/utils';
import type { Product } from '@/lib/types';

export default function ProductPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { lang, t, L } = useI18n();
  const { addProduct, quantityOf, hydrated } = useCart();
  const { haptic } = useTelegram();
  const toast = useToast();
  // Admin narx yoki matnni o'zgartirsa — bu sahifa ham yangilanadi
  const contentVersion = useAppStore((s) => s.contentVersion);

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  useBackButton(() => router.back());

  useEffect(() => {
    if (!params?.slug) return;
    setError(null);
    setProduct(null);
    api
      .product(params.slug)
      .then((r) => {
        setProduct(r.product);
        setRelated(r.related || []);
      })
      .catch((e) => setError(e.message || t.error));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.slug, contentVersion]);

  const inCartQty = hydrated && product ? quantityOf('product', product.id) : 0;

  const add = () => {
    if (!product) return;
    addProduct(product, qty);
    haptic('success');
    toast.success(`${L(product.title)} — ${t.addToCart.toLowerCase()}`);
  };

  const buyNow = () => {
    if (!product) return;
    addProduct(product, qty);
    haptic('medium');
    router.push('/checkout');
  };

  if (error) {
    return (
      <AppShell back title={t.error}>
        <ErrorState title={t.nothingFound} text={error} retryLabel={t.back} onRetry={() => router.push('/catalog')} />
      </AppShell>
    );
  }

  if (!product) {
    return (
      <AppShell back>
        <PageLoader text={t.loading} />
      </AppShell>
    );
  }

  const images = product.images?.length ? product.images : [];
  const discount = discountPercent(product.price, product.oldPrice);
  const badge = L(product.badge);
  const category = product.Category || product.category;

  return (
    <AppShell back title={L(product.title)}>
      {/* ── Rasmlar ── */}
      <div className="relative bg-white">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-white sm:aspect-square lg:aspect-[21/9]">
          {images[activeImage] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl(images[activeImage])}
              alt={L(product.title)}
              className="relative h-full w-full object-contain"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-7xl opacity-40" aria-hidden>
              💧
            </span>
          )}

          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {badge && <Badge tone="aqua">{badge}</Badge>}
            {discount && <Badge tone="red">−{discount}%</Badge>}
          </div>
        </div>

        {images.length > 1 && (
          <div className="scroll-x px-4 py-3">
            {images.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImage(i)}
                className={cn(
                  'h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-colors',
                  i === activeImage ? 'border-aqua-600' : 'border-transparent opacity-70'
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl(img)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="container-app space-y-4 py-4">
        {/* ── Sarlavha va narx ── */}
        <div>
          {category && (
            <span className="text-[12.5px] font-medium text-aqua-700">
              {category.icon} {L(category.name)}
            </span>
          )}
          <h1 className="mt-1 text-[20px] font-bold leading-tight text-ink-950">{L(product.title)}</h1>
          {L(product.shortDescription) && (
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-600">{L(product.shortDescription)}</p>
          )}

          <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
            <span className="text-[24px] font-bold tabular text-aqua-800">{priceLabel(product.price, lang)}</span>
            {product.oldPrice > product.price && product.oldPrice > 0 && (
              <span className="text-[15px] tabular text-ink-400 line-through">{money(product.oldPrice)}</span>
            )}
            {L(product.unit) && <span className="text-[13px] text-ink-500">/ {L(product.unit)}</span>}
          </div>

          <p className={cn('mt-1.5 text-[13px] font-medium', product.inStock ? 'text-emerald-600' : 'text-red-600')}>
            {product.inStock ? `✓ ${t.inStock}` : `✕ ${t.outOfStock}`}
          </p>
        </div>

        {/* ── Tavsif ── */}
        {L(product.description) && (
          <section className="card p-4">
            <h2 className="mb-2 text-[15px] font-semibold text-ink-950">{t.description}</h2>
            <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-ink-600">
              {L(product.description)}
            </p>
          </section>
        )}

        {/* ── Texnik xususiyatlar ── */}
        {product.specs?.length > 0 && (
          <section className="card px-4 py-2">
            <h2 className="py-2 text-[15px] font-semibold text-ink-950">{t.specs}</h2>
            <Divider />
            <div className="divide-y divide-ink-200/60">
              {product.specs.map((sp, i) => (
                <InfoRow key={i} label={L(sp.label)} value={L(sp.value)} />
              ))}
            </div>
          </section>
        )}

        {/* ── O'xshash mahsulotlar ── */}
        {related.length > 0 && (
          <section>
            <SectionTitle>{t.related}</SectionTitle>
            <div className="scroll-x -mx-4 px-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} compact />
              ))}
            </div>
          </section>
        )}

        <div className="h-24" />
      </div>

      {/* ── Pastki harakat paneli ── */}
      <StickyActionBar className="bottom-[68px]">
        <div className="flex items-center gap-2.5 pb-1">
          <QuantityStepper value={qty} onChange={setQty} min={1} max={99} />
          <Button variant="secondary" onClick={add} disabled={!product.inStock} className="flex-1">
            {inCartQty > 0 ? `${t.inCart}: ${inCartQty}` : t.addToCart}
          </Button>
          <Button onClick={buyNow} disabled={!product.inStock} className="flex-1">
            {t.buyNow}
          </Button>
        </div>
      </StickyActionBar>
    </AppShell>
  );
}
