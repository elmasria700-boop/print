import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  MessageCircle,
  Plus,
  Printer,
} from 'lucide-react';
import { STATUS_META, WORKFLOW_STATUSES } from '../../constants';
import { formatCurrency, formatDateAr, todayISO } from '../../lib/format';
import type { AppState, Order, PageId } from '../../types';
import { StatCard, StatusText, btnPrimary, btnSecondary } from '../ui/Primitives';

export function DashboardPage({
  state,
  canViewFinance = true,
  canCreateOrder = true,
  onNavigate,
  onNewOrder,
  onOpenOrder,
  onOpenWhatsApp,
  onPrint,
}: {
  state: AppState;
  canViewFinance?: boolean;
  canCreateOrder?: boolean;
  onNavigate: (page: PageId) => void;
  onNewOrder: () => void;
  onOpenOrder: (order: Order) => void;
  onOpenWhatsApp: (order: Order) => void;
  onPrint: (type: 'invoice' | 'delivery_order', order: Order) => void;
}) {
  const activeOrders = state.orders.filter((o) => o.status !== 'ملغى');
  const openOrders = activeOrders.filter((o) => o.status !== 'مقفول');
  const totalRevenue = activeOrders.reduce((s, o) => s + o.total, 0);
  const totalRemaining = activeOrders.reduce((s, o) => s + o.remaining, 0);
  const pendingAccounts = activeOrders.filter((o) => o.status === 'بانتظار الحسابات').length;
  const creditRemaining = state.creditLedger.reduce((s, c) => s + c.remaining, 0);
  const lowStockItems = state.inventory.filter((item) => item.remaining <= item.min);
  const today = todayISO();

  const upcomingDeliveries = [...openOrders]
    .sort((a, b) => `${a.deliveryDate} ${a.deliveryTime}`.localeCompare(`${b.deliveryDate} ${b.deliveryTime}`))
    .slice(0, 5);

  const stageCounts = WORKFLOW_STATUSES.map((st) => ({
    status: st,
    count: activeOrders.filter((o) => o.status === st).length,
    meta: STATUS_META[st],
  }));

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            مرحباً بك في {state.company.name}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            نظرة فورية على حركة الطلبات والتسليم — مزامنة سحابية لحظية ومحفوظة بأمان
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onNavigate('whatsapp_hub')} className={btnSecondary}>
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            <span>إدخال من واتساب</span>
          </button>
          {canCreateOrder && (
            <button type="button" onClick={onNewOrder} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              <span>طلب جديد</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      {canViewFinance ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            label="إجمالي المبيعات المسجلة"
            value={formatCurrency(totalRevenue)}
            sub={`${activeOrders.length} طلب نشط ومقفل`}
          />
          <StatCard
            label="رصيد الخزنة الحالي"
            value={formatCurrency(state.treasury.balance)}
            sub={`${state.treasury.transactions.length} حركة مالية`}
            tone="emerald"
          />
          <StatCard
            label="المتبقي عند العملاء"
            value={formatCurrency(totalRemaining)}
            sub={`${pendingAccounts} بانتظار الحسابات`}
            tone="rose"
          />
          <StatCard
            label="إجمالي الآجل والمندوبين"
            value={formatCurrency(creditRemaining)}
            sub={`${state.creditLedger.filter((c) => c.remaining > 0).length} حساب مفتوح`}
            tone="amber"
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            label="الطلبات المفتوحة حالياً"
            value={String(openOrders.length)}
            sub={`من أصل ${activeOrders.length} طلب`}
          />
          <StatCard
            label="قيد التصميم"
            value={String(activeOrders.filter((o) => o.status === 'تصميم').length)}
            sub="طلبات في مرحلة التصميم"
            tone="sky"
          />
          <StatCard
            label="جاري الطباعة"
            value={String(activeOrders.filter((o) => o.status === 'طباعة').length)}
            sub="قيد التنفيذ والتشطيب"
            tone="amber"
          />
          <StatCard
            label="تسليمات اليوم"
            value={String(openOrders.filter((o) => o.deliveryDate === today).length)}
            sub={`${openOrders.filter((o) => o.status === 'جاهز للشحن').length} جاهز للشحن`}
            tone="emerald"
          />
        </div>
      )}

      {/* Pipeline Stages Breakdown */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            توزيع الطلبات عبر مراحل التنفيذ
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>عرض الكل</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {stageCounts.map(({ status, count, meta }) => (
            <button
              key={status}
              type="button"
              onClick={() => onNavigate('orders')}
              className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-right hover:border-amber-500 transition-colors cursor-pointer bg-slate-50/50 dark:bg-slate-950/50"
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: meta.dotColor }}
                />
                <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                  {count}
                </span>
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-1.5 truncate">
                {meta.short}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Upcoming Deliveries + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
              الطلبات القادمة ومواعيد التسليم
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              الجدول الكامل
            </button>
          </div>
          {upcomingDeliveries.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">لا توجد طلبات مفتوحة حالياً</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingDeliveries.map((order) => {
                const isOverdue = order.deliveryDate < today;
                return (
                  <div
                    key={order.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenOrder(order)}
                      className="text-right flex-1 min-w-[200px] cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                          {order.orderNumber}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">·</span>
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {order.itemTitle}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                        <span>{order.customerName}</span>
                        <span>·</span>
                        <span className={isOverdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''}>
                          {isOverdue ? 'متأخر: ' : 'التسليم: '}
                          {formatDateAr(order.deliveryDate)} ({order.deliveryTime})
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-3 shrink-0">
                      <StatusText status={order.status} />
                      {canViewFinance && (
                        <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 hidden sm:inline">
                          {formatCurrency(order.total)}
                        </span>
                      )}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenWhatsApp(order)}
                          className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                          title="إشعار واتساب"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrint('invoice', order)}
                          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="طباعة فاتورة"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-4">
          {/* Low stock alerts */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>تنبيهات المخزون المنخفض</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('inventory')}
                className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                المخزون
              </button>
            </div>
            {lowStockItems.length === 0 ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                جميع الخامات متوفرة أعلى من الحد الأدنى.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {lowStockItems.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</div>
                      <div className="text-slate-500">الحد الأدنى: {item.min} {item.unit}</div>
                    </div>
                    <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums whitespace-nowrap">
                      {item.remaining} {item.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cloud Sync Quick Summary */}
          <div className="rounded-xl bg-slate-900 text-white p-5 space-y-3">
            <div className="text-sm font-bold">المزامنة السحابية الآمنة</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              تُحفظ بياناتك لحظياً عبر السحابة حسب صلاحيات كل دور. ويمكن تنزيل نسخة احتياطية بصيغة JSON عند الحاجة.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('backup')}
              className="w-full py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              إدارة المزامنة وإعدادات الطباعة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
