'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AppUser, Bootstrap, Lang, Settings } from '@/lib/types';

type AppState = {
  lang: Lang;
  setLang: (lang: Lang) => void;

  user: AppUser | null;
  isAdmin: boolean;
  authState: 'idle' | 'loading' | 'ready' | 'error';
  authError: string | null;
  setAuth: (p: { user: AppUser | null; isAdmin: boolean }) => void;
  setAuthState: (s: AppState['authState'], error?: string | null) => void;

  settings: Settings;
  setSettings: (s: Settings) => void;

  /**
   * Bosh sahifa ma'lumotlari bitta so'rovda (kategoriyalar, mahsulotlar,
   * xizmatlar, sozlamalar). Sahifalar shu nusxadan o'qiydi — sekin tarmoqda
   * har o'tishda qayta so'ramaslik uchun.
   */
  bootstrap: Bootstrap | null;
  setBootstrap: (b: Bootstrap) => void;

  /** Kontent o'zgarganda sahifalarni qayta yuklash uchun hisoblagich */
  contentVersion: number;
  bumpContent: () => void;
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      lang: 'uz',
      setLang: (lang) => set({ lang }),

      user: null,
      isAdmin: false,
      authState: 'idle',
      authError: null,
      setAuth: ({ user, isAdmin }) => set({ user, isAdmin }),
      setAuthState: (authState, authError = null) => set({ authState, authError }),

      settings: {},
      setSettings: (settings) => set({ settings }),

      bootstrap: null,
      setBootstrap: (bootstrap) => set({ bootstrap, settings: bootstrap.settings }),

      contentVersion: 0,
      bumpContent: () => set((s) => ({ contentVersion: s.contentVersion + 1 })),
    }),
    {
      name: 'aquaplus-app',
      storage: createJSONStorage(() => localStorage),
      // Faqat tilni saqlaymiz — qolgani har safar serverdan olinadi
      partialize: (s) => ({ lang: s.lang }),
    }
  )
);

/** Komponentlarda qulay bo'lishi uchun */
export const useLang = () => useAppStore((s) => s.lang);
