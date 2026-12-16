'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './Button';

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Yuklanmoqda"
      className={cn('inline-block h-5 w-5 animate-spin rounded-full border-2 border-aqua-600 border-t-transparent', className)}
    />
  );
}

export function PageLoader({ text }: { text?: string }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
      <div className="relative">
        <span className="absolute inset-0 animate-ping rounded-full bg-aqua-400/30" />
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-aqua-50 text-2xl">
          💧
        </span>
      </div>
      {text && <p className="text-sm text-ink-500">{text}</p>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} />;
}

export function ProductCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="space-y-2 p-3">
        <Skeleton className="h-3.5 w-4/5" />
        <Skeleton className="h-3 w-3/5" />
        <Skeleton className="mt-3 h-5 w-1/2" />
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="card flex gap-3 p-3">
          <Skeleton className="h-16 w-16 shrink-0" />
          <div className="flex-1 space-y-2 py-1">
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon = '📭',
  title,
  text,
  action,
}: {
  icon?: ReactNode;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center animate-fade-in">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-aqua-50 text-3xl">{icon}</div>
      <h3 className="text-base font-semibold text-ink-900">{title}</h3>
      {text && <p className="max-w-[20rem] text-sm leading-relaxed text-ink-500">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title,
  text,
  retryLabel,
  onRetry,
}: {
  title: string;
  text?: string;
  retryLabel?: string;
  onRetry?: () => void;
}) {
  return (
    <EmptyState
      icon="⚠️"
      title={title}
      text={text}
      action={onRetry && retryLabel ? <Button variant="outline" onClick={onRetry}>{retryLabel}</Button> : undefined}
    />
  );
}

export function SectionTitle({
  children,
  action,
  className,
}: {
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-3 flex items-baseline justify-between gap-3', className)}>
      <h2 className="text-[17px] font-semibold text-ink-950">{children}</h2>
      {action}
    </div>
  );
}
