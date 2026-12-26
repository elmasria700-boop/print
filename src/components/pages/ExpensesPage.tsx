import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, Plus, Trash2 } from 'lucide-react';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../../constants';
import { exportExpensesToExcel } from '../../lib/export';
import { formatCurrency, todayISO } from '../../lib/format';
import type { Expense, ExpenseCategory, PaymentMethod, PrintDocument } from '../../types';
import {
  EmptyState,
  Modal,
  StatCard,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from '../ui/Primitives';

export function ExpensesPage({
  expenses,
  onAddExpense,
  onDeleteExpense,
  onPrintTable,
}: {
  expenses: Expense[];
  onAddExpense: (data: {
    type: string;
    category: ExpenseCategory;
    amount: number;
    date: string;
    paymentMethod: PaymentMethod;
    notes: string;
    deductFromTreasury: boolean;
  }) => void;
  onDeleteExpense: (expense: Expense) => void;
  onPrintTable: (doc: PrintDocument) => void;
}) {
  const [catFilter, setCatFilter] = useState<string>('all');
  const [open, setOpen] = useState(false);

  const [type, setType] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('تشغيل');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('نقدي');
  const [notes, setNotes] = useState('');
  const [deductFromTreasury, setDeductFromTreasury] = useState(true);

  const filtered = useMemo(() => {
    return expenses
      .filter((e) => (catFilter === 'all' ? true : e.category === catFilter))
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  }, [expenses, catFilter]);

  const totalAmount = filtered.reduce((s, e) => s + e.amount, 0);
  const rawMaterialSum = expenses
    .filter((e) => e.category === 'خامات')
    .reduce((s, e) => s + e.amount, 0);
  const opsSum = expenses
    .filter((e) => e.category === 'تشغيل' || e.category === 'صيانة')
    .reduce((s, e) => s + e.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(amount);
    if (!type.trim() || !Number.isFinite(val) || val <= 0) return;
    onAddExpense({
      type: type.trim(),
      category,
      amount: val,
      date,
      paymentMethod,
      notes: notes.trim(),
      deductFromTreasury,
    });
    setOpen(false);
    setType('');
    setAmount('');
    setNotes('');
  };

  const handleExportExcel = () => {
    exportExpensesToExcel(filtered);
  };

  const handleExportPdf = () => {
    onPrintTable({
      type: 'table',
      title: 'تقرير المصروفات والمشتريات',
      subtitle: `الإجمالي: ${formatCurrency(totalAmount)}`,
      headers: ['البيان', 'التصنيف', 'المبلغ', 'طريقة الدفع', 'التاريخ', 'بواسطة'],
      rows: filtered.map((e) => [
        e.type,
        e.category,
        formatCurrency(e.amount),
        e.paymentMethod || 'نقدي',
        `${e.date} ${e.time}`,
        e.createdBy,
      ]),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-[#f1f5f9]">
            المصروفات والمشتريات
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94a3b8] mt-0.5">
            تسجيل مصروفات التشغيل والخامات والصيانة مع إمكانية الخصم المباشر من الخزنة
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleExportExcel} className={btnSecondary}>
            <FileSpreadsheet className="w-4 h-4 text-[#10b981]" />
            <span>Excel</span>
          </button>
          <button type="button" onClick={handleExportPdf} className={btnSecondary}>
            <FileText className="w-4 h-4 text-[#f59e0b]" />
            <span>PDF</span>
          </button>
          <button type="button" onClick={() => setOpen(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" />
            <span>تسجيل مصروف</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="إجمالي المصروفات المعروضة" value={formatCurrency(totalAmount)} tone="rose" />
        <StatCard label="مشتريات خامات وأحبار" value={formatCurrency(rawMaterialSum)} />
        <StatCard label="تشغيل وصيانة" value={formatCurrency(opsSum)} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          className={`${inputCls} w-auto min-w-[180px]`}
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="all">كل التصنيفات</option>
          {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="لا توجد مصروفات مسجلة"
          description="ابدأ بتسجيل فواتير التشغيل ومشتريات الخامات لمتابعة صافي الأرباح بدقة."
          actionLabel="تسجيل مصروف"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm min-w-[680px]">
            <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4 text-right font-semibold">البيان</th>
                <th className="py-3 px-4 text-right font-semibold">التصنيف</th>
                <th className="py-3 px-4 text-right font-semibold">التاريخ</th>
                <th className="py-3 px-4 text-right font-semibold">الدفع / الخزنة</th>
                <th className="py-3 px-4 text-left font-semibold">المبلغ</th>
                <th className="py-3 px-4 text-center font-semibold">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{exp.type}</div>
                    <div className="text-[11px] text-slate-500">{exp.createdBy}{exp.notes ? ` · ${exp.notes}` : ''}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{exp.category}</td>
                  <td className="py-3 px-4 text-xs font-mono text-slate-600 dark:text-slate-300">
                    {exp.date} <span className="text-slate-400">{exp.time}</span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                    {exp.paymentMethod || 'نقدي'}
                    {exp.deductedFromTreasury ? ' · مخصوم من الخزنة' : ''}
                  </td>
                  <td className="py-3 px-4 text-left font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                    {formatCurrency(exp.amount)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(exp)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="نقل للسلة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} title="تسجيل مصروف جديد" onClose={() => setOpen(false)} maxWidthClass="max-w-md">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className={labelCls}>بيان المصروف *</label>
            <input required className={inputCls} value={type} onChange={(e) => setType(e.target.value)} placeholder="مثال: شراء أحبار أو فاتورة كهرباء" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>التصنيف</label>
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
                {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>المبلغ (ج.م) *</label>
              <input required type="number" min={1} step="any" className={`${inputCls} font-mono`} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>التاريخ</label>
              <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>طريقة الدفع</label>
              <select className={inputCls} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
                {PAYMENT_METHODS.map((pm) => <option key={pm} value={pm}>{pm}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>ملاحظات</label>
            <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={deductFromTreasury}
              onChange={(e) => setDeductFromTreasury(e.target.checked)}
              className="accent-amber-600"
            />
            <span>خصم المبلغ تلقائياً من رصيد الخزنة</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ المصروف</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
