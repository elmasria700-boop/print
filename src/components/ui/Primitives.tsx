import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { STATUS_META } from '../../constants';
import type { OrderStatus } from '../../types';

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  maxWidthClass = 'max-w-2xl',
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-5 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[92vh] flex flex-col rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] shadow-2xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-[#1e293b] shrink-0">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5 flex-1">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'تأكيد',
  danger = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onClose} maxWidthClass="max-w-md">
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">{message}</p>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          إلغاء
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`px-4 py-2 text-sm font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            danger ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'bg-[#f59e0b] hover:bg-[#d97706] text-slate-950'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-4 left-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none no-print">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-lg border shadow-lg text-sm font-medium bg-white dark:bg-[#162032] ${
            t.type === 'success'
              ? 'border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-[#10b981]'
              : t.type === 'error'
              ? 'border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-[#f43f5e]'
              : 'border-slate-200 dark:border-[#1e293b] text-slate-800 dark:text-[#f1f5f9]'
          }`}
        >
          {t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : t.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <Info className="w-4 h-4 shrink-0" />
          )}
          <span className="flex-1">{t.text}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            aria-label="إخفاء"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  tone = 'default',
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: 'default' | 'amber' | 'emerald' | 'rose' | 'sky';
}) {
  const toneClass =
    tone === 'amber'
      ? 'text-amber-700 dark:text-[#f59e0b]'
      : tone === 'emerald'
      ? 'text-emerald-700 dark:text-[#10b981]'
      : tone === 'rose'
      ? 'text-rose-700 dark:text-[#f43f5e]'
      : tone === 'sky'
      ? 'text-sky-700 dark:text-sky-400'
      : 'text-slate-900 dark:text-[#f1f5f9]';

  return (
    <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] p-5">
      <div className="text-xs font-semibold text-slate-500 dark:text-[#94a3b8]">{label}</div>
      <div className={`text-2xl sm:text-3xl font-black mt-1.5 font-mono tabular-nums tracking-tight ${toneClass}`}>
        {value}
      </div>
      {sub && (
        <div className="text-xs text-slate-500 dark:text-[#94a3b8] mt-1.5 truncate">{sub}</div>
      )}
    </div>
  );
}

export function StatusText({ status }: { status: OrderStatus }) {
  const meta = STATUS_META[status] || STATUS_META['استقبال'];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${meta.textClass}`}>
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
        aria-hidden="true"
      />
      {meta.short}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#1e293b] bg-white dark:bg-[#111827]/70 py-12 px-6 text-center">
      <h4 className="text-base font-bold text-slate-800 dark:text-[#f1f5f9]">{title}</h4>
      <p className="text-sm text-slate-500 dark:text-[#94a3b8] mt-1 max-w-md mx-auto">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-4 py-2 text-sm font-bold rounded-lg bg-[#f59e0b] hover:bg-[#d97706] text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export const inputCls =
  'w-full rounded-lg border border-slate-300 dark:border-[#1e293b] bg-white dark:bg-[#0b0f17] px-3 py-2 text-sm text-slate-900 dark:text-[#f1f5f9] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#f59e0b]/25 focus:border-[#f59e0b] transition-colors';

export const labelCls = 'block text-xs font-semibold text-slate-700 dark:text-[#94a3b8] mb-1.5';

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold rounded-lg bg-[#f59e0b] hover:bg-[#d97706] text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50';

export const btnSecondary =
  'inline-flex items-center justify-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-[#1e293b] bg-white dark:bg-[#162032] text-slate-700 dark:text-[#f1f5f9] hover:bg-slate-50 dark:hover:border-[#f59e0b]/40 dark:hover:text-[#f59e0b] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50';
