import React from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { ORDER_CATEGORIES } from '../../constants';
import { exportMultiSheetExcel } from '../../lib/export';
import { formatCurrency, todayISO } from '../../lib/format';
import type { AppState } from '../../types';
import { StatCard, btnPrimary, btnSecondary } from '../ui/Primitives';

export function ReportsPage({
  state,
  onPrintReport,
}: {
  state: AppState;
  onPrintReport: (periodLabel: string) => void;
}) {
  const activeOrders = state.orders.filter((o) => o.status !== 'ملغى');
  const totalSales = activeOrders.reduce((s, o) => s + o.total, 0);
  const totalCollected = activeOrders.reduce((s, o) => s + o.deposit, 0);
  const totalRemaining = activeOrders.reduce((s, o) => s + o.remaining, 0);
  const totalExpenses = state.expenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = totalSales - totalExpenses;
  const revPct = state.annualBudget.targetRevenue > 0
    ? Math.min(100, Math.round((totalSales / state.annualBudget.targetRevenue) * 100))
    : 0;
  const expPct = state.annualBudget.targetExpenseLimit > 0
    ? Math.min(100, Math.round((totalExpenses / state.annualBudget.targetExpenseLimit) * 100))
    : 0;

  const byCategory = ORDER_CATEGORIES.map((cat) => {
    const list = activeOrders.filter((o) => o.category === cat);
    const rev = list.reduce((s, o) => s + o.total, 0);
    return { cat, count: list.length, rev };
  });
  const maxCatRev = Math.max(1, ...byCategory.map((x) => x.rev));

  const byCourier = state.couriers.map((c) => {
    const assigned = activeOrders.filter((o) => o.courierId === c.id);
    return {
      name: c.name,
      count: assigned.length,
      pending: assigned.reduce((s, o) => s + o.remaining, 0),
      settled: c.settledCod,
    };
  });

  const handleExportExcel = () => {
    exportMultiSheetExcel(`almasrya-report-${todayISO()}.xlsx`, [
      {
        name: 'ملخص الأقسام',
        rows: byCategory.map((r) => ({
          القسم: r.cat,
          'عدد الطلبات': r.count,
          'إجمالي المبيعات': r.rev,
        })),
      },
      {
        name: 'أداء المندوبين',
        rows: byCourier.map((c) => ({
          المندوب: c.name,
          'عدد الطلبات': c.count,
          'مورد للخزنة': c.settled,
          'قيد التحصيل': c.pending,
        })),
      },
      {
        name: 'الطلبات النشطة',
        rows: activeOrders.map((o) => ({
          'رقم الطلب': o.orderNumber,
          العميل: o.customerName,
          الصنف: o.itemTitle,
          الحالة: o.status,
          الإجمالي: o.total,
          المدفوع: o.deposit,
          المتبقي: o.remaining,
        })),
      },
    ]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-[#f1f5f9]">
            التقارير الشاملة والميزانية
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94a3b8] mt-0.5">
            تحليل الأداء المالي، المبيعات حسب الأقسام، ومتابعة هدف الميزانية لعام {state.annualBudget.year}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleExportExcel} className={btnSecondary}>
            <FileSpreadsheet className="w-4 h-4 text-[#10b981]" />
            <span>تصدير Excel</span>
          </button>
          <button
            type="button"
            onClick={() => onPrintReport(`تقرير شامل حتى ${todayISO()}`)}
            className={btnPrimary}
          >
            <FileText className="w-4 h-4" />
            <span>تصدير PDF / طباعة</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="إجمالي المبيعات" value={formatCurrency(totalSales)} />
        <StatCard label="المحصل فعلياً" value={formatCurrency(totalCollected)} tone="emerald" />
        <StatCard label="المصروفات" value={formatCurrency(totalExpenses)} tone="rose" />
        <StatCard
          label="صافي الربح التقديري"
          value={formatCurrency(netProfit)}
          sub={`المتبقي بالخارج: ${formatCurrency(totalRemaining)}`}
          tone={netProfit >= 0 ? 'emerald' : 'rose'}
        />
      </div>

      {/* Annual Budget Progress */}
      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-[#f1f5f9]">
          تقدم الميزانية السنوية ({state.annualBudget.year})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-300">هدف المبيعات</span>
              <span className="font-mono tabular-nums">
                {formatCurrency(totalSales)} / {formatCurrency(state.annualBudget.targetRevenue)} ({revPct}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-emerald-600 rounded-full transition-all" style={{ width: `${revPct}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-300">سقف المصروفات</span>
              <span className="font-mono tabular-nums">
                {formatCurrency(totalExpenses)} / {formatCurrency(state.annualBudget.targetExpenseLimit)} ({expPct}%)
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-amber-600 rounded-full transition-all" style={{ width: `${expPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Category Bar Chart */}
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#f1f5f9]">المبيعات حسب القسم</h3>
          <div className="space-y-3">
            {byCategory.map((row) => (
              <div key={row.cat}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700 dark:text-[#94a3b8]">
                    {row.cat} ({row.count} طلب)
                  </span>
                  <span className="font-bold font-mono tabular-nums">{formatCurrency(row.rev)}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-[#162032] overflow-hidden">
                  <div
                    className="h-full bg-[#f59e0b] rounded-full"
                    style={{ width: `${Math.round((row.rev / maxCatRev) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Couriers summary */}
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#f1f5f9] mb-3">
            أداء المندوبين والتحصيل
          </h3>
          <table className="w-full text-xs">
            <thead className="text-slate-500 dark:text-[#94a3b8] border-b border-slate-200 dark:border-[#1e293b]">
              <tr>
                <th className="py-2 text-right font-semibold">المندوب</th>
                <th className="py-2 text-center font-semibold">الطلبات</th>
                <th className="py-2 text-left font-semibold">مورد للخزنة</th>
                <th className="py-2 text-left font-semibold">قيد التحصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {byCourier.map((r) => (
                <tr key={r.name}>
                  <td className="py-2.5 font-semibold">{r.name}</td>
                  <td className="py-2.5 text-center font-mono">{r.count}</td>
                  <td className="py-2.5 text-left text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                    {formatCurrency(r.settled)}
                  </td>
                  <td className="py-2.5 text-left text-rose-600 dark:text-rose-400 font-semibold tabular-nums">
                    {formatCurrency(r.pending)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
