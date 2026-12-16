'use client';

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

/* ───────────────────────────── Wrapper ───────────────────────────── */

export function FieldWrap({
  label,
  hint,
  error,
  required,
  htmlFor,
  action,
  children,
  className,
}: {
  label?: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  htmlFor?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('w-full', className)}>
      {(label || action) && (
        <div className="mb-1.5 flex items-end justify-between gap-2">
          {label && (
            <label htmlFor={htmlFor} className="block text-[13px] font-medium text-ink-700">
              {label}
              {required && <span className="ml-0.5 text-red-500">*</span>}
            </label>
          )}
          {action}
        </div>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 flex items-start gap-1 text-[12.5px] font-medium text-red-600">
          <span aria-hidden>⚠</span>
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[12.5px] text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
}

/* ───────────────────────────── Input ───────────────────────────── */

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string | null;
  action?: ReactNode;
  leading?: ReactNode;
  wrapClassName?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, action, leading, className, wrapClassName, required, id, ...rest },
  ref
) {
  const autoId = useId();
  const inputId = id || autoId;

  return (
    <FieldWrap
      label={label}
      hint={hint}
      error={error}
      required={required}
      htmlFor={inputId}
      action={action}
      className={wrapClassName}
    >
      <div className="relative">
        {leading && (
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-400">
            {leading}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          className={cn('field', leading && 'pl-10', error && 'field-error', className)}
          {...rest}
        />
      </div>
    </FieldWrap>
  );
});

/* ───────────────────────────── Textarea ───────────────────────────── */

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  hint?: string;
  error?: string | null;
  action?: ReactNode;
  wrapClassName?: string;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, action, className, wrapClassName, required, id, rows = 4, ...rest },
  ref
) {
  const autoId = useId();
  const taId = id || autoId;

  return (
    <FieldWrap
      label={label}
      hint={hint}
      error={error}
      required={required}
      htmlFor={taId}
      action={action}
      className={wrapClassName}
    >
      <textarea
        ref={ref}
        id={taId}
        rows={rows}
        required={required}
        className={cn('field resize-y leading-relaxed', error && 'field-error', className)}
        {...rest}
      />
    </FieldWrap>
  );
});

/* ───────────────────────────── Select ───────────────────────────── */

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  hint?: string;
  error?: string | null;
  action?: ReactNode;
  placeholder?: string;
  options: { value: string; label: string }[];
  wrapClassName?: string;
};

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, action, placeholder, options, className, wrapClassName, required, id, ...rest },
  ref
) {
  const autoId = useId();
  const selId = id || autoId;

  return (
    <FieldWrap
      label={label}
      hint={hint}
      error={error}
      required={required}
      htmlFor={selId}
      action={action}
      className={wrapClassName}
    >
      <div className="relative">
        <select
          ref={ref}
          id={selId}
          required={required}
          className={cn('field appearance-none pr-10', error && 'field-error', className)}
          {...rest}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    </FieldWrap>
  );
});

/* ───────────────────────── Switch (toggle) ───────────────────────── */

export function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-xl py-1 text-left disabled:opacity-50"
    >
      <span className="min-w-0">
        <span className="block text-[14.5px] font-medium text-ink-800">{label}</span>
        {hint && <span className="mt-0.5 block text-[12.5px] text-ink-500">{hint}</span>}
      </span>
      <span
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-aqua-600' : 'bg-ink-300'
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5'
          )}
        />
      </span>
    </button>
  );
}
