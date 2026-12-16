'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTelegram } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { useContentSync } from '@/hooks/useContentSync';
import { api, setInitData, setToken, getToken, ApiError } from '@/lib/api';
import type { Lang } from '@/lib/types';

type Ctx = {
  /** Telegram SDK topildi va auth yakunlandi (muvaffaqiyatli yoki yo'q) */
  initialized: boolean;
  isTelegram: boolean;
  isAdmin: boolean;
  authError: string | null;
  retryAuth: () => void;
};

const TelegramCtx = createContext<Ctx>({
  initialized: false,
  isTelegram: false,
  isAdmin: false,
  authError: null,
  retryAuth: () => {},
});

export const useTelegramContext = () => useContext(TelegramCtx);

export function TelegramProvider({ children }: { children: ReactNode }) {
  const { tg, ready, isTelegram } = useTelegram();
  const [initialized, setInitialized] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const authDone = useRef(false);

  const setAuth = useAppStore((s) => s.setAuth);
  const setAuthState = useAppStore((s) => s.setAuthState);
  const setLang = useAppStore((s) => s.setLang);
  const authError = useAppStore((s) => s.authError);
  const isAdmin = useAppStore((s) => s.isAdmin);

  /* ── Telegram muhitini sozlash ── */
  useEffect(() => {
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor('#ffffff');
      tg.setBackgroundColor('#f6f7f9');
      tg.disableVerticalSwipes?.();
    } catch {
      /* eski versiyalarda ba'zi metodlar yo'q */
    }
    document.body.classList.add('in-telegram');
    return () => document.body.classList.remove('in-telegram');
  }, [tg]);

  /* ── Autentifikatsiya ── */
  useEffect(() => {
    if (!ready) return;
    if (authDone.current && attempt === 0) return;

    let cancelled = false;

    (async () => {
      setAuthState('loading');

      const initData = tg?.initData || '';
      setInitData(initData || null);

      // initData yo'q (Telegramdan tashqarida yoki qayta yuklashda bo'sh qaytdi).
      // Saqlangan JWT bo'lsa — sessiyani tiklaymiz (token serverda tekshiriladi).
      if (!initData) {
        const saved = getToken();
        if (saved) {
          try {
            const me = await api.me();
            if (cancelled) return;
            setAuth({ user: me.user, isAdmin: me.isAdmin });
            const savedLang = me.user.language;
            if (savedLang === 'uz' || savedLang === 'ru') {
              setLang(savedLang as Lang);
              document.documentElement.lang = savedLang;
            }
          } catch {
            // Token eskirgan yoki yaroqsiz — tozalaymiz, ko'rish rejimida qolamiz
            if (!cancelled) setToken(null);
          }
        }
        if (!cancelled) {
          setAuthState('ready');
          setInitialized(true);
          authDone.current = true;
        }
        return;
      }

      try {
        const res = await api.authTelegram(initData);
        if (cancelled) return;

        setToken(res.token);
        setAuth({ user: res.user, isAdmin: res.isAdmin });

        // Tilni foydalanuvchi profilidan olamiz (agar u allaqachon tanlagan bo'lsa)
        const stored = res.user.language;
        if (stored === 'uz' || stored === 'ru') {
          setLang(stored as Lang);
          document.documentElement.lang = stored;
        }

        setAuthState('ready');
      } catch (e) {
        if (cancelled) return;
        const msg = e instanceof ApiError ? e.message : 'Autentifikatsiya xatosi';
        setToken(null);
        setAuthState('error', msg);
      } finally {
        if (!cancelled) {
          setInitialized(true);
          authDone.current = true;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, tg, attempt]);

/* ── Sayt kontentini yuklash ──
     Bitta bootstrap so'rovi butun ilovaga yetadi: sozlamalar, kategoriyalar,
     mahsulotlar va xizmatlar. Sahifalar shu nusxadan o'qiydi, shuning uchun
     sekin tarmoqda har o'tishda qayta so'rov ketmaydi. */
  const setBootstrap = useAppStore((s) => s.setBootstrap);
  const contentVersion = useAppStore((s) => s.contentVersion);

  // Admin o'zgartirsa — ochiq turgan ilova ham o'zini yangilaydi
  useContentSync();

  useEffect(() => {
    const ac = new AbortController();
    api
      .bootstrap(ac.signal)
      .then((r) => setBootstrap(r))
      .catch(() => {});
    return () => ac.abort();
  }, [setBootstrap, contentVersion]);

  return (
    <>
      <TelegramCtx.Provider
        value={{
          initialized,
          isTelegram,
          isAdmin,
          authError,
          retryAuth: () => setAttempt((a) => a + 1),
        }}
      >
        {children}
      </TelegramCtx.Provider>
    </>
  );
}
