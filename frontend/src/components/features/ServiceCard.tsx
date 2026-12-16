'use client';

import Link from 'next/link';
import { useI18n } from '@/hooks/useI18n';
import { CURRENCY, imageUrl, money } from '@/lib/utils';
import type { Service } from '@/lib/types';

export function ServiceCard({ service }: { service: Service }) {
  const { lang, t, L } = useI18n();

  const priceText = service.isFree || service.price <= 0
    ? L(service.priceNote) || t.free
    : `${money(service.price)} ${CURRENCY}${L(service.priceNote) ? ` ${L(service.priceNote)}` : ''}`;

  return (
    <Link href={`/service/${service.slug}`} className="defer-paint card-interactive flex gap-3.5 p-3.5">
      {service.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl(service.image)}
          alt={L(service.title)}
          loading="lazy"
          className="h-14 w-14 shrink-0 rounded-xl object-cover"
        />
      ) : (
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-aqua-50 to-aqua-100 text-2xl">
          {service.icon || '🔧'}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <h3 className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-ink-950">
            {L(service.title)}
          </h3>
          {(service.isFree || service.price <= 0) && (
            <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold uppercase text-emerald-700">
              {t.free}
            </span>
          )}
        </div>

        {L(service.shortDescription) && (
          <p className="mt-1 line-clamp-2-custom text-[12.5px] leading-snug text-ink-500">
            {L(service.shortDescription)}
          </p>
        )}

        <div className="mt-2 flex items-center gap-3 text-[12.5px]">
          <span className="font-bold tabular text-aqua-800">{priceText}</span>
          {L(service.duration) && <span className="text-ink-400">⏱ {L(service.duration)}</span>}
        </div>
      </div>
    </Link>
  );
}
