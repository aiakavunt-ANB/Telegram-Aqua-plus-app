'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { useCart } from '@/hooks/useCart';
import { useTelegram } from '@/hooks/useTelegram';
import { useToast } from '@/components/ui/Toast';
import { Badge } from '@/components/ui/Misc';
import { Thumb } from '@/components/ui/Misc';
import { cn, discountPercent, imageUrl, money, priceLabel } from '@/lib/utils';
import type { Product } from '@/lib/types';

export function ProductCard({ product, compact }: { product: Product; compact?: boolean }) {
  const { lang, t, L } = useI18n();
  const { addProduct, has, hydrated } = useCart();
  const { haptic } = useTelegram();
  const toast = useToast();
  const router = useRouter();

  const inCart = hydrated && has('product', product.id);
  const discount = discountPercent(product.price, product.oldPrice);
  const badge = L(product.badge);

  /** Kartadan to'g'ridan-to'g'ri buyurtmaga o'tish */
  const onOrder = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inCart) addProduct(product, 1);
    haptic('success');
    router.push('/checkout');
  };

  return (
    <Link
      href={`/product/${product.slug}`}
      className={cn('defer-paint card-interactive group flex flex-col overflow-hidden', compact && 'w-[172px] shrink-0')}
    >
      <div className="relative">
        <Thumb src={imageUrl(product.images?.[0])} alt={L(product.title)} ratio="tall" fit="contain" emoji="💧" />

        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {badge && <Badge tone="aqua">{badge}</Badge>}
          {discount && <Badge tone="red">−{discount}%</Badge>}
        </div>

        {!product.inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/75">
            <span className="rounded-full bg-ink-950/85 px-3 py-1 text-[12px] font-semibold text-white">
              {t.outOfStock}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2-custom text-[14px] font-semibold leading-snug text-ink-950">
          {L(product.title)}
        </h3>

        {!compact && L(product.shortDescription) && (
          <p className="mt-1 line-clamp-2-custom text-[12.5px] leading-snug text-ink-500">
            {L(product.shortDescription)}
          </p>
        )}

        <div className="mt-auto pt-2.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[15.5px] font-bold tabular text-aqua-800">
              {priceLabel(product.price, lang)}
            </span>
          </div>
          {product.oldPrice > product.price && product.oldPrice > 0 && (
            <span className="text-[12px] tabular text-ink-400 line-through">{money(product.oldPrice)}</span>
          )}

          <button
            type="button"
            onClick={onOrder}
            disabled={!product.inStock}
            className={cn(
              'mt-2.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition-all active:scale-[.97]',
              'bg-aqua-600 text-white hover:bg-aqua-700 disabled:bg-ink-200 disabled:text-ink-400'
            )}
          >
            {t.buyNow}
          </button>
        </div>
      </div>
    </Link>
  );
}

export function ProductRow({ product }: { product: Product }) {
  const { lang, L } = useI18n();

  return (
    <Link href={`/product/${product.slug}`} className="card-interactive flex items-center gap-3 p-2.5">
      <Thumb src={imageUrl(product.images?.[0])} alt={L(product.title)} className="h-16 w-16 rounded-xl" />
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2-custom text-[14px] font-semibold leading-snug text-ink-950">
          {L(product.title)}
        </h3>
        <p className="mt-1 text-[14px] font-bold tabular text-aqua-800">{priceLabel(product.price, lang)}</p>
      </div>
      <span className="shrink-0 text-ink-300" aria-hidden>›</span>
    </Link>
  );
}
