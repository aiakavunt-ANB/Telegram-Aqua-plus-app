'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { OrderForm } from '@/components/features/OrderForm';
import { OrderSuccess } from '@/components/features/OrderSuccess';
import { PageLoader } from '@/components/ui/Feedback';
import { useI18n } from '@/hooks/useI18n';
import { useBackButton } from '@/hooks/useTelegram';
import { api } from '@/lib/api';
import type { Service } from '@/lib/types';

function ConsultationContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { t, L } = useI18n();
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
