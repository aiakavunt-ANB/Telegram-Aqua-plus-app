'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { Button, StickyActionBar } from '@/components/ui/Button';
import { ErrorState, PageLoader } from '@/components/ui/Feedback';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/store/appStore';
import { useCart } from '@/hooks/useCart';
import { useTelegram, useBackButton } from '@/hooks/useTelegram';
import { api } from '@/lib/api';
import { CURRENCY, imageUrl, money } from '@/lib/utils';
import type { Service } from '@/lib/types';

export default function ServicePage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { lang, t, L } = useI18n();
  const { addService } = useCart();
  const { haptic } = useTelegram();
  // Admin narx yoki matnni o'zgartirsa — bu sahifa ham yangilanadi
  const contentVersion = useAppStore((s) => s.contentVersion);

  const [service, setService] = useState<Service | null>(null);
  const [error, setError] = useState<string | null>(null);

  useBackButton(() => router.back());

  useEffect(() => {
    if (!params?.slug) return;
    setError(null);
    api
      .service(params.slug)
      .then((r) => setService(r.service))
      .catch((e) => setError(e.message || t.error));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.slug, contentVersion]);

  if (error) {
    return (
      <AppShell back title={t.error}>
        <ErrorState title={t.nothingFound} text={error} retryLabel={t.back} onRetry={() => router.push('/services')} />
      </AppShell>
    );
  }

  if (!service) {
    return (
      <AppShell back>
        <PageLoader text={t.loading} />
      </AppShell>
    );
  }

  const isFree = service.isFree || service.price <= 0;

  const order = () => {
    haptic('medium');
    if (isFree) {
      router.push(`/consultation?service=${service.id}`);
      return;
    }
    addService(service);
    router.push('/checkout');
  };

  return (
    <AppShell back title={L(service.title)}>
      {/* ── Sarlavha ── */}
      <div className="bg-gradient-to-br from-aqua-600 to-aqua-800 px-4 pb-6 pt-5 text-white">
        <div className="container-app !px-0">
          {service.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl(service.image)}
              alt={L(service.title)}
              className="mb-3.5 h-40 w-full rounded-2xl object-cover"
            />
          ) : (
            <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-3xl backdrop-blur-sm">
              {service.icon || '🔧'}
            </span>
          )}

          <h1 className="text-[22px] font-bold leading-tight">{L(service.title)}</h1>
          {L(service.shortDescription) && (
            <p className="mt-2 text-[14px] leading-relaxed text-aqua-50/90">{L(service.shortDescription)}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-semibold backdrop-blur-sm">
              {isFree
                ? L(service.priceNote) || t.free
                : `${money(service.price)} ${CURRENCY} ${L(service.priceNote)}`}
            </span>
            {L(service.duration) && (
              <span className="rounded-full bg-white/15 px-3 py-1.5 text-[13px] backdrop-blur-sm">
                ⏱ {L(service.duration)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="container-app space-y-4 py-4">
        {/* ── Tarkibi ── */}
        {service.includes?.length > 0 && (
          <section className="card p-4">
            <h2 className="mb-3 text-[15px] font-semibold text-ink-950">{t.includes}</h2>
            <ul className="space-y-2.5">
              {service.includes.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-ink-700">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[11px] text-emerald-600">
                    ✓
                  </span>
                  {L(item)}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── Tavsif ── */}
        {L(service.description) && (
          <section className="card p-4">
            <h2 className="mb-2 text-[15px] font-semibold text-ink-950">{t.description}</h2>
            <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-ink-600">{L(service.description)}</p>
          </section>
        )}

        <div className="h-24" />
      </div>

      <StickyActionBar className="bottom-[68px]">
        <div className="pb-1">
          <Button fullWidth size="lg" onClick={order}>
            {isFree ? t.requestFree : t.orderService}
          </Button>
        </div>
      </StickyActionBar>
    </AppShell>
  );
}
