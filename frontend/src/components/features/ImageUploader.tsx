'use client';

import { useRef, useState } from 'react';
import { useI18n } from '@/hooks/useI18n';
import { useToast } from '@/components/ui/Toast';
import { adminApi, ApiError } from '@/lib/api';
import { cn, imageUrl } from '@/lib/utils';

/**
 * Rasm yuklovchi. Serverga yuklaydi (WebP ga siqiladi) va URL larni qaytaradi.
 * Bir nechta rasm, tartibini o'zgartirish va o'chirish qo'llab-quvvatlanadi.
 */
export function ImageUploader({
  images,
  onChange,
  max = 6,
  label,
}: {
  images: string[];
  onChange: (urls: string[]) => void;
  max?: number;
  label?: string;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const pick = () => inputRef.current?.click();

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const slots = max - images.length;
    if (slots <= 0) {
      toast.error(`${t.images}: max ${max}`);
      return;
    }

    const list = Array.from(files).slice(0, slots);
    setUploading(true);
    try {
      const res = await adminApi.upload(list);
      onChange([...images, ...res.urls]);
      toast.success(t.saved);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : t.error);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const removeAt = (i: number) => {
    const url = images[i];
    onChange(images.filter((_, idx) => idx !== i));
    // Serverdan ham o'chiramiz (xato bo'lsa jim o'tkazamiz)
    adminApi.deleteUpload(url).catch(() => {});
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= images.length) return;
    const next = [...images];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      {label && <p className="mb-2 text-[13px] font-semibold text-ink-800">{label}</p>}

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {images.map((src, i) => (
          <div key={`${src}-${i}`} className="group relative aspect-square overflow-hidden rounded-xl border border-ink-200 bg-ink-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl(src)} alt="" className="h-full w-full object-cover" />

            {i === 0 && (
              <span className="absolute left-1 top-1 rounded bg-aqua-600 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-white">
                1
              </span>
            )}

            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/70 to-transparent p-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label="←"
                className="flex h-6 w-6 items-center justify-center rounded text-white disabled:opacity-30"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => removeAt(i)}
                aria-label={t.delete}
                className="flex h-6 w-6 items-center justify-center rounded bg-red-600/90 text-white"
              >
                ✕
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === images.length - 1}
                aria-label="→"
                className="flex h-6 w-6 items-center justify-center rounded text-white disabled:opacity-30"
              >
                →
              </button>
            </div>
          </div>
        ))}

        {images.length < max && (
          <button
            type="button"
            onClick={pick}
            disabled={uploading}
            className={cn(
              'flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-ink-300',
              'text-[11.5px] font-medium text-ink-500 transition-colors hover:border-aqua-400 hover:bg-aqua-50/50 disabled:opacity-60'
            )}
          >
            {uploading ? (
              <>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-aqua-600 border-t-transparent" />
                {t.uploading}
              </>
            ) : (
              <>
                <span className="text-xl" aria-hidden>📷</span>
                {t.uploadImage}
              </>
            )}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple={max > 1}
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  );
}
