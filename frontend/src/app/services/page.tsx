'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ServiceCard } from '@/components/features/ServiceCard';
import { EmptyState, ErrorState, ListSkeleton, SectionTitle } from '@/components/ui/Feedback';
import { LinkButton } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/store/appStore';
import { api } from '@/lib/api';
import type { Service } from '@/lib/types';

export default function ServicesPage() {
  const { t } = useI18n();
  const contentVersion = useAppStore((s) => s.contentVersion);

  const [services, setServices] = useState<Service[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setError(null);
    setServices(null);
    api
      .services()
      .then((r) => setServices(r.services))
      .catch((e) => setError(e.message || t.error));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, contentVersion]);

  return (
    <AppShell>
      <div className="container-app space-y-5 py-4">
        <div>
          <h1 className="text-[22px] font-bold text-ink-950">{t.servicesTitle}</h1>
          <p className="mt-1 text-[13.5px] leading-relaxed text-ink-500">
            {t.consultCtaText}
          </p>
        </div>

        {error ? (
          <ErrorState title={t.error} text={t.errorHint} retryLabel={t.retry} onRetry={() => setReload((r) => r + 1)} />
        ) : services === null ? (
          <ListSkeleton rows={5} />
        ) : services.length === 0 ? (
          <EmptyState icon="🔧" title={t.nothingFound} />
        ) : (
          <div className="space-y-2.5 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
            {services.map((s) => (
              <ServiceCard key={s.id} service={s} />
            ))}
          </div>
        )}

        <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-aqua-600 to-aqua-800 p-5 text-white">
          <h3 className="text-[17px] font-bold">{t.consultCta}</h3>
          <p className="mt-1.5 max-w-[40ch] text-[13.5px] leading-relaxed text-aqua-50/90">{t.consultCtaText}</p>
          <LinkButton href="/consultation" className="mt-4 !bg-white !text-aqua-800 hover:!bg-aqua-50">
            {t.requestFree}
          </LinkButton>
        </section>
      </div>
    </AppShell>
  );
}
