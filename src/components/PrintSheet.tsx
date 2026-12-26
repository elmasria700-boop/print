import React from 'react';
import { describePaperSize, getEffectivePrintSettings } from '../lib/printer';
import { formatCurrency } from '../lib/format';
import type { AppState, PrintDocument, PrinterSettings } from '../types';

export function PrintSheet({
  doc,
  state,
  printerSettings,
  hidePrices = false,
}: {
  doc: PrintDocument | null;
  state: AppState;
  printerSettings: PrinterSettings;
  hidePrices?: boolean;
}) {
  if (!doc) return <div id="print-root" />;

  const effective = getEffectivePrintSettings(printerSettings, doc.type);
  const paper = describePaperSize(effective);
  const copies = Math.max(1, Math.min(10, effective.copies || 1));
  const company = state.company;

  const renderCopy = (copyIndex: number) => {
    if (doc.type === 'report') {
      if (hidePrices) {
        return (
          <div key={copyIndex} className="print-sheet-page p-6 text-slate-900 bg-white text-center text-sm" dir="rtl">
            البيانات والتقارير المالية متاحة للمدير العام والمحاسب فقط.
          </div>
        );
      }
      const activeOrders = state.orders.filter((o) => o.status !== 'ملغى');
      const totalRev = activeOrders.reduce((s, o) => s + o.total, 0);
      const totalCollected = activeOrders.reduce((s, o) => s + o.deposit, 0);
      const totalRem = activeOrders.reduce((s, o) => s + o.remaining, 0);
      const totalExp = state.expenses.reduce((s, e) => s + e.amount, 0);
      const netProfit = totalRev - totalExp;

      return (
        <div key={copyIndex} className="print-sheet-page p-6 text-slate-900 bg-white" dir="rtl">
          {effective.showHeader && (
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4 mb-5">
              <div>
                <h1 className="text-2xl font-extrabold">{company.name}</h1>
                <p className="text-xs text-slate-600 mt-1">{company.address} · هاتف: {company.phone}</p>
              </div>
              <div className="text-left">
                <div className="text-lg font-bold">التقرير المالي الشامل</div>
                <div className="text-xs text-slate-600 mt-1">{doc.periodLabel}</div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-4 gap-3 mb-6">
            <div className="border border-slate-300 rounded p-3">
              <div className="text-[11px] text-slate-500">إجمالي المبيعات</div>
              <div className="text-base font-bold mt-1">{formatCurrency(totalRev)}</div>
            </div>
            <div className="border border-slate-300 rounded p-3">
              <div className="text-[11px] text-slate-500">المحصل / العربون</div>
              <div className="text-base font-bold mt-1">{formatCurrency(totalCollected)}</div>
            </div>
            <div className="border border-slate-300 rounded p-3">
              <div className="text-[11px] text-slate-500">المصروفات</div>
              <div className="text-base font-bold mt-1">{formatCurrency(totalExp)}</div>
            </div>
            <div className="border border-slate-300 rounded p-3">
              <div className="text-[11px] text-slate-500">صافي الربح التقديري</div>
              <div className="text-base font-bold mt-1">{formatCurrency(netProfit)}</div>
            </div>
          </div>

          <h2 className="text-sm font-bold mb-2">ملخص الطلبات النشطة ({activeOrders.length})</h2>
          <table className="w-full text-xs border-collapse mb-6">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 p-2 text-right">رقم الطلب</th>
                <th className="border border-slate-300 p-2 text-right">العميل</th>
                <th className="border border-slate-300 p-2 text-right">الصنف</th>
                <th className="border border-slate-300 p-2 text-right">الحالة</th>
                <th className="border border-slate-300 p-2 text-left">الإجمالي</th>
                <th className="border border-slate-300 p-2 text-left">المتبقي</th>
              </tr>
            </thead>
            <tbody>
              {activeOrders.map((o) => (
                <tr key={o.id}>
                  <td className="border border-slate-300 p-2 font-mono">{o.orderNumber}</td>
                  <td className="border border-slate-300 p-2">{o.customerName}</td>
                  <td className="border border-slate-300 p-2">{o.itemTitle}</td>
                  <td className="border border-slate-300 p-2">{o.status}</td>
                  <td className="border border-slate-300 p-2 text-left">{formatCurrency(o.total)}</td>
                  <td className="border border-slate-300 p-2 text-left">{formatCurrency(o.remaining)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex items-center justify-between text-xs border-t border-slate-300 pt-3">
            <span>إجمالي المتبقي عند العملاء: <strong>{formatCurrency(totalRem)}</strong></span>
            <span>رصيد الخزنة الحالي: <strong>{formatCurrency(state.treasury.balance)}</strong></span>
          </div>

          {effective.showFooter && (
            <p className="text-[11px] text-slate-500 text-center mt-6 border-t border-slate-200 pt-3">
              {company.invoiceFooter}
            </p>
          )}
        </div>
      );
    }

    if (doc.type === 'table') {
      return (
        <div key={copyIndex} className="print-sheet-page p-6 text-slate-900 bg-white" dir="rtl">
          {effective.showHeader && (
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4 mb-5">
              <div>
                <h1 className="text-xl font-extrabold">{company.name}</h1>
                <p className="text-xs text-slate-600 mt-0.5">{company.address} · هاتف: {company.phone}</p>
              </div>
              <div className="text-left">
                <div className="text-lg font-bold">{doc.title}</div>
                {doc.subtitle && <div className="text-xs text-slate-600 mt-0.5">{doc.subtitle}</div>}
              </div>
            </div>
          )}
          <table className="w-full text-xs border-collapse mb-6">
            <thead>
              <tr className="bg-slate-100">
                {doc.headers.map((h) => (
                  <th key={h} className="border border-slate-300 p-2 text-right font-bold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {doc.rows.length === 0 ? (
                <tr>
                  <td colSpan={doc.headers.length} className="border border-slate-300 p-4 text-center text-slate-500">
                    لا توجد بيانات
                  </td>
                </tr>
              ) : (
                doc.rows.map((row, idx) => (
                  <tr key={idx}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="border border-slate-300 p-2">{cell}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {effective.showFooter && (
            <p className="text-[11px] text-slate-500 text-center mt-6 border-t border-slate-200 pt-3">
              {company.invoiceFooter}
            </p>
          )}
        </div>
      );
    }

    const order = doc.order;
    const isDO = doc.type === 'delivery_order';
    const courier = state.couriers.find((c) => c.id === order.courierId);
    const title = isDO ? 'أمر تسليم رسمي' : `فاتورة / إيصال ${order.category}`;
    const docNum = isDO ? order.deliveryOrderNumber || `DO-${order.orderNumber}` : order.orderNumber;

    if (paper.isThermal) {
      return (
        <div
          key={copyIndex}
          className="print-sheet-page bg-white text-slate-900 p-2 text-[11px] leading-snug"
          style={{ width: `${paper.widthMm}mm`, margin: '0 auto' }}
          dir="rtl"
        >
          {effective.showHeader && (
            <div className="text-center border-b border-dashed border-slate-900 pb-2 mb-2">
              <div className="font-extrabold text-sm">{company.name}</div>
              <div className="text-[10px]">{company.address}</div>
              <div className="text-[10px] font-mono">{company.phone}</div>
              <div className="font-bold mt-1">{title}</div>
              <div className="font-mono font-bold">#{docNum}</div>
            </div>
          )}

          <div className="space-y-1 border-b border-dashed border-slate-900 pb-2 mb-2">
            <div className="flex justify-between"><span>العميل:</span><strong>{order.customerName}</strong></div>
            <div className="flex justify-between"><span>الهاتف:</span><span className="font-mono">{order.customerPhone}</span></div>
            <div className="flex justify-between"><span>الطلب:</span><span className="font-mono">{order.orderNumber}</span></div>
            <div className="flex justify-between"><span>التسليم:</span><span>{order.deliveryDate} {order.deliveryTime}</span></div>
          </div>

          <div className="border-b border-dashed border-slate-900 pb-2 mb-2">
            {(order.designImageUrl || order.finalDesignImageUrl) && (
              <div className="flex justify-center mb-1.5">
                <img
                  src={order.finalDesignImageUrl || order.designImageUrl}
                  alt="صورة التصميم"
                  className="w-16 h-16 object-cover rounded border border-slate-400"
                />
              </div>
            )}
            <div className="font-bold">{order.itemTitle}</div>
            <div className="text-[10px] text-slate-700">
              {[order.size, order.material, order.finish].filter(Boolean).join(' · ')}
            </div>
            {hidePrices ? (
              <div className="flex justify-between mt-1">
                <span>الكمية:</span>
                <strong>{order.qty}</strong>
              </div>
            ) : (
              <>
                <div className="flex justify-between mt-1">
                  <span>{order.qty} × {formatCurrency(order.unitPrice)}</span>
                  <strong>{formatCurrency(order.subtotal)}</strong>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between"><span>خصم:</span><span>-{formatCurrency(order.discount)}</span></div>
                )}
                {order.shippingFee > 0 && (
                  <div className="flex justify-between"><span>شحن:</span><span>{formatCurrency(order.shippingFee)}</span></div>
                )}
              </>
            )}
          </div>

          {!hidePrices && (
            <div className="space-y-1 font-bold border-b border-dashed border-slate-900 pb-2 mb-2">
              <div className="flex justify-between text-xs"><span>الإجمالي:</span><span>{formatCurrency(order.total)}</span></div>
              <div className="flex justify-between"><span>المدفوع:</span><span>{formatCurrency(order.deposit)}</span></div>
              <div className="flex justify-between"><span>المتبقي:</span><span>{order.remaining > 0 ? formatCurrency(order.remaining) : 'خالص'}</span></div>
            </div>
          )}

          {effective.showFooter && (
            <div className="text-center text-[10px] pt-1">{company.invoiceFooter}</div>
          )}
        </div>
      );
    }

    return (
      <div key={copyIndex} className="print-sheet-page p-6 text-slate-900 bg-white" dir="rtl">
        {effective.showHeader && (
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4 mb-5">
            <div className="flex items-center gap-3">
              {effective.showLogo && (
                <img
                  src="/app-logo.jpg"
                  alt={company.name}
                  className="w-12 h-12 rounded-lg object-cover border border-amber-500/50 shrink-0"
                />
              )}
              <div>
                <h1 className="text-xl font-extrabold">{company.name}</h1>
                <p className="text-xs text-slate-600">{company.tagline}</p>
                <p className="text-xs text-slate-600 mt-0.5">{company.address} · هاتف: {company.phone}</p>
              </div>
            </div>
            <div className="text-left">
              <div className="text-lg font-extrabold text-slate-900">{title}</div>
              <div className="font-mono text-sm font-bold text-amber-700 mt-1">{docNum}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {isDO ? order.deliveryOrderIssuedAt || order.closedAt || order.deliveryDate : `${order.createdAt} ${order.createdTime}`}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 mb-5 text-xs">
          <div className="border border-slate-300 rounded-lg p-3 space-y-1">
            <div className="font-bold text-slate-800 border-b border-slate-200 pb-1 mb-1">بيانات العميل</div>
            <div><strong>الاسم:</strong> {order.customerName}</div>
            <div><strong>الهاتف:</strong> <span className="font-mono">{order.customerPhone}</span></div>
            <div><strong>العنوان:</strong> {order.shippingAddress || order.customerAddress || '—'}</div>
          </div>
          <div className="border border-slate-300 rounded-lg p-3 space-y-1">
            <div className="font-bold text-slate-800 border-b border-slate-200 pb-1 mb-1">تفاصيل الطلب والتسليم</div>
            <div><strong>رقم الطلب:</strong> <span className="font-mono">{order.orderNumber}</span></div>
            <div><strong>طريقة التسليم:</strong> {order.shippingMethod} {courier ? `(${courier.name})` : ''}</div>
            <div><strong>موعد التسليم:</strong> {order.deliveryDate} الساعة {order.deliveryTime}</div>
            <div><strong>الحالة:</strong> {order.status}</div>
          </div>
        </div>

        <table className="w-full text-xs border-collapse mb-5">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 p-2.5 text-right">الصنف والمواصفات</th>
              <th className="border border-slate-300 p-2.5 text-center">المقاس</th>
              <th className="border border-slate-300 p-2.5 text-center">الكمية</th>
              {!hidePrices && (
                <>
                  <th className="border border-slate-300 p-2.5 text-center">سعر الوحدة</th>
                  <th className="border border-slate-300 p-2.5 text-left">الإجمالي</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-300 p-3">
                <div className="flex items-center gap-2.5">
                  {(order.designImageUrl || order.finalDesignImageUrl) && (
                    <img
                      src={order.designImageUrl || order.finalDesignImageUrl}
                      alt="أيقونة التصميم"
                      className="w-12 h-12 rounded object-cover border border-slate-300 shrink-0"
                    />
                  )}
                  <div>
                    <div className="font-bold">{order.itemTitle}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {[order.material, order.finish, order.pressName ? `مطبعة: ${order.pressName}` : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                </div>
              </td>
              <td className="border border-slate-300 p-3 text-center">{order.size || '—'}</td>
              <td className="border border-slate-300 p-3 text-center font-mono">{order.qty}</td>
              {!hidePrices && (
                <>
                  <td className="border border-slate-300 p-3 text-center">{formatCurrency(order.unitPrice)}</td>
                  <td className="border border-slate-300 p-3 text-left font-bold">{formatCurrency(order.subtotal)}</td>
                </>
              )}
            </tr>
          </tbody>
        </table>

        {!hidePrices && (
          <div className="flex justify-end mb-6">
            <div className="w-72 border border-slate-300 rounded-lg overflow-hidden text-xs">
              <div className="flex justify-between px-3 py-2 border-b border-slate-200">
                <span>المجموع الفرعي</span>
                <span className="font-semibold">{formatCurrency(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between px-3 py-2 border-b border-slate-200">
                  <span>الخصم</span>
                  <span className="font-semibold">-{formatCurrency(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between px-3 py-2 border-b border-slate-200">
                <span>رسوم الشحن والتوصيل</span>
                <span className="font-semibold">{formatCurrency(order.shippingFee)}</span>
              </div>
              <div className="flex justify-between px-3 py-2 bg-slate-100 font-extrabold text-sm">
                <span>الإجمالي النهائي</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
              <div className="flex justify-between px-3 py-2 border-t border-slate-200 text-emerald-700 font-bold">
                <span>المدفوع / العربون</span>
                <span>{formatCurrency(order.deposit)}</span>
              </div>
              <div className="flex justify-between px-3 py-2 border-t border-slate-200 font-extrabold">
                <span>المتبقي</span>
                <span className={order.remaining > 0 ? 'text-rose-700' : 'text-emerald-700'}>
                  {order.remaining > 0 ? formatCurrency(order.remaining) : 'خالص ومقفول'}
                </span>
              </div>
            </div>
          </div>
        )}

        {(order.designNotes || order.deliveryNotes) && (
          <div className="text-xs border border-slate-200 bg-slate-50 rounded-lg p-3 mb-6">
            {order.designNotes && <div><strong>ملاحظات التصميم:</strong> {order.designNotes}</div>}
            {order.deliveryNotes && <div className="mt-1"><strong>ملاحظات التسليم:</strong> {order.deliveryNotes}</div>}
          </div>
        )}

        {effective.showSignatures && (
          <div className="grid grid-cols-3 gap-6 text-center text-xs mt-10 pt-4">
            <div>
              <div className="border-t border-slate-400 pt-2 font-semibold">توقيع المستلم / العميل</div>
            </div>
            <div>
              <div className="border-t border-slate-400 pt-2 font-semibold">المندوب / التسليم</div>
            </div>
            <div>
              <div className="border-t border-slate-400 pt-2 font-semibold">الحسابات / الإدارة</div>
            </div>
          </div>
        )}

        {effective.showFooter && (
          <p className="text-[11px] text-slate-500 text-center mt-8 border-t border-slate-200 pt-3">
            {company.invoiceFooter}
          </p>
        )}
      </div>
    );
  };

  return (
    <div id="print-root">
      {Array.from({ length: copies }, (_, idx) => renderCopy(idx))}
    </div>
  );
}
