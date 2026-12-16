'use client';

import { useCallback, useEffect, useState } from 'react';
import type { TelegramWebApp } from '@/lib/telegram';

/**
 * window.Telegram.WebApp bilan ishlash uchun hook.
 * Telegramdan tashqarida ochilsa ham ilova ishlashda davom etadi (tg = null).
 */
export function useTelegram() {
  const [tg, setTg] = useState<TelegramWebApp | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let tries = 0;
    const find = () => {
      const w = window.Telegram?.WebApp;
      if (w) {
        setTg(w);
        setReady(true);
        return true;
      }
      return false;
    };

    if (find()) return;

    // SDK skripti biroz kechikishi mumkin
    const timer = setInterval(() => {
      tries += 1;
      if (find() || tries > 30) {
        clearInterval(timer);
        setReady(true);
      }
    }, 100);

    return () => clearInterval(timer);
  }, []);

  const haptic = useCallback(
    (type: 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning' | 'select' = 'light') => {
      const h = tg?.HapticFeedback;
      if (!h) return;
      try {
        if (type === 'success' || type === 'error' || type === 'warning') h.notificationOccurred(type);
        else if (type === 'select') h.selectionChanged();
        else h.impactOccurred(type);
      } catch {
        /* eski versiyalarda yo'q */
      }
    },
    [tg]
  );

  const showAlert = useCallback(
    (message: string) => {
      if (tg?.showAlert) {
        try {
          tg.showAlert(message);
          return;
        } catch {
          /* fallback */
        }
      }
      // eslint-disable-next-line no-alert
      window.alert(message);
    },
    [tg]
  );

  const showConfirm = useCallback(
    (message: string): Promise<boolean> =>
      new Promise((resolve) => {
        if (tg?.showConfirm) {
          try {
            tg.showConfirm(message, (ok) => resolve(Boolean(ok)));
            return;
          } catch {
            /* fallback */
          }
        }
        // eslint-disable-next-line no-alert
        resolve(window.confirm(message));
      }),
    [tg]
  );

  const openLink = useCallback(
    (url: string) => {
      if (/^https?:\/\/(t\.me|telegram\.me)/i.test(url) && tg?.openTelegramLink) {
        tg.openTelegramLink(url);
        return;
      }
      if (tg?.openLink && /^https?:\/\//i.test(url)) {
        tg.openLink(url);
        return;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    [tg]
  );

  return {
    tg,
    ready,
    isTelegram: Boolean(tg?.initData),
    user: tg?.initDataUnsafe?.user ?? null,
    colorScheme: tg?.colorScheme ?? 'light',
    platform: tg?.platform ?? 'unknown',
    haptic,
    showAlert,
    showConfirm,
    openLink,
  };
}

/**
 * Telegram MainButton'ni boshqaradi.
 * Telegramdan tashqarida hech narsa qilmaydi — sahifada o'z tugmasi ko'rsatiladi.
 */
export function useMainButton(options: {
  text: string;
  visible: boolean;
  enabled?: boolean;
  loading?: boolean;
  onClick: () => void;
}) {
  const { tg } = useTelegram();
  const { text, visible, enabled = true, loading = false, onClick } = options;

  // Callback'ni ref orqali — qayta ro'yxatdan o'tkazmaslik uchun
  const [handler] = useState<{ current: () => void }>(() => ({ current: onClick }));
  handler.current = onClick;

  useEffect(() => {
    const mb = tg?.MainButton;
    if (!mb) return;

    const cb = () => handler.current();
    mb.onClick(cb);
    return () => {
      mb.offClick(cb);
    };
  }, [tg, handler]);

  useEffect(() => {
    const mb = tg?.MainButton;
    if (!mb) return;

    try {
      mb.setParams({ text, color: '#1e77ee', text_color: '#ffffff' });
      if (visible) mb.show();
      else mb.hide();
      if (enabled && !loading) mb.enable();
      else mb.disable();
      if (loading) mb.showProgress(false);
      else mb.hideProgress();
    } catch {
      /* eski Telegram versiyasi */
    }

    return () => {
      try {
        mb.hide();
        mb.hideProgress();
      } catch {
        /* ignore */
      }
    };
  }, [tg, text, visible, enabled, loading]);

  return Boolean(tg?.MainButton);
}

/** Telegram BackButton — berilgan funksiyani chaqiradi */
export function useBackButton(onBack: (() => void) | null) {
  const { tg } = useTelegram();

  useEffect(() => {
    const bb = tg?.BackButton;
    if (!bb) return;

    if (!onBack) {
      try {
        bb.hide();
      } catch {
        /* ignore */
      }
      return;
    }

    const cb = () => onBack();
    bb.onClick(cb);
    try {
      bb.show();
    } catch {
      /* ignore */
    }

    return () => {
      bb.offClick(cb);
      try {
        bb.hide();
      } catch {
        /* ignore */
      }
    };
  }, [tg, onBack]);
}
