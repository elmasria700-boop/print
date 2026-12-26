import React from 'react';
import { BellRing, ExternalLink, MessageSquareText, X } from 'lucide-react';
import type { InvoiceAlert } from '../types';

export function AlertPopupBanner({
  alert,
  onOpenOrder,
  onDismiss,
}: {
  alert: InvoiceAlert | null;
  onOpenOrder: (orderId: string) => void;
  onDismiss: () => void;
}) {
  if (!alert) return null;
  const isDirect = alert.kind === 'direct';
  const hasOrder = !!alert.orderId && !['DIRECT', 'SECURITY', 'REGISTRATION'].includes(alert.orderId);

  return (
    <div
      className={`fixed top-4 left-4 right-4 sm:right-auto sm:w-[26rem] z-[70] rounded-2xl bg-slate-900 text-white border shadow-2xl p-4 no-print ${
        isDirect ? 'border-sky-400/80' : 'border-amber-500/80'
      }`}
      dir="rtl"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 ${
            isDirect ? 'bg-sky-600' : 'bg-amber-600'
          }`}
        >
          {isDirect ? <MessageSquareText className="w-5 h-5" /> : <BellRing className="w-5 h-5" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className={`text-xs font-bold ${isDirect ? 'text-sky-400' : 'text-amber-400'}`}>
            {isDirect ? `رسالة مباشرة من ${alert.createdBy}` : `تنبيه فاتورة · ${alert.orderNumber}`}
          </div>
          <div className="text-sm font-extrabold mt-0.5 leading-snug">{alert.title}</div>
          <p className="text-xs text-slate-200 mt-1.5 leading-relaxed whitespace-pre-line">
            {alert.message}
          </p>
          <div className="text-[11px] text-slate-400 mt-1.5">
            {isDirect
              ? `${alert.actorRole || ''} · ${alert.createdAt}`
              : `${alert.customerName} · إلى مرحلة «${alert.toStatus}»`}
          </div>
          <div className="flex items-center gap-2 mt-3">
            {hasOrder && (
              <button
                type="button"
                onClick={() => {
                  onOpenOrder(alert.orderId);
                  onDismiss();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح الفاتورة</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                hasOrder
                  ? 'bg-white/10 hover:bg-white/20 text-white'
                  : 'bg-sky-600 hover:bg-sky-700 text-white'
              }`}
            >
              تم الاطلاع
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="text-slate-400 hover:text-white p-1 cursor-pointer"
          aria-label="إغلاق التنبيه"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
