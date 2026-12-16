'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorState } from '@/components/ui/Feedback';
import { ArtByKey, HeroGlassArt } from '@/components/features/Illustrations';
import { useI18n } from '@/hooks/useI18n';
import { useTelegram } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { api } from '@/lib/api';
import { imageUrl } from '@/lib/utils';
import type { Bootstrap, HomeTile, Localized } from '@/lib/types';

/** O'ngdagi ko'k dumaloq strelka */
function GoArrow() {
  return (
    <span
      aria-hidden
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-aqua-600 text-white shadow-sm transition-transform group-active:scale-95"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.6}>
        <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default function HomeClient({ initial }: { initial: Bootstrap | null }) {
  const { t, L } = useI18n();
  const { openLink } = useTelegram();
  const setBootstrap = useAppStore((s) => s.setBootstrap);
  const contentVersion = useAppStore((s) => s.contentVersion);
  // Provider allaqachon yuklagan nusxa — sekin tarmoqda darhol ko'rsatamiz
  const cached = useAppStore((s) => s.bootstrap);

  // Server allaqachon tayyorlab bergan ma'lumot — sahifa BO'SH ko'rinmaydi
  const [data, setData] = useState<Bootstrap | null>(initial ?? cached);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  // Provider ma'lumotni keyinroq keltirsa — ko'rsatamiz
  useEffect(() => {
    if (cached) setData(cached);
  }, [cached]);

  // Dastlabki kontent versiyasi: faqat BIRINCHI yuklashda so'rovni o'tkazib
  // yuboramiz. Admin biror narsani o'zgartirsa contentVersion ortadi va
  // sahifa — serverdan tayyor kelgan bo'lsa ham — yangisini oladi.
  const firstVersion = useRef(contentVersion);

  useEffect(() => {
    const isFirstRun = contentVersion === firstVersion.current && reload === 0;
    // Birinchi yuklash va ma'lumot allaqachon bor — so'rov yubormaymiz
    if (isFirstRun && (initial || cached)) return;
    const ac = new AbortController();
    setError(null);
    api
      .bootstrap(ac.signal)
      .then((res) => {
        setData(res);
        setBootstrap(res);
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message || t.error);
      });
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, contentVersion]);

  const s = data?.settings || {};
  const tiles = (s['home.tiles'] as HomeTile[] | undefined) || [];
  const telegram = (s['contacts.telegram'] as string) || '';
  const website = (s['contacts.website'] as string) || '';

  /**
   * Banner sarlavhasida *yulduzcha* ichidagi so'z ko'k rangda chiqadi —
   * rasmdagi "sog'lom" so'zi kabi. Admin matnni o'zgartirganda ham ishlaydi.
   */
  const heroTitle = (txt: string) =>
    txt.split(/(\*[^*]+\*)/g).map((part, i) =>
      part.startsWith('*') && part.endsWith('*') && part.length > 2 ? (
        <span key={i} className="text-aqua-600">{part.slice(1, -1)}</span>
      ) : (
        part
      )
    );

  return (
    <AppShell>
      <div className="container-app space-y-3 py-3">
        {/* ───────────── Hero banner ───────────── */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-aqua-100 via-aqua-200 to-aqua-300">
          {/* suv to'lqinlari */}
          <svg
            aria-hidden
            viewBox="0 0 400 160"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <path d="M0 108c40-18 70 10 110 0s70-24 112-10 76 20 178 2v60H0z" fill="#ffffff" opacity=".35" />
            <path d="M0 126c46-14 74 10 118 2s74-18 116-6 70 14 166 0v38H0z" fill="#ffffff" opacity=".5" />
          </svg>

          <div className="relative flex items-center gap-2 px-4 pb-5 pt-7 sm:px-6 sm:pb-6 sm:pt-9">
            <div className="min-w-0 flex-1">
              <h1 className="text-[22px] font-extrabold leading-[1.15] tracking-tight text-aqua-950 sm:text-[28px]">
                {heroTitle(L(s['home.heroTitle'] as Localized) || t.heroTitle)}
              </h1>
              <p className="mt-2 max-w-[24ch] text-[13px] font-medium leading-snug text-aqua-900/75 sm:text-[15px]">
                {L(s['home.heroSubtitle'] as Localized) || t.heroSubtitle}
              </p>
            </div>

            <div className="relative -mb-2 w-[46%] max-w-[210px] shrink-0 self-end">
              <HeroGlassArt className="h-auto w-full" />
            </div>
          </div>
        </section>

        {error && !data && (
          <ErrorState
            title={t.error}
            text={t.errorHint}
            retryLabel={t.retry}
            onRetry={() => setReload((r) => r + 1)}
          />
        )}

        {/* ───────────── Xizmat qatorlari ───────────── */}
        <section className="space-y-2.5 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0">
          {data
            ? tiles.map((tile, i) => (
                <Link
                  key={i}
                  href={tile.href}
                  className="defer-paint group flex items-center gap-3 overflow-hidden rounded-[18px] bg-white p-3 shadow-card ring-1 ring-ink-200/60 transition-shadow hover:shadow-float"
                >
                  {/* rasm — qatorning chap uchdan biri */}
                  <span className="aspect-[7/5] w-[36%] max-w-[160px] shrink-0 overflow-hidden rounded-[14px] bg-aqua-50">
                    {tile.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={imageUrl(tile.image)} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <ArtByKey keyName={tile.art} className="h-full w-full object-cover" />
                    )}
                  </span>

                  {/* sarlavha — tagsiz, rasmdagidek qalin */}
                  <span className="min-w-0 flex-1 text-[15px] font-extrabold leading-[1.25] tracking-tight text-aqua-950 sm:text-[17px]">
                    {L(tile.title)}
                  </span>

                  <GoArrow />
                </Link>
              ))
            : Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-[92px] rounded-2xl" />)}
        </section>

        {/* ─────────── To'liq ma'lumot: kompaniya sayti ───────────
            Mijoz ilovani ochishi bilan ko'rinadigan joyda turadi —
            qatorlardan keyin, aloqadan oldin. Manzil admin paneldan
            o'zgaradi; bo'sh bo'lsa blok umuman chiqmaydi. */}
        {website && (
          <button
            type="button"
            onClick={() => openLink(website)}
            className="flex w-full items-center gap-3 overflow-hidden rounded-[18px] bg-gradient-to-r from-aqua-600 to-aqua-700 p-3.5 text-left text-white shadow-card transition-shadow hover:shadow-float active:scale-[.99]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <svg viewBox="0 0 24 24" aria-hidden className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.9}>
                <circle cx="12" cy="12" r="9" strokeLinecap="round" />
                <path d="M3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18" strokeLinecap="round" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-extrabold leading-tight">{t.websiteFull}</span>
              <span className="mt-0.5 block text-[12.5px] leading-snug text-aqua-50/85">{t.websiteHint}</span>
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20">
              <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.6}>
                <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
        )}

        {/* ───────────── Aloqa ───────────── */}
        {telegram && (
          <section className="rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-ink-200/60">
            <h2 className="mb-1 text-[13px] font-bold uppercase tracking-wide text-ink-400">{t.contactUs}</h2>
            <div className="divide-y divide-ink-200/70">
              {telegram && (
                <button
                  onClick={() => openLink(`https://t.me/${telegram.replace('@', '')}`)}
                  className="flex w-full items-center gap-3 py-2.5 text-left"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-aqua-50 text-base">✈️</span>
                  <span className="text-[14.5px] font-semibold text-ink-900">{telegram}</span>
                  <span className="ml-auto text-ink-300">›</span>
                </button>
              )}
            </div>
          </section>
        )}

        <p className="pb-1 text-center text-[11.5px] text-ink-400">
          © {new Date().getFullYear()} {(s['brand.name'] as string) || 'Aqua Plus'}
        </p>
      </div>
    </AppShell>
  );
}
