'use client';

import { useCallback } from 'react';
import { dict, tr, OTHER_LANG, LANG_LABEL, LANG_FLAG } from '@/lib/i18n';
import type { Dict } from '@/lib/i18n';
import type { Lang, Localized } from '@/lib/types';
import { useAppStore } from '@/store/appStore';
import { api, getToken } from '@/lib/api';

export function useI18n() {
  const lang = useAppStore((s) => s.lang);
  const setLangState = useAppStore((s) => s.setLang);

  const t: Dict = dict[lang];

  /** Server ma'lumotlaridagi { uz, ru } dan kerakli tilni olish */
  const L = useCallback((value: Localized | string | undefined | null) => tr(value, lang), [lang]);

  const setLang = useCallback(
    (next: Lang) => {
      setLangState(next);
      if (typeof document !== 'undefined') document.documentElement.lang = next;
      // Serverda ham saqlaymiz — bot shu tilda yozadi
      if (getToken()) api.setLanguage(next).catch(() => {});
    },
    [setLangState]
  );

  const toggleLang = useCallback(() => setLang(OTHER_LANG[lang]), [lang, setLang]);

  return {
    lang,
    otherLang: OTHER_LANG[lang],
    langLabel: LANG_LABEL[lang],
    otherLangLabel: LANG_LABEL[OTHER_LANG[lang]],
    flag: LANG_FLAG[lang],
    otherFlag: LANG_FLAG[OTHER_LANG[lang]],
    t,
    L,
    setLang,
    toggleLang,
  };
}
