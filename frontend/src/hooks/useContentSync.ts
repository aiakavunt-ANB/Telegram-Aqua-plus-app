'use client';

import { useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/appStore';

/** Ochiq ilova serverdan qanchalik tez-tez so'rashi (ms) */
const POLL_MS = 20_000;

/**
 * Admin biror narsani o'zgartirsa — OCHIQ turgan ilovalar ham o'zini yangilaydi.
 *
 * Server `/api/catalog/version` da kichik raqam qaytaradi va admin har qanday
 * tahriridan keyin u ortadi. Ilova shu raqamni kuzatadi: o'zgargan bo'lsa
 * `bumpContent()` chaqiriladi va barcha sahifalar ma'lumotni qaytadan oladi.
 *
 * Tejamkorlik uchun:
 *  — so'rov faqat ilova EKRANDA turganda yuboriladi (fonda batareya yemaydi);
 *  — foydalanuvchi ilovaga qaytganda darhol bir marta tekshiriladi;
 *  — javob bir necha bayt, bazaga murojaat qilinmaydi.
 */
export function useContentSync() {
  const bumpContent = useAppStore((s) => s.bumpContent);
  const known = useRef<number | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    let stopped = false;

    const check = async () => {
      if (stopped || busy.current) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      busy.current = true;
      try {
        const { v } = await api.contentVersion();
        if (stopped) return;
        if (known.current === null) {
          known.current = v;
        } else if (v !== known.current) {
          known.current = v;
          bumpContent();
        }
      } catch {
        /* tarmoq uzilgan bo'lsa — keyingi urinishda ko'ramiz */
      } finally {
        busy.current = false;
      }
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };

    check();
    timer = setInterval(check, POLL_MS);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [bumpContent]);
}
