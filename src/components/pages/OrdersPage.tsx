import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  LayoutGrid,
  List,
  MessageCircle,
  Plus,
  Printer,
  Search,
} from 'lucide-react';
import {
  ALL_STATUSES,
  ORDER_CATEGORIES,
  STATUS_META,
  WORKFLOW_STATUSES,
} from '../../constants';
import { exportOrdersToExcel } from '../../lib/export';
import { formatCurrency } from '../../lib/format';
import type { Order, OrderCategory, OrderStatus, PrintDocument } from '../../types';
import {
  EmptyState,
  StatusText,
  btnPrimary,
  btnSecondary,
  inputCls,
} from '../ui/Primitives';

export function OrdersPage({
  orders,
  canViewFinance = true,
  canCreateOrder = true,
  onNewOrder,
  onOpenOrder,
  onChangeStatus,
  onWhatsApp,
  onPrint,
  onPrintTable,
}: {
  orders: Order[];
  canViewFinance?: boolean;
  canCreateOrder?: boolean;
  onNewOrder: () => void;
  onOpenOrder: (order: Order) => void;
  onChangeStatus: (orderId: string, status: OrderStatus) => void;
  onWhatsApp: (order: Order) => void;
  onPrint: (type: 'invoice' | 'delivery_order', order: Order) => void;
  onPrintTable: (doc: PrintDocument) => void;
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && o.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.itemTitle.toLowerCase().includes(q) ||
        (o.deliveryOrderNumber || '').toLowerCase().includes(q)
      );
    });
  }, [orders, query, statusFilter, categoryFilter]);

  const handleExportExcel = () => {
    exportOrdersToExcel(filtered, canViewFinance);
  };

  const handleExportPdf = () => {
    const headers = ['رقم الطلب', 'العميل', 'الصنف', 'الكمية', 'الحالة', 'موعد التسليم'];
    if (canViewFinance) headers.push('الإجمالي', 'المتبقي');
    onPrintTable({
      type: 'table',
      title: 'تقرير الطلبات ومسار التنفيذ',
      subtitle: `${filtered.length} طلب`,
      headers,
      rows: filtered.map((o) => {
        const row = [o.orderNumber, o.customerName, o.itemTitle, String(o.qty), o.status, o.deliveryDate];
        if (canViewFinance) row.push(formatCurrency(o.total), formatCurrency(o.remaining));
        return row;
      }),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-[#f1f5f9]">
            الطلبات ومسار التنفيذ
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94a3b8] mt-0.5">
            {filtered.length} طلب من أصل {orders.length}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#162032] border border-transparent dark:border-[#1e293b]">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-[#0b0f17] text-slate-900 dark:text-[#f59e0b] shadow-sm'
                  : 'text-slate-600 dark:text-[#94a3b8]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>جدول</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                viewMode === 'board'
                  ? 'bg-white dark:bg-[#0b0f17] text-slate-900 dark:text-[#f59e0b] shadow-sm'
                  : 'text-slate-600 dark:text-[#94a3b8]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>مراحل</span>
            </button>
          </div>
          <button type="button" onClick={handleExportExcel} className={btnSecondary}>
            <FileSpreadsheet className="w-4 h-4 text-[#10b981]" />
            <span>Excel</span>
          </button>
          <button type="button" onClick={handleExportPdf} className={btnSecondary}>
            <FileText className="w-4 h-4 text-[#f59e0b]" />
            <span>PDF</span>
          </button>
          {canCreateOrder && (
            <button type="button" onClick={onNewOrder} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              <span>طلب جديد</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            className={`${inputCls} pr-9`}
            placeholder="بحث برقم الطلب، اسم العميل، الهاتف، الصنف..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className={inputCls}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">جميع الحالات</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>{STATUS_META[st].short}</option>
          ))}
        </select>
        <select
          className={inputCls}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as OrderCategory | 'all')}
        >
          <option value="all">جميع الأقسام</option>
          {ORDER_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="لا توجد طلبات مطابقة"
          description={canCreateOrder ? 'جرّب تغيير كلمات البحث أو الفلاتر، أو أضف طلباً جديداً للبدء.' : 'جرّب تغيير كلمات البحث أو الفلاتر.'}
          actionLabel={canCreateOrder ? 'تسجيل طلب جديد' : undefined}
          onAction={canCreateOrder ? onNewOrder : undefined}
        />
      ) : viewMode === 'table' ? (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead className="bg-slate-50 dark:bg-[#111827] text-xs text-slate-500 dark:text-[#94a3b8] border-b border-slate-200 dark:border-[#1e293b]">
              <tr>
                <th className="py-3.5 px-4 text-right font-bold">الطلب</th>
                <th className="py-3.5 px-4 text-right font-bold">العميل</th>
                <th className="py-3.5 px-4 text-right font-bold">الصنف والمواصفات</th>
                <th className="py-3.5 px-4 text-right font-bold">الحالة</th>
                <th className="py-3.5 px-4 text-right font-bold">التسليم</th>
                {canViewFinance && (
                  <th className="py-3.5 px-4 text-left font-bold">الإجمالي / المتبقي</th>
                )}
                <th className="py-3.5 px-4 text-center font-bold">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1e293b]">
              {filtered.map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-[#162032]/50 transition-colors"
                >
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onOpenOrder(order)}
                      className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                    >
                      {order.orderNumber}
                    </button>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {order.category}
                      {order.deliveryOrderNumber ? ` · ${order.deliveryOrderNumber}` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {order.customerName}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">{order.customerPhone}</div>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onOpenOrder(order)}
                      className="flex items-center gap-2.5 text-right cursor-pointer hover:text-amber-700 dark:hover:text-amber-400"
                    >
                      {(order.designImageUrl || order.finalDesignImageUrl) && (
                        <img
                          src={order.designImageUrl || order.finalDesignImageUrl}
                          alt={order.itemTitle}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      )}
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {order.itemTitle}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {[order.size, `${order.qty} قطعة`].filter(Boolean).join(' · ')}
                        </div>
                        {order.invoiceStage === 'design_draft' && (
                          <div className="text-[11px] font-bold text-amber-700 dark:text-amber-400 mt-0.5">
                            بانتظار التسعير وإصدار الفاتورة
                          </div>
                        )}
                      </div>
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    <StatusText status={order.status} />
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <div className="font-mono text-slate-700 dark:text-slate-300">{order.deliveryDate}</div>
                    <div className="text-slate-500">{order.deliveryTime}</div>
                  </td>
                  {canViewFinance && (
                    <td className="py-3 px-4 text-left tabular-nums">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {formatCurrency(order.total)}
                      </div>
                      <div
                        className={`text-[11px] font-semibold ${
                          order.remaining > 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {order.remaining > 0 ? `متبقي: ${formatCurrency(order.remaining)}` : 'خالص'}
                      </div>
                    </td>
                  )}
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => onWhatsApp(order)}
                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
                        title="إشعار واتساب"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onPrint('invoice', order)}
                        className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="طباعة فاتورة"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenOrder(order)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-md border border-slate-200 dark:border-slate-700 hover:border-amber-500 text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                      >
                        فتح
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {WORKFLOW_STATUSES.map((st) => {
            const list = filtered.filter((o) => o.status === st);
            const meta = STATUS_META[st];
            const nextIdx = meta.stepIndex + 1;
            const nextStage = nextIdx < WORKFLOW_STATUSES.length ? WORKFLOW_STATUSES[nextIdx] : null;
            return (
              <div
                key={st}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: meta.dotColor }}
                    />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {meta.short}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-500">{list.length}</span>
                </div>
                {list.length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-400">فارغ</div>
                ) : (
                  list.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-2"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenOrder(order)}
                        className="w-full text-right cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-400">
                            {order.orderNumber}
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono">{order.deliveryDate}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          {(order.designImageUrl || order.finalDesignImageUrl) && (
                            <img
                              src={order.designImageUrl || order.finalDesignImageUrl}
                              alt={order.itemTitle}
                              className="w-8 h-8 rounded object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                              {order.itemTitle}
                            </div>
                            <div className="text-xs text-slate-500 truncate">{order.customerName}</div>
                          </div>
                        </div>
                        {order.invoiceStage === 'design_draft' && (
                          <div className="text-[10px] font-bold text-amber-700 dark:text-amber-400 mt-1">
                            بانتظار التسعير والإصدار
                          </div>
                        )}
                      </button>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        {canViewFinance ? (
                          <span className="text-xs font-bold tabular-nums">{formatCurrency(order.total)}</span>
                        ) : (
                          <span className="text-[11px] text-slate-500 font-mono">{order.qty} قطعة</span>
                        )}
                        {nextStage && (
                          <button
                            type="button"
                            onClick={() => onChangeStatus(order.id, nextStage)}
                            className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap"
                          >
                            ← {STATUS_META[nextStage].short}
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
