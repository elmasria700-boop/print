import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Trash2, Upload, X, ZoomIn } from 'lucide-react';
import { inputCls, labelCls } from './Primitives';

export async function compressImageToDataUrl(
  file: File,
  maxSide = 640,
  maxChars = 155000
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('يرجى اختيار ملف صورة صالح');
  }
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('تعذر تحميل الصورة'));
    el.src = rawUrl;
  });

  const scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1));
  let width = Math.max(1, Math.round(img.width * scale));
  let height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('المتصفح لا يدعم ضغط الصور');

  for (const quality of [0.76, 0.62, 0.48, 0.35]) {
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const out = canvas.toDataURL('image/jpeg', quality);
    if (out.length <= maxChars) return out;
    width = Math.max(160, Math.round(width * 0.78));
    height = Math.max(160, Math.round(height * 0.78));
  }

  throw new Error('حجم الصورة كبير جداً، يرجى اختيار صورة أصغر');
}

export function ImageLightbox({
  src,
  title,
  onClose,
}: {
  src: string | null;
  title?: string;
  onClose: () => void;
}) {
  if (!src) return null;
  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm no-print"
      onClick={onClose}
      dir="rtl"
    >
      <div
        className="relative max-w-3xl w-full bg-slate-900 rounded-2xl border border-slate-700 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 text-white">
          <div className="text-sm font-bold truncate">{title || 'معاينة الصورة'}</div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="إغلاق المعاينة"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 flex items-center justify-center bg-slate-950 max-h-[80vh] overflow-auto">
          <img
            src={src}
            alt={title || 'معاينة'}
            className="max-h-[72vh] w-auto object-contain rounded-lg"
          />
        </div>
      </div>
    </div>
  );
}

export function ImagePickerField({
  label,
  value,
  onChange,
  hint,
  required = false,
  compact = false,
  onPreview,
}: {
  label: string;
  value?: string;
  onChange: (next: string) => void;
  hint?: string;
  required?: boolean;
  compact?: boolean;
  onPreview?: (url: string, title: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      onChange(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر رفع الصورة');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className={labelCls}>
        {label} {required && <span className="text-rose-600">*</span>}
      </label>
      <div className={`flex ${compact ? 'items-center' : 'flex-wrap sm:flex-nowrap items-start'} gap-2.5`}>
        {value ? (
          <div className="relative group shrink-0">
            <img
              src={value}
              alt={label}
              onClick={() => onPreview?.(value, label)}
              className={`${compact ? 'w-12 h-12' : 'w-16 h-16'} rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-white ${
                onPreview ? 'cursor-zoom-in' : ''
              }`}
            />
            {onPreview && (
              <button
                type="button"
                onClick={() => onPreview(value, label)}
                className="absolute bottom-0.5 right-0.5 p-1 rounded bg-slate-900/75 text-white opacity-90 hover:opacity-100 cursor-pointer"
                title="تكبير الصورة"
              >
                <ZoomIn className="w-3 h-3" />
              </button>
            )}
          </div>
        ) : (
          <div
            className={`${compact ? 'w-12 h-12' : 'w-16 h-16'} shrink-0 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-400`}
          >
            <ImageIcon className="w-5 h-5" />
          </div>
        )}

        <div className="flex-1 min-w-[160px] space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{busy ? 'جاري الضغط...' : value ? 'تغيير الصورة' : 'رفع صورة'}</span>
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف</span>
              </button>
            )}
          </div>
          {!compact && (
            <input
              type="url"
              className={`${inputCls} py-1.5 text-xs`}
              value={value?.startsWith('data:') ? '' : value || ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder={value?.startsWith('data:') ? 'تم رفع صورة محلياً ومضغوطة' : 'أو الصق رابط صورة مباشر (https://...)'}
              dir="ltr"
            />
          )}
          {hint && <p className="text-[11px] text-slate-500">{hint}</p>}
          {error && <p className="text-[11px] font-semibold text-rose-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
