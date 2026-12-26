import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, Image as ImageIcon, Plus, Trash2, Wallet } from 'lucide-react';
import { PAYMENT_METHODS } from '../../constants';
import { exportCreditLedgerToExcel } from '../../lib/export';
import { formatCurrency, todayISO } from '../../lib/format';
import type { CreditLedgerEntry, PaymentMethod, PrintDocument } from '../../types';
import { ImageLightbox, ImagePickerField } from '../ui/ImagePicker';
import {
  EmptyState,
  Modal,
  StatCard,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from '../ui/Primitives';

const PARTY_TYPES: CreditLedgerEntry['partyType'][] = ['محل', 'مندوب', 'مورد', 'عميل', 'مشروبات', 'أخرى'];
const CATEGORIES: CreditLedgerEntry['category'][] = ['آجل', 'مشتريات', 'طلبات'];

export function CreditLedgerPage({
  entries,
  onAddEntry,
  onAddPayment,
  onDeleteEntry,
  onPrintTable,
}: {
  entries: CreditLedgerEntry[];
  onAddEntry: (entry: {
    partyType: CreditLedgerEntry['partyType'];
    partyName: string;
    phone: string;
    category: CreditLedgerEntry['category'];
    description: string;
    amount: number;
    date: string;
  }) => void;
  onAddPayment: (
    entryId: string,
    amount: number,
    note: string,
    addToTreasury: boolean,
    meta?: { paymentMethod?: PaymentMethod; paymentReference?: string; paymentProofUrl?: string }
  ) => void;
  onDeleteEntry: (entry: CreditLedgerEntry) => void;
  onPrintTable: (doc: PrintDocument) => void;
}) {
  const [filterParty, setFilterParty] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('open');
  const [newOpen, setNewOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<CreditLedgerEntry | null>(null);
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);

  // New entry form
  const [partyType, setPartyType] = useState<CreditLedgerEntry['partyType']>('محل');
  const [partyName, setPartyName] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<CreditLedgerEntry['category']>('آجل');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());

  // Payment form
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('نقدي');
  const [payRef, setPayRef] = useState('');
  const [payProof, setPayProof] = useState('');
  const [payNote, setPayNote] = useState('');
  const [addToTreasury, setAddToTreasury] = useState(true);

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (filterParty !== 'all' && e.partyType !== filterParty) return false;
      if (filterStatus === 'open' && e.remaining <= 0) return false;
      if (filterStatus === 'paid' && e.remaining > 0) return false;
      return true;
    });
  }, [entries, filterParty, filterStatus]);

  const totalDebt = entries.reduce((s, e) => s + e.amount, 0);
  const totalPaid = entries.reduce((s, e) => s + e.paidAmount, 0);
  const totalRemaining = entries.reduce((s, e) => s + e.remaining, 0);

  const handleSave = (ev: React.FormEvent) => {
    ev.preventDefault();
    const num = Number(amount);
    if (!partyName.trim() || !Number.isFinite(num) || num <= 0) return;
    onAddEntry({
      partyType,
      partyName: partyName.trim(),
      phone: phone.trim(),
      category,
      description: description.trim() || 'حساب آجل',
      amount: num,
      date,
    });
    setNewOpen(false);
    setPartyName('');
    setPhone('');
    setDescription('');
    setAmount('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            آجل المحلات والمشتريات وآجل المندوبين
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            متابعة الدفعات الآجلة والأقساط وتحصيل أرصدة المحلات والمندوبين
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => exportCreditLedgerToExcel(filtered)} className={btnSecondary}>
            <FileSpreadsheet className="w-4 h-4 text-[#10b981]" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onPrintTable({
                type: 'table',
                title: 'كشف الآجل والمناديب والمشتريات',
                subtitle: `المتبقي للتحصيل: ${formatCurrency(totalRemaining)}`,
                headers: ['الجهة', 'النوع', 'الوصف', 'المبلغ', 'المسدد', 'المتبقي', 'الحالة', 'التاريخ'],
                rows: filtered.map((c) => [
                  c.partyName,
                  c.partyType,
                  c.description,
                  formatCurrency(c.amount),
                  formatCurrency(c.paidAmount),
                  formatCurrency(c.remaining),
                  c.status,
                  c.date,
                ]),
              })
            }
            className={btnSecondary}
          >
            <FileText className="w-4 h-4 text-[#f59e0b]" />
            <span>PDF</span>
          </button>
          <button type="button" onClick={() => setNewOpen(true)} className={btnPrimary}>
            <Plus className="w-4 h-4" />
            <span>إضافة قيد آجل</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="إجمالي القيود الآجلة" value={formatCurrency(totalDebt)} />
        <StatCard label="المسدد حتى الآن" value={formatCurrency(totalPaid)} tone="emerald" />
        <StatCard label="الرصيد المتبقي للتحصيل" value={formatCurrency(totalRemaining)} tone="rose" />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <select
          className={`${inputCls} w-auto min-w-[160px]`}
          value={filterParty}
          onChange={(e) => setFilterParty(e.target.value)}
        >
          <option value="all">كل الجهات</option>
          {PARTY_TYPES.map((pt) => (
            <option key={pt} value={pt}>{pt}</option>
          ))}
        </select>
        <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
          {[
            { id: 'open', label: 'غير مسدد' },
            { id: 'paid', label: 'مسدد بالكامل' },
            { id: 'all', label: 'الكل' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterStatus(t.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                filterStatus === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="لا توجد قيود آجلة مطابقة"
          description="أضف قيداً آجلاً جديداً لمتابعة أرصدة المحلات أو الموردين أو المندوبين."
          actionLabel="إضافة قيد آجل"
          onAction={() => setNewOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-500">
                    {entry.partyType} · {entry.category} · <span className="font-mono">{entry.date}</span>
                    {entry.orderNumber ? ` · ${entry.orderNumber}` : ''}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                    {entry.partyName}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{entry.description}</p>
                </div>
                <span
                  className={`text-xs font-bold whitespace-nowrap ${
                    entry.remaining > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {entry.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs text-center">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2">
                  <div className="text-slate-500">الإجمالي</div>
                  <div className="font-bold tabular-nums mt-0.5">{formatCurrency(entry.amount)}</div>
                </div>
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 p-2">
                  <div className="text-emerald-700 dark:text-emerald-400">المسدد</div>
                  <div className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                    {formatCurrency(entry.paidAmount)}
                  </div>
                </div>
                <div className="rounded-lg bg-rose-50 dark:bg-rose-950/40 p-2">
                  <div className="text-rose-700 dark:text-rose-400">المتبقي</div>
                  <div className="font-bold text-rose-700 dark:text-rose-400 tabular-nums mt-0.5">
                    {formatCurrency(entry.remaining)}
                  </div>
                </div>
              </div>

              {entry.payments.length > 0 && (
                <div className="text-[11px] text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-2 space-y-1">
                  {entry.payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        دفعة ({p.date}) {p.paymentMethod ? `· ${p.paymentMethod}` : ''} {p.note ? `· ${p.note}` : ''}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {p.paymentProofUrl && (
                          <button
                            type="button"
                            onClick={() => setLightbox({ src: p.paymentProofUrl!, title: `إيصال سداد — ${entry.partyName}` })}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold cursor-pointer"
                          >
                            <ImageIcon className="w-3 h-3" />
                            <span>إيصال</span>
                          </button>
                        )}
                        <strong className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatCurrency(p.amount)}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                {entry.remaining > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPayTarget(entry);
                      setPayAmount(String(entry.remaining));
                      setPayMethod('نقدي');
                      setPayRef('');
                      setPayProof('');
                      setPayNote('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>تسجيل دفعة سداد</span>
                  </button>
                ) : (
                  <span className="text-xs text-emerald-600 font-semibold">تم السداد بالكامل</span>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteEntry(entry)}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  title="نقل للسلة"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Entry Modal */}
      <Modal open={newOpen} title="إضافة قيد آجل جديد" onClose={() => setNewOpen(false)} maxWidthClass="max-w-md">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>نوع الجهة</label>
              <select className={inputCls} value={partyType} onChange={(e) => setPartyType(e.target.value as CreditLedgerEntry['partyType'])}>
                {PARTY_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>التصنيف</label>
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as CreditLedgerEntry['category'])}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>اسم الجهة / الشخص *</label>
            <input required className={inputCls} value={partyName} onChange={(e) => setPartyName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>المبلغ (ج.م) *</label>
              <input required type="number" min={1} step="any" className={`${inputCls} font-mono`} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>التاريخ</label>
              <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelCls}>الهاتف (اختياري)</label>
            <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" />
          </div>
          <div>
            <label className={labelCls}>الوصف / البيان</label>
            <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="مثال: رصيد مطبوعات شهر ديسمبر" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ القيد</button>
          </div>
        </form>
      </Modal>

      {/* Payment Modal */}
      <Modal
        open={!!payTarget}
        title={`سداد دفعة — ${payTarget?.partyName || ''}`}
        subtitle={payTarget ? `المتبقي: ${formatCurrency(payTarget.remaining)}` : ''}
        onClose={() => setPayTarget(null)}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-3">
          <div>
            <label className={labelCls}>مبلغ السداد (ج.م)</label>
            <input
              type="number"
              min={1}
              max={payTarget?.remaining}
              step="any"
              className={`${inputCls} font-mono`}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>طريقة السداد</label>
            <select
              className={inputCls}
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>{pm}</option>
              ))}
            </select>
          </div>
          {(payMethod === 'إنستا باي' || payMethod === 'فودافون كاش' || payMethod === 'تحويل بنكي' || payProof) && (
            <>
              <div>
                <label className={labelCls}>رقم عملية التحويل</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="اختياري..."
                  dir="ltr"
                />
              </div>
              <ImagePickerField
                label="صورة إيصال التحويل"
                value={payProof}
                onChange={setPayProof}
                compact
                onPreview={(src, title) => setLightbox({ src, title })}
              />
            </>
          )}
          <div>
            <label className={labelCls}>ملاحظة (اختياري)</label>
            <input className={inputCls} value={payNote} onChange={(e) => setPayNote(e.target.value)} placeholder="دفعة نقدية / تحويل..." />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input type="checkbox" checked={addToTreasury} onChange={(e) => setAddToTreasury(e.target.checked)} className="accent-amber-600" />
            <span>ترحيل الدفعة تلقائياً كإيراد داخل الخزنة</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPayTarget(null)} className={btnSecondary}>إلغاء</button>
            <button
              type="button"
              onClick={() => {
                const val = Number(payAmount);
                if (payTarget && val > 0) {
                  onAddPayment(payTarget.id, val, payNote.trim(), addToTreasury, {
                    paymentMethod: payMethod,
                    paymentReference: payRef.trim() || undefined,
                    paymentProofUrl: payProof || undefined,
                  });
                  setPayTarget(null);
                }
              }}
              className={btnPrimary}
            >
              تأكيد السداد
            </button>
          </div>
        </div>
      </Modal>
      <ImageLightbox
        src={lightbox?.src || null}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
