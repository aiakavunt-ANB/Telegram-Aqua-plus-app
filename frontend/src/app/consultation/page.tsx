'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { OrderForm } from '@/components/features/OrderForm';
import { OrderSuccess } from '@/components/features/OrderSuccess';
import { PageLoader } from '@/components/ui/Feedback';
import { useI18n } from '@/hooks/useI18n';
import { useBackButton, useTelegram } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { api } from '@/lib/api';
import type { Service } from '@/lib/types';

function ConsultationContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { t, L } = useI18n();
  const { openLink } = useTelegram();
  const website = useAppStore((s) => s.settings)['contacts.website'] as string | undefined;
  const [orderNumber, setOrderNumber] = useState<number | null>(null);
  const [service, setService] = useState<Service | null>(null);

  const serviceId = params.get('service');

  useBackButton(orderNumber ? null : () => router.back());

  useEffect(() => {
    if (!serviceId) return;
    api
      .service(serviceId)
      .then((r) => setService(r.service))
      .catch(() => setService(null));
  }, [serviceId]);

  if (orderNumber) return <OrderSuccess orderNumber={orderNumber} />;

  return (
    <div className="container-app space-y-5 py-4">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-aqua-600 to-aqua-800 p-5 text-white">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-2xl backdrop-blur-sm">
          💬
        </span>
        <h1 className="mt-3 text-[20px] font-bold leading-tight">
          {service ? L(service.title) : t.consultTitle}
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-aqua-50/90">
          {service ? L(service.shortDescription) : t.consultCtaText}
        </p>
      </section>

      {/*
        Kompaniya sayti — mijoz buyurtma berishdan oldin narxlar va
        xizmatlar haqida to'liq ma'lumot olishi uchun.
        Manzil admin paneldan o'zgartiriladi; bo'sh bo'lsa blok chiqmaydi.
      */}
      {website && (
        <button
          type="button"
          onClick={() => openLink(website)}
          className="flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left shadow-card ring-1 ring-ink-200/60 transition-shadow hover:shadow-float active:scale-[.99]"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-aqua-50 text-aqua-600">
            <svg viewBox="0 0 24 24" aria-hidden className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.9}>
              <circle cx="12" cy="12" r="9" strokeLinecap="round" />
              <path d="M3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18" strokeLinecap="round" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold leading-tight text-aqua-950">{t.websiteCta}</span>
            <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-500">{t.websiteHint}</span>
          </span>
          <span aria-hidden className="shrink-0 text-ink-300">›</span>
        </button>
      )}

      <OrderForm
        type="consultation"
        total={0}
        items={service && !service.isFree && service.price > 0 ? [{ kind: 'service', id: service.id, quantity: 1 }] : []}
        onSuccess={setOrderNumber}
      />
    </div>
  );
}

export default function ConsultationPage() {
  const { t } = useI18n();
  return (
    <AppShell back title={t.consultTitle} nav={false} padBottom={false}>
      <Suspense fallback={<PageLoader text={t.loading} />}>
        <ConsultationContent />
      </Suspense>
    </AppShell>
  );
}
