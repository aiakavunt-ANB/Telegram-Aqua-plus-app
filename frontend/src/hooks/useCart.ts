'use client';

import { useEffect, useState } from 'react';
import { useCartStore } from '@/store/cartStore';
import type { CartLine } from '@/lib/types';

/**
 * Savat bilan ishlash uchun hook.
 * SSR/hydration muammosini oldini olish uchun `hydrated` qaytaradi —
 * localStorage'dan o'qilgunicha savat bo'sh deb ko'rsatiladi.
 */
export function useCart() {
  const [hydrated, setHydrated] = useState(false);
  const lines = useCartStore((s) => s.lines);

  useEffect(() => {
    setHydrated(true);
    // Store allaqachon hidratsiya qilingan bo'lishi mumkin
    const unsub = useCartStore.persist?.onFinishHydration?.(() => setHydrated(true));
    if (useCartStore.persist?.hasHydrated?.()) setHydrated(true);
    return () => unsub?.();
  }, []);

  const safeLines: CartLine[] = hydrated ? lines : [];
  const count = safeLines.reduce((s, l) => s + l.quantity, 0);
  const total = safeLines.reduce((s, l) => s + l.price * l.quantity, 0);

  return {
    hydrated,
    lines: safeLines,
    count,
    total,
    isEmpty: safeLines.length === 0,
    addProduct: useCartStore((s) => s.addProduct),
    addService: useCartStore((s) => s.addService),
    remove: useCartStore((s) => s.remove),
    increment: useCartStore((s) => s.increment),
    decrement: useCartStore((s) => s.decrement),
    setQuantity: useCartStore((s) => s.setQuantity),
    clear: useCartStore((s) => s.clear),
    has: (kind: CartLine['kind'], id: number) => safeLines.some((l) => l.kind === kind && l.id === id),
    quantityOf: (kind: CartLine['kind'], id: number) =>
      safeLines.find((l) => l.kind === kind && l.id === id)?.quantity ?? 0,
  };
}
