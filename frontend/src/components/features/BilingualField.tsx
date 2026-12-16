'use client';

import { useState } from 'react';
import { Input, Textarea } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/components/ui/Toast';
import { adminApi, ApiError } from '@/lib/api';
import { LANG_FLAG, LANG_LABEL } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { Lang, Localized } from '@/lib/types';

const EMPTY: Localized = { uz: '', ru: '' };

/**
 * Ikki tilli matn maydoni.
 * Bir tilda yozilgandan so'ng "AI tarjima" tugmasi chiqadi:
 * AI taklif beradi → admin uni ko'rib, qabul qiladi yoki rad etadi.
 */
export function BilingualField({
  label,
  value,
  onChange,
  multiline,
  rows = 4,
  required,
  placeholder,
  maxLength,
  hint,
  translateEnabled = true,
}: {
  label: string;
  value: Localized | undefined;
  onChange: (v: Localized) => void;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  placeholder?: string;
  maxLength?: number;
  hint?: string;
  translateEnabled?: boolean;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const v = value || EMPTY;

  const [busy, setBusy] = useState<Lang | null>(null);
  /** { targetLang, text } — admin tasdiqlashi kutilayotgan taklif */
  const [suggestion, setSuggestion] = useState<{ to: Lang; text: string } | null>(null);

  const set = (lang: Lang, text: string) => onChange({ ...v, [lang]: text });

  const translate = async (from: Lang) => {
    const to: Lang = from === 'uz' ? 'ru' : 'uz';
    const source = v[from]?.trim();
    if (!source) {
      toast.error(t.required);
      return;
    }

    setBusy(to);
    setSuggestion(null);
    try {
      const res = await adminApi.translate(source, from, to);
      setSuggestion({ to, text: res.text });
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : t.translateFailed;
      toast.error(/sozlanmagan|не настроен/i.test(msg) ? t.translateNotConfigured : msg);
    } finally {
      setBusy(null);
    }
  };

  const Field = multiline ? Textarea : Input;

  const TranslateButton = ({ from }: { from: Lang }) => {
    const to: Lang = from === 'uz' ? 'ru' : 'uz';
    if (!translateEnabled) return null;
    return (
      <button
        type="button"
        onClick={() => translate(from)}
        disabled={busy !== null || !v[from]?.trim()}
        className={cn(
          'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold transition-colors',
          'text-aqua-700 hover:bg-aqua-50 disabled:text-ink-300 disabled:hover:bg-transparent'
        )}
        title={t.translateTo(LANG_LABEL[to])}
      >
        {busy === to ? (
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          '✨'
        )}
        {busy === to ? t.translating : `${t.translate} → ${LANG_FLAG[to]}`}
      </button>
    );
  };

  return (
    <div className="rounded-xl border border-ink-200 bg-ink-50/50 p-3">
      <p className="mb-2.5 text-[13px] font-semibold text-ink-800">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </p>

      <div className="space-y-3">
        {(['uz', 'ru'] as Lang[]).map((lang) => (
          <div key={lang}>
            <Field
              label={`${LANG_FLAG[lang]} ${LANG_LABEL[lang]}`}
              value={v[lang] || ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => set(lang, e.target.value)}
              placeholder={placeholder}
              maxLength={maxLength}
              rows={rows}
              action={<TranslateButton from={lang} />}
              className="bg-white"
            />

            {/* ── AI taklifi ── */}
            {suggestion?.to === lang && (
              <div className="mt-2 rounded-lg border border-aqua-200 bg-aqua-50 p-2.5 animate-slide-up">
                <p className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wide text-aqua-700">
                  ✨ {t.translateSuggestion}
                </p>
                <p className="whitespace-pre-line rounded-md bg-white px-2.5 py-2 text-[13px] leading-relaxed text-ink-800">
                  {suggestion.text}
                </p>
                <div className="mt-2 flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      set(lang, suggestion.text);
                      setSuggestion(null);
                      toast.success(t.saved);
                    }}
                  >
                    ✓ {t.translateAccept}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setSuggestion(null)}>
                    {t.translateReject}
                  </Button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {hint && <p className="mt-2 text-[12px] text-ink-500">{hint}</p>}
    </div>
  );
}

/**
 * Bir nechta maydonni birdaniga tarjima qilish tugmasi.
 * Natijani modal ko'rinishida ko'rsatadi — admin har birini alohida tasdiqlaydi.
 */
export function TranslateAllButton({
  fields,
  from,
  onApply,
  disabled,
}: {
  fields: Record<string, Localized>;
  from: Lang;
  onApply: (translations: Record<string, string>) => void;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Record<string, string> | null>(null);

  const to: Lang = from === 'uz' ? 'ru' : 'uz';

  const run = async () => {
    const payload: Record<string, string> = {};
    Object.entries(fields).forEach(([k, v]) => {
      if (v?.[from]?.trim()) payload[k] = v[from];
    });

    if (!Object.keys(payload).length) {
      toast.error(t.required);
      return;
    }

    setBusy(true);
    try {
      const res = await adminApi.translateFields(payload, from, to);
      setResult(res.translations);
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : t.translateFailed;
      toast.error(/sozlanmagan|не настроен/i.test(msg) ? t.translateNotConfigured : msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button type="button" variant="secondary" size="sm" onClick={run} loading={busy} disabled={disabled}>
        ✨ {LANG_FLAG[from]} → {LANG_FLAG[to]}
      </Button>

      {result && (
        <div className="mt-3 space-y-2 rounded-xl border border-aqua-200 bg-aqua-50 p-3 animate-slide-up">
          <p className="text-[11.5px] font-bold uppercase tracking-wide text-aqua-700">
            ✨ {t.translateSuggestion} ({LANG_LABEL[to]})
          </p>
          {Object.entries(result)
            .filter(([k]) => !k.endsWith('__error'))
            .map(([k, text]) => (
              <div key={k} className="rounded-lg bg-white px-2.5 py-2">
                <p className="text-[11px] font-medium uppercase text-ink-400">{k}</p>
                <p className="mt-0.5 whitespace-pre-line text-[13px] leading-relaxed text-ink-800">{text}</p>
              </div>
            ))}
          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onApply(result);
                setResult(null);
                toast.success(t.saved);
              }}
            >
              ✓ {t.translateAccept}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setResult(null)}>
              {t.translateReject}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
