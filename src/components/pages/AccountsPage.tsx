import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileCheck2, Printer } from 'lucide-react';
import { ACCOUNT_CLOSING_ROLES } from '../../constants';
import { formatCurrency } from '../../lib/format';
import type { Order, UserAccount } from '../../types';
import { EmptyState, StatCard, StatusText, btnSecondary } from '../ui/Primitives';

type AccTab = 'draft_pricing' | 'pending' | 'unpaid' | 'issued' | 'closed' | 'all';

export function AccountsPage({
  orders,
  activeUser,
  onOpenOrder,
  onIssueDeliveryOrder,
  onCloseAccount,
  onMoveToCredit,
  onPrint,
}: {
  orders: Order[];
  activeUser: UserAccount;
  onOpenOrder: (order: Order) => void;
  onIssueDeliveryOrder: (orderId: string) => void;
  onCloseAccount: (orderId: string, addRemainingToTreasury: boolean) => void;
  onMoveToCredit: (orderId: string) => void;
  onPrint: (type: 'invoice' | 'delivery_order', order: Order) => void;
}) {
  const [tab, setTab] = useState<AccTab>('draft_pricing');
  const canClose = ACCOUNT_CLOSING_ROLES.includes(activeUser.role);

  const nonCancelled = useMemo(() => orders.filter((o) => o.status !== 'ملغى'), [orders]);
  const draftPricing = nonCancelled.filter((o) => o.invoiceStage === 'design_draft');
  const pendingReview = nonCancelled.filter((o) => o.status === 'بانتظار الحسابات');
  const unpaidOrders = nonCancelled.filter((o) => o.remaining > 0 && !o.isAccountClosed);
  const issuedDO = nonCancelled.filter((o) => !!o.deliveryOrderNumber);
  const closedOrders = nonCancelled.filter((o) => o.isAccountClosed);

  const displayed =
    tab === 'draft_pricing'
      ? draftPricing
      : tab === 'pending'
      ? pendingReview
      : tab === 'unpaid'
      ? unpaidOrders
      : tab === 'issued'
      ? issuedDO
      : tab === 'closed'
      ? closedOrders
      : nonCancelled;

  const totalCollected = nonCancelled.reduce((s, o) => s + o.deposit, 0);
  const totalOutstanding = unpaidOrders.reduce((s, o) => s + o.remaining, 0);

  const tabs: { id: AccTab; label: string; count: number }[] = [
    { id: 'draft_pricing', label: 'بانتظار التسعير (نصف فاتورة)', count: draftPricing.length },
    { id: 'pending', label: 'بانتظار المراجعة', count: pendingReview.length },
    { id: 'unpaid', label: 'فواتير غير مسددة', count: unpaidOrders.length },
    { id: 'issued', label: 'أوامر تسليم صادرة', count: issuedDO.length },
    { id: 'closed', label: 'مقفولة ومسددة', count: closedOrders.length },
    { id: 'all', label: 'الكل', count: nonCancelled.length },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
          الحسابات وأوامر التسليم
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          إصدار أوامر التسليم التسلسلية، تقفيل الفواتير، وترحيل المتبقي للآجل أو الخزنة
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="بانتظار الحسابات" value={String(pendingReview.length)} tone="rose" />
        <StatCard label="إجمالي التحصيلات والعربون" value={formatCurrency(totalCollected)} tone="emerald" />
        <StatCard label="مستحقات متبقية" value={formatCurrency(totalOutstanding)} tone="amber" />
        <StatCard label="أوامر تسليم صادرة" value={String(issuedDO.length)} />
      </div>

      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 w-fit max-w-full">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {!canClose && (
        <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
          صلاحية إصدار أوامر التسليم وتقفيل الفواتير متاحة لدور «مدير عام» أو «محاسب» فقط. يمكنك تبديل الدور من صفحة «المستخدمين والأدوار».
        </div>
      )}

      {displayed.length === 0 ? (
        <EmptyState
          title="لا توجد فواتير في هذا القسم"
          description="عند انتقال الطلبات إلى مرحلة الحسابات أو وجود أرصدة متبقية ستظهر هنا مباشرة."
        />
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 text-right font-semibold">الطلب / أمر التسليم</th>
                <th className="py-3 px-4 text-right font-semibold">العميل</th>
                <th className="py-3 px-4 text-right font-semibold">الحالة</th>
                <th className="py-3 px-4 text-left font-semibold">الإجمالي</th>
                <th className="py-3 px-4 text-left font-semibold">المدفوع</th>
                <th className="py-3 px-4 text-left font-semibold">المتبقي</th>
                <th className="py-3 px-4 text-center font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayed.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onOpenOrder(order)}
                      className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      {order.orderNumber}
                    </button>
                    {order.deliveryOrderNumber && (
                      <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                        {order.deliveryOrderNumber}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold">{order.customerName}</div>
                    <div className="text-[11px] text-slate-500">{order.itemTitle}</div>
                  </td>
                  <td className="py-3 px-4"><StatusText status={order.status} /></td>
                  <td className="py-3 px-4 text-left font-bold tabular-nums">{formatCurrency(order.total)}</td>
                  <td className="py-3 px-4 text-left text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                    {formatCurrency(order.deposit)}
                  </td>
                  <td className="py-3 px-4 text-left font-bold tabular-nums">
                    <span className={order.remaining > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'}>
                      {order.remaining > 0 ? formatCurrency(order.remaining) : 'خالص'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1.5 flex-wrap">
                      {canClose && !order.deliveryOrderNumber && (
                        <button
                          type="button"
                          onClick={() => onIssueDeliveryOrder(order.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          <span>أمر تسليم</span>
                        </button>
                      )}
                      {canClose && !order.isAccountClosed && (
                        <button
                          type="button"
                          onClick={() => onCloseAccount(order.id, true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>تقفيل</span>
                        </button>
                      )}
                      {order.remaining > 0 && !order.isAccountClosed && (
                        <button
                          type="button"
                          onClick={() => onMoveToCredit(order.id)}
                          className={`${btnSecondary} py-1 px-2 text-xs`}
                        >
                          للآجل
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onPrint(order.deliveryOrderNumber ? 'delivery_order' : 'invoice', order)}
                        className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="طباعة"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
