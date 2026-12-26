import React, { useState } from 'react';
import { Download, MonitorSmartphone, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome !== 'unavailable') return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="تثبيت تطبيق المصرية على الجهاز"
        className={
          className ||
          `inline-flex items-center justify-center gap-1.5 rounded-[7px] border border-amber-300/80 dark:border-[#f59e0b]/40 bg-amber-50 dark:bg-[#f59e0b]/10 text-amber-800 dark:text-[#f59e0b] hover:bg-amber-100 dark:hover:bg-[#f59e0b]/20 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            compact ? 'p-2' : 'px-3 py-2'
          }`
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        {!compact && <span className="hidden sm:inline">تثبيت التطبيق</span>}
      </button>

      {guideOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          dir="rtl"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/app-logo.jpg"
                  alt="المصرية"
                  className="w-12 h-12 rounded-xl object-cover border border-[#f59e0b]/40 shrink-0"
                />
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-[#f1f5f9]">
                    تثبيت تطبيق المصرية
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#94a3b8]">
                    يعمل كتطبيق مستقل على الهاتف والكمبيوتر
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-[#f1f5f9] cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2.5 rounded-xl bg-slate-50 dark:bg-[#0b0f17] border border-slate-200 dark:border-[#1e293b] p-3.5 text-xs text-slate-700 dark:text-[#f1f5f9] leading-relaxed">
                <div className="flex items-center gap-2 font-bold text-[#f59e0b]">
                  <Smartphone className="w-4 h-4" />
                  <span>على iPhone / iPad (Safari):</span>
                </div>
                <p>
                  1. اضغط على أيقونة <strong className="inline-flex items-center gap-1"><Share className="w-3.5 h-3.5" /> المشاركة (Share)</strong> أسفل المتصفح.
                </p>
                <p>
                  2. اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 rounded-xl bg-slate-50 dark:bg-[#0b0f17] border border-slate-200 dark:border-[#1e293b] p-3.5 text-xs text-slate-700 dark:text-[#f1f5f9] leading-relaxed">
                <div className="flex items-center gap-2 font-bold text-[#f59e0b]">
                  <MonitorSmartphone className="w-4 h-4" />
                  <span>على Android / Chrome / Edge:</span>
                </div>
                <p>
                  1. افتح التطبيق في تبويب متصفح مستقل (إذا كان داخل نافذة معاينة، افتحه من الرابط المباشر).
                </p>
                <p>
                  2. من قائمة المتصفح (<strong>⋮</strong>) اختر <strong>تثبيت التطبيق (Install App)</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="w-full py-2.5 rounded-lg bg-[#f59e0b] hover:bg-[#d97706] text-slate-950 text-xs font-bold cursor-pointer transition-colors"
            >
              حسناً
            </button>
          </div>
        </div>
      )}
    </>
  );
}
