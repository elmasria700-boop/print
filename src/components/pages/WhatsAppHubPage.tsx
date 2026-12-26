import React, { useState } from 'react';
import { MessageCircle, Sparkles, UserPlus } from 'lucide-react';
import {
  type ParsedWhatsAppOrder,
  formatCurrency,
  parseWhatsAppOrderText,
} from '../../lib/format';
import type { Order } from '../../types';
import type { OrderDraft } from '../OrderFormModal';
import { btnPrimary, btnSecondary, inputCls } from '../ui/Primitives';

const SAMPLE_MSG = `الاسم: محمد طارق
الهاتف: 01099887766
الطلب: بنر إعلاني خارجي
المقاس: 2×3 متر
الكمية: 2
السعر: 450
العربون: 300
العنوان: المنصورة - شارع جيهان
موعد التسليم: 2026-12-30
ملاحظات: تخريم حلقات من الجوانب الأربعة`;

export function WhatsAppHubPage({
  orders,
  canViewFinance = true,
  canCreateOrder = true,
  onCreateFromParsed,
  onOpenWhatsApp,
}: {
  orders: Order[];
  canViewFinance?: boolean;
  canCreateOrder?: boolean;
  onCreateFromParsed: (prefill: Partial<OrderDraft>) => void;
  onOpenWhatsApp: (order: Order) => void;
}) {
  const [rawText, setRawText] = useState('');
  const [parsed, setParsed] = useState<ParsedWhatsAppOrder | null>(null);

  const handleExtract = () => {
    if (!rawText.trim()) return;
    setParsed(parseWhatsAppOrderText(rawText));
  };

  const handleSendToForm = () => {
    if (!parsed) return;
    onCreateFromParsed({
      customerName: parsed.customerName,
      customerPhone: parsed.customerPhone,
      customerAddress: parsed.customerAddress,
      shippingAddress: parsed.customerAddress,
      itemTitle: parsed.itemTitle,
      category: parsed.category,
      size: parsed.size,
      material: parsed.material,
      qty: parsed.qty,
      unitPrice: parsed.unitPrice,
      deposit: parsed.deposit,
      deliveryDate: parsed.deliveryDate,
      designNotes: parsed.notes,
      orderChannel: 'واتساب',
      shippingMethod: parsed.customerAddress ? 'توصيل داخلي' : 'استلام من المقر',
    });
  };

  const recentOrders = orders.filter((o) => o.status !== 'ملغى').slice(0, 6);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
          واتساب لإدخال الطلبات والإشعارات
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          الصق رسالة العميل من واتساب لاستخراج بيانات الطلب تلقائياً محلياً دون أي خوادم خارجية
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              1. الصق نص رسالة العميل
            </h3>
            <button
              type="button"
              onClick={() => {
                setRawText(SAMPLE_MSG);
                setParsed(parseWhatsAppOrderText(SAMPLE_MSG));
              }}
              className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              تعبئة مثال تجريبي
            </button>
          </div>
          <textarea
            rows={10}
            className={`${inputCls} leading-relaxed`}
            placeholder="الصق رسالة واتساب هنا (الاسم، رقم الهاتف، الصنف، المقاس، الكمية، العربون، العنوان...)"
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleExtract} className={btnPrimary}>
              <Sparkles className="w-4 h-4" />
              <span>استخراج بيانات الطلب</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRawText('');
                setParsed(null);
              }}
              className={btnSecondary}
            >
              مسح
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            2. مراجعة البيانات المستخرجة
          </h3>
          {!parsed ? (
            <div className="py-16 text-center text-sm text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
              اضغط على «استخراج بيانات الطلب» لمعاينة التفاصيل المستخرجة
            </div>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-slate-950 rounded-lg p-3.5 border border-slate-200 dark:border-slate-800">
                <div><span className="text-xs text-slate-500 block">اسم العميل</span><strong>{parsed.customerName || '—'}</strong></div>
                <div><span className="text-xs text-slate-500 block">الهاتف</span><strong className="font-mono">{parsed.customerPhone || '—'}</strong></div>
                <div><span className="text-xs text-slate-500 block">القسم</span><strong>{parsed.category}</strong></div>
                <div><span className="text-xs text-slate-500 block">الصنف</span><strong>{parsed.itemTitle}</strong></div>
                <div><span className="text-xs text-slate-500 block">المقاس</span><strong>{parsed.size || '—'}</strong></div>
                <div>
                  <span className="text-xs text-slate-500 block">{canViewFinance ? 'الكمية × السعر' : 'الكمية'}</span>
                  <strong className="tabular-nums">
                    {canViewFinance ? `${parsed.qty} × ${formatCurrency(parsed.unitPrice)}` : `${parsed.qty} قطعة`}
                  </strong>
                </div>
                {canViewFinance && (
                  <div><span className="text-xs text-slate-500 block">العربون</span><strong className="text-emerald-600 tabular-nums">{formatCurrency(parsed.deposit)}</strong></div>
                )}
                <div><span className="text-xs text-slate-500 block">موعد التسليم</span><strong className="font-mono">{parsed.deliveryDate}</strong></div>
                <div className="col-span-2"><span className="text-xs text-slate-500 block">العنوان</span><strong>{parsed.customerAddress || '—'}</strong></div>
              </div>
              {canCreateOrder ? (
                <button type="button" onClick={handleSendToForm} className={`${btnPrimary} w-full`}>
                  <UserPlus className="w-4 h-4" />
                  <span>فتح نموذج الطلب للمراجعة والحفظ</span>
                </button>
              ) : (
                <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                  إضافة الطلبات الجديدة متاحة فقط للمدير العام والاستقبال والمصمم.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick WhatsApp Card Sender */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3">
          إرسال إشعارات واتساب مصورة سريعة للطلبات الأخيرة
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {recentOrders.map((order) => (
            <div
              key={order.id}
              className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400">
                  {order.orderNumber}
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {order.customerName}
                </div>
                <div className="text-xs text-slate-500 truncate">{order.itemTitle}</div>
              </div>
              <button
                type="button"
                onClick={() => onOpenWhatsApp(order)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>بطاقة</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
