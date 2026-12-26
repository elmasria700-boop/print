import React, { useMemo, useState } from 'react';
import { Copy, Download, MessageCircle } from 'lucide-react';
import { WHATSAPP_TEMPLATES } from '../constants';
import { buildWhatsAppLink, buildWhatsAppMessage } from '../lib/format';
import { renderWhatsAppCardDataUrl } from '../lib/whatsappCard';
import type { CompanySettings, Order, WhatsAppTemplateId } from '../types';
import { Modal, btnPrimary, btnSecondary } from './ui/Primitives';

export function WhatsAppModal({
  order,
  company,
  onClose,
  onToast,
}: {
  order: Order | null;
  company: CompanySettings;
  onClose: () => void;
  onToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const defaultTemplate: WhatsAppTemplateId = order
    ? order.isAccountClosed || order.deliveryOrderNumber
      ? 'closed_delivery'
      : order.status === 'مع المندوب'
      ? 'out_for_delivery'
      : order.status === 'طباعة'
      ? 'in_print'
      : order.status === 'تصميم'
      ? 'design_ready'
      : 'received'
    : 'received';

  const [template, setTemplate] = useState<WhatsAppTemplateId>(defaultTemplate);

  const cardDataUrl = useMemo(() => {
    if (!order) return '';
    return renderWhatsAppCardDataUrl(order, template, company);
  }, [order, template, company]);

  const message = useMemo(() => {
    if (!order) return '';
    return buildWhatsAppMessage(order, template, company.name, company.phone);
  }, [order, template, company]);

  const waUrl = order ? buildWhatsAppLink(order.customerPhone, message) : '#';

  const handleDownload = () => {
    if (!cardDataUrl || !order) return;
    const a = document.createElement('a');
    a.href = cardDataUrl;
    a.download = `whatsapp-${order.orderNumber}-${template}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onToast('تم تنزيل صورة الإشعار بنجاح', 'success');
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(message);
      onToast('تم نسخ نص رسالة واتساب', 'success');
    } catch {
      onToast('تعذر النسخ التلقائي — يمكنك نسخ النص يدوياً', 'error');
    }
  };

  return (
    <Modal
      open={!!order}
      title="إشعار واتساب المصور"
      subtitle={order ? `${order.orderNumber} · ${order.customerName} (${order.customerPhone})` : ''}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
    >
      {order && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                اختر قالب الإشعار
              </div>
              <div className="grid grid-cols-2 gap-2">
                {WHATSAPP_TEMPLATES.map((tpl) => {
                  const active = tpl.id === template;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplate(tpl.id)}
                      className={`px-3 py-2 text-xs font-semibold rounded-lg border text-right transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 dark:bg-amber-600 text-white border-slate-900 dark:border-amber-600'
                          : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                نص الرسالة المرفقة
              </div>
              <textarea
                readOnly
                value={message}
                rows={10}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs leading-relaxed text-slate-800 dark:text-slate-200 resize-none focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>فتح واتساب وإرسال للعميل</span>
              </a>
              <button type="button" onClick={handleDownload} className={btnPrimary}>
                <Download className="w-4 h-4" />
                <span>تحميل الصورة (PNG)</span>
              </button>
              <button type="button" onClick={handleCopyText} className={btnSecondary}>
                <Copy className="w-4 h-4" />
                <span>نسخ النص</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              ملاحظة: يتم توليد صورة الإشعار محلياً على جهازك دون أي خادم أو سحابة. نزّل الصورة وأرفقها داخل محادثة واتساب.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-3 flex items-center justify-center">
            {cardDataUrl ? (
              <img
                src={cardDataUrl}
                alt={`بطاقة إشعار الطلب ${order.orderNumber}`}
                className="w-full max-w-sm rounded-lg shadow-sm border border-slate-200 dark:border-slate-800"
              />
            ) : (
              <div className="py-16 text-xs text-slate-500">جاري تجهيز البطاقة...</div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
