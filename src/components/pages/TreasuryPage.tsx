import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, FileSpreadsheet, FileText, Image as ImageIcon, Plus } from 'lucide-react';
import { PAYMENT_METHODS } from '../../constants';
import { exportTreasuryToExcel } from '../../lib/export';
import { formatCurrency } from '../../lib/format';
import type { PaymentMethod, PrintDocument, TreasuryState } from '../../types';
import { ImageLightbox, ImagePickerField } from '../ui/ImagePicker';
import { Modal, StatCard, btnPrimary, btnSecondary, inputCls, labelCls } from '../ui/Primitives';

export function TreasuryPage({
  treasury,
  onAddTransaction,
  onPrintTable,
}: {
  treasury: TreasuryState;
  onAddTransaction: (
    direction: 'in' | 'out',
    type: string,
    amount: number,
    notes: string,
    meta?: { paymentMethod?: PaymentMethod; paymentReference?: string; paymentProofUrl?: string }
  ) => void;
  onPrintTable: (doc: PrintDocument) => void;
}) {
  const [modalDir, setModalDir] = useState<'in' | 'out' | null>(null);
  const [txType, setTxType] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txMethod, setTxMethod] = useState<PaymentMethod>('نقدي');
  const [txRef, setTxRef] = useState('');
  const [txProof, setTxProof] = useState('');
  const [txNotes, setTxNotes] = useState('');
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);

  const totalIn = treasury.transactions
    .filter((t) => t.direction === 'in')
    .reduce((s, t) => s + Math.abs(t.amount), 0);
  const totalOut = treasury.transactions
    .filter((t) => t.direction === 'out')
    .reduce((s, t) => s + Math.abs(t.amount), 0);

  const handleExportExcel = () => {
    exportTreasuryToExcel(treasury.transactions);
  };

  const handleExportPdf = () => {
    onPrintTable({
      type: 'table',
      title: 'كشف حساب الخزنة والحركات النقدية',
      subtitle: `الرصيد الحالي: ${formatCurrency(treasury.balance)}`,
      headers: ['البيان', 'النوع', 'المبلغ', 'طريقة الدفع', 'التاريخ والوقت', 'بواسطة'],
      rows: treasury.transactions.map((t) => [
        t.type,
        t.direction === 'in' ? 'وارد' : 'منصرف',
        formatCurrency(Math.abs(t.amount)),
        t.paymentMethod || 'نقدي',
        `${t.date} ${t.time}`,
        t.by,
      ]),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(txAmount);
    if (!modalDir || !txType.trim() || !Number.isFinite(val) || val <= 0) return;
    onAddTransaction(modalDir, txType.trim(), val, txNotes.trim(), {
      paymentMethod: txMethod,
      paymentReference: txRef.trim() || undefined,
      paymentProofUrl: txProof || undefined,
    });
    setModalDir(null);
    setTxType('');
    setTxAmount('');
    setTxMethod('نقدي');
    setTxRef('');
    setTxProof('');
    setTxNotes('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-[#f1f5f9]">
            الخزنة والحركات النقدية
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94a3b8] mt-0.5">
            متابعة الرصيد النقدي الفعلي وكل عمليات الإيداع والسحب
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleExportExcel} className={btnSecondary}>
            <FileSpreadsheet className="w-4 h-4 text-[#10b981]" />
            <span>Excel</span>
          </button>
          <button type="button" onClick={handleExportPdf} className={btnSecondary}>
            <FileText className="w-4 h-4 text-[#f59e0b]" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => setModalDir('out')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer whitespace-nowrap"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>سحب / منصرف</span>
          </button>
          <button
            type="button"
            onClick={() => setModalDir('in')}
            className={btnPrimary}
          >
            <Plus className="w-4 h-4" />
            <span>إيداع / وارد</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="الرصيد الحالي بالخزنة" value={formatCurrency(treasury.balance)} tone="emerald" />
        <StatCard label="إجمالي الوارد" value={formatCurrency(totalIn)} />
        <StatCard label="إجمالي المنصرف" value={formatCurrency(totalOut)} tone="rose" />
      </div>

      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-slate-50 dark:bg-[#111827] text-xs text-slate-500 dark:text-[#94a3b8] border-b border-slate-200 dark:border-[#1e293b]">
            <tr>
              <th className="py-3 px-4 text-right font-semibold">الحركة / البيان</th>
              <th className="py-3 px-4 text-right font-semibold">النوع</th>
              <th className="py-3 px-4 text-right font-semibold">التاريخ والوقت</th>
              <th className="py-3 px-4 text-right font-semibold">المسؤول</th>
              <th className="py-3 px-4 text-left font-semibold">المبلغ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...treasury.transactions].reverse().map((tx) => (
              <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{tx.type}</div>
                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5">
                        {tx.paymentMethod && <span>{tx.paymentMethod}</span>}
                        {tx.paymentReference && <span className="font-mono">· {tx.paymentReference}</span>}
                        {tx.notes && <span>· {tx.notes}</span>}
                      </div>
                    </div>
                    {tx.paymentProofUrl && (
                      <button
                        type="button"
                        onClick={() => setLightbox({ src: tx.paymentProofUrl!, title: `إيصال تحويل: ${tx.type}` })}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold cursor-pointer shrink-0"
                        title="عرض صورة التحويل"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>الإيصال</span>
                      </button>
                    )}
                  </div>
                </td>
                <td className="py-3 px-4">
                  {tx.direction === 'in' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <ArrowDownLeft className="w-3.5 h-3.5" /> وارد
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                      <ArrowUpRight className="w-3.5 h-3.5" /> منصرف
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-xs font-mono text-slate-600 dark:text-slate-300">
                  {tx.date} <span className="text-slate-400">{tx.time}</span>
                </td>
                <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{tx.by}</td>
                <td
                  className={`py-3 px-4 text-left font-bold tabular-nums ${
                    tx.direction === 'in'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {tx.direction === 'in' ? '+' : '-'}
                  {formatCurrency(Math.abs(tx.amount))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={!!modalDir}
        title={modalDir === 'in' ? 'تسجيل إيداع / وارد للخزنة' : 'تسجيل سحب / منصرف من الخزنة'}
        onClose={() => setModalDir(null)}
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className={labelCls}>البيان *</label>
            <input
              required
              className={inputCls}
              value={txType}
              onChange={(e) => setTxType(e.target.value)}
              placeholder={modalDir === 'in' ? 'مثال: إيداع نقدي إضافي' : 'مثال: سحب مصروفات نثرية'}
            />
          </div>
          <div>
            <label className={labelCls}>المبلغ (ج.م) *</label>
            <input
              required
              type="number"
              min={1}
              step="any"
              className={`${inputCls} font-mono`}
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>طريقة الدفع</label>
            <select
              className={inputCls}
              value={txMethod}
              onChange={(e) => setTxMethod(e.target.value as PaymentMethod)}
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>{pm}</option>
              ))}
            </select>
          </div>
          {(txMethod === 'إنستا باي' || txMethod === 'فودافون كاش' || txMethod === 'تحويل بنكي' || txProof) && (
            <>
              <div>
                <label className={labelCls}>رقم عملية التحويل / المرجع</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="مثال: IP-123456"
                  dir="ltr"
                />
              </div>
              <ImagePickerField
                label="صورة إيصال التحويل"
                value={txProof}
                onChange={setTxProof}
                compact
                onPreview={(src, title) => setLightbox({ src, title })}
              />
            </>
          )}
          <div>
            <label className={labelCls}>ملاحظات</label>
            <input className={inputCls} value={txNotes} onChange={(e) => setTxNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalDir(null)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>تأكيد</button>
          </div>
        </form>
      </Modal>
      <ImageLightbox
        src={lightbox?.src || null}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
