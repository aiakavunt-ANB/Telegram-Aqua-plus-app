'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { CartLine, Product, Service } from '@/lib/types';

type CartState = {
  lines: CartLine[];
  add: (line: Omit<CartLine, 'quantity'>, quantity?: number) => void;
  addProduct: (p: Product, quantity?: number) => void;
  addService: (s: Service) => void;
  remove: (kind: CartLine['kind'], id: number) => void;
  setQuantity: (kind: CartLine['kind'], id: number, quantity: number) => void;
  increment: (kind: CartLine['kind'], id: number) => void;
  decrement: (kind: CartLine['kind'], id: number) => void;
  clear: () => void;
  has: (kind: CartLine['kind'], id: number) => boolean;
  count: () => number;
  total: () => number;
};

const key = (kind: string, id: number) => `${kind}:${id}`;

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],

      add: (line, quantity = 1) =>
        set((state) => {
          /*
           * Qurilma buyurtmasi va xizmat buyurtmasi ARALASHMAYDI.
           * Qurilma sotib olish o'rnatish bilan birga keladi, filtr almashtirish
           * esa butunlay alohida buyurtma. Savat saqlanib qolgani uchun ilgari
           * bir marta qo'shilgan xizmat keyingi buyurtmaga ham qo'shilib,
           * jamini noto'g'ri ko'rsatardi (masalan 8 300 o'rniga 9 500 TL).
           * Shuning uchun boshqa turdagi qator qo'shilganda avvalgisi tozalanadi.
           */
          const sameKind = state.lines.filter((l) => l.kind === line.kind);
          const idx = sameKind.findIndex((l) => key(l.kind, l.id) === key(line.kind, line.id));
          if (idx >= 0) {
            const lines = [...sameKind];
            // Xizmatni bir martadan ko'p qo'shmaymiz
            const max = line.kind === 'service' ? 1 : 99;
            lines[idx] = { ...lines[idx], quantity: Math.min(max, lines[idx].quantity + quantity) };
            return { lines };
          }
          return { lines: [...sameKind, { ...line, quantity }] };
        }),

      addProduct: (p, quantity = 1) =>
        get().add(
          {
            kind: 'product',
            id: p.id,
            slug: p.slug,
            title: p.title,
            price: Number(p.price || 0),
            image: p.images?.[0] || '',
          },
          quantity
        ),

      addService: (s) =>
        get().add(
          {
            kind: 'service',
            id: s.id,
            slug: s.slug,
            title: s.title,
            price: Number(s.price || 0),
            image: s.image || '',
          },
          1
        ),

      remove: (kind, id) =>
        set((state) => ({ lines: state.lines.filter((l) => key(l.kind, l.id) !== key(kind, id)) })),

      setQuantity: (kind, id, quantity) =>
        set((state) => {
          if (quantity <= 0) return { lines: state.lines.filter((l) => key(l.kind, l.id) !== key(kind, id)) };
          return {
            lines: state.lines.map((l) =>
              key(l.kind, l.id) === key(kind, id) ? { ...l, quantity: Math.min(99, quantity) } : l
            ),
          };
        }),

      increment: (kind, id) => {
        const line = get().lines.find((l) => key(l.kind, l.id) === key(kind, id));
        if (line) get().setQuantity(kind, id, line.quantity + 1);
      },

      decrement: (kind, id) => {
        const line = get().lines.find((l) => key(l.kind, l.id) === key(kind, id));
        if (line) get().setQuantity(kind, id, line.quantity - 1);
      },

      clear: () => set({ lines: [] }),

      has: (kind, id) => get().lines.some((l) => key(l.kind, l.id) === key(kind, id)),

      count: () => get().lines.reduce((s, l) => s + l.quantity, 0),

      total: () => get().lines.reduce((s, l) => s + l.price * l.quantity, 0),
    }),
    {
      name: 'aquaplus-cart',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    }
  )
);
