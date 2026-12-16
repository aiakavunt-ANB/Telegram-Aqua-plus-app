'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Badge({
  children,
  tone = 'aqua',
  className,
}: {
  children: ReactNode;
  tone?: 'aqua' | 'green' | 'red' | 'amber' | 'gray' | 'custom';
  className?: string;
}) {
  const tones: Record<string, string> = {
    aqua: 'bg-aqua-600 text-white',
    green: 'bg-emerald-600 text-white',
    red: 'bg-red-600 text-white',
    amber: 'bg-amber-500 text-white',
    gray: 'bg-ink-200 text-ink-700',
    custom: '',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusPill({ label, className }: { label: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-1 text-[12px] font-semibold', className)}>
      {label}
    </span>
  );
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  size = 'md',
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
}) {
  const btn =
    size === 'sm'
      ? 'h-8 w-8 text-base'
      : 'h-10 w-10 text-lg';

  return (
    <div className="inline-flex items-center overflow-hidden rounded-xl border border-ink-200 bg-white">
      <button
        type="button"
        aria-label="Kamaytirish"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className={cn(btn, 'flex items-center justify-center font-semibold text-ink-700 transition-colors hover:bg-ink-100 active:bg-ink-200 disabled:text-ink-300')}
      >
        −
      </button>
      <span className={cn('min-w-[2.25rem] text-center text-[15px] font-semibold tabular text-ink-900')}>{value}</span>
      <button
        type="button"
        aria-label="Ko'paytirish"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className={cn(btn, 'flex items-center justify-center font-semibold text-ink-700 transition-colors hover:bg-ink-100 active:bg-ink-200 disabled:text-ink-300')}
      >
        +
      </button>
    </div>
  );
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex rounded-xl bg-ink-100 p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-all',
            value === o.value ? 'bg-white text-aqua-800 shadow-sm' : 'text-ink-500 hover:text-ink-700'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Rasm yoki placeholder emoji */
export function Thumb({
  src,
  alt,
  emoji = '💧',
  className,
  ratio = 'square',
  fit = 'cover',
}: {
  src?: string;
  alt?: string;
  emoji?: string;
  className?: string;
  ratio?: 'square' | 'wide' | 'tall';
  /** 'contain' — rasm to'liq ko'rinadi, kesilmaydi (mahsulot suratlari uchun) */
  fit?: 'cover' | 'contain';
}) {
  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden',
        fit === 'contain' ? 'bg-white' : 'bg-gradient-to-br from-aqua-50 to-aqua-100',
        ratio === 'wide' ? 'aspect-[4/3]' : ratio === 'tall' ? 'aspect-[4/5]' : 'aspect-square',
        className
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt || ''}
          loading="lazy"
          decoding="async"
          className={cn(
            'relative h-full w-full',
            fit === 'contain' ? 'object-contain' : 'object-cover'
          )}
        />
      ) : (
        <span className="select-none text-[2em] opacity-50" aria-hidden>
          {emoji}
        </span>
      )}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn('border-ink-200/80', className)} />;
}

export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="shrink-0 text-[13.5px] text-ink-500">{label}</span>
      <span className="min-w-0 text-right text-[14px] font-medium text-ink-900">{value}</span>
    </div>
  );
}
