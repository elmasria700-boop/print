import React, { useRef, useState } from 'react';
import {
  Download,
  HardDrive,
  Printer,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { PAPER_SIZES } from '../../constants';
import { describePaperSize } from '../../lib/printer';
import {
  exportBackupJson,
  getStorageUsageBytes,
  parseBackupJson,
} from '../../lib/storage';
import type {
  AnnualBudget,
  AppState,
  CompanySettings,
  PaperOrientation,
  PaperSize,
  PrinterSettings,
} from '../../types';
import { ConfirmModal, btnPrimary, btnSecondary, inputCls, labelCls } from '../ui/Primitives';

export function SettingsBackupPage({
  state,
  printerSettings,
  onSaveCompany,
  onSaveBudget,
  onSavePrinterSettings,
  onImportState,
  onResetSampleData,
  onClearAllData,
  onToast,
}: {
  state: AppState;
  printerSettings: PrinterSettings;
  onSaveCompany: (company: CompanySettings) => void;
  onSaveBudget: (budget: AnnualBudget) => void;
  onSavePrinterSettings: (settings: PrinterSettings) => void;
  onImportState: (next: AppState) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
  onToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [company, setCompany] = useState<CompanySettings>(state.company);
  const [budget, setBudget] = useState<AnnualBudget>(state.annualBudget);
  const [printer, setPrinter] = useState<PrinterSettings>(printerSettings);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const storageInfo = getStorageUsageBytes();
  const paperDesc = describePaperSize(printer);

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const next = parseBackupJson(String(reader.result || ''));
        onImportState(next);
        setCompany(next.company);
        setBudget(next.annualBudget);
        onToast('تم استعادة النسخة الاحتياطية بنجاح', 'success');
      } catch (err) {
        onToast(
          err instanceof Error ? err.message : 'تعذر قراءة ملف النسخة الاحتياطية',
          'error'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
          المزامنة السحابية والنسخ الاحتياطي
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          بياناتك متزامنة سحابياً ولحظياً عبر Firebase ويمكنك أيضاً تحميل أو استعادة نسخة احتياطية محلية بصيغة JSON في أي وقت
        </p>
      </div>

      {/* Local Backup Card */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-amber-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              التخزين المحلي والنسخ الاحتياطي (JSON)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500">
            المساحة المستخدمة: {storageInfo.formatted} ({storageInfo.percentOf5MB}%)
          </span>
        </div>

        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-amber-600 rounded-full"
            style={{ width: `${Math.max(2, storageInfo.percentOf5MB)}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportBackupJson(state);
              onToast('تم تنزيل ملف النسخة الاحتياطية (JSON)', 'success');
            }}
            className={btnPrimary}
          >
            <Download className="w-4 h-4" />
            <span>تحميل نسخة احتياطية كاملة</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className={btnSecondary}
          >
            <Upload className="w-4 h-4" />
            <span>استعادة نسخة احتياطية</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileImport}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className={btnSecondary}
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة البيانات التجريبية</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>مسح جميع البيانات</span>
          </button>
        </div>
      </div>

      {/* Company & Annual Budget Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            بيانات الشركة والفواتير
          </h3>
          <div>
            <label className={labelCls}>اسم الشركة</label>
            <input className={inputCls} value={company.name} onChange={(e) => setCompany({ ...company, name: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>الوصف المختصر</label>
            <input className={inputCls} value={company.tagline} onChange={(e) => setCompany({ ...company, tagline: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>الهاتف</label>
              <input className={inputCls} value={company.phone} onChange={(e) => setCompany({ ...company, phone: e.target.value })} dir="ltr" />
            </div>
            <div>
              <label className={labelCls}>رقم واتساب</label>
              <input className={inputCls} value={company.whatsapp} onChange={(e) => setCompany({ ...company, whatsapp: e.target.value })} dir="ltr" />
            </div>
          </div>
          <div>
            <label className={labelCls}>العنوان</label>
            <input className={inputCls} value={company.address} onChange={(e) => setCompany({ ...company, address: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>تذييل الفاتورة وأمر التسليم</label>
            <textarea rows={2} className={inputCls} value={company.invoiceFooter} onChange={(e) => setCompany({ ...company, invoiceFooter: e.target.value })} />
          </div>
          <button type="button" onClick={() => onSaveCompany(company)} className={btnPrimary}>
            <Save className="w-4 h-4" />
            <span>حفظ بيانات الشركة</span>
          </button>
        </div>

        <div className="space-y-5">
          {/* Printer Settings */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Printer className="w-4 h-4 text-amber-600" />
                <span>إعدادات الطابعة ومقاس الورق</span>
              </h3>
              <span className="text-[11px] font-mono text-slate-500">{paperDesc.shortLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>مقاس الورق</label>
                <select
                  className={inputCls}
                  value={printer.paperSize}
                  onChange={(e) => setPrinter({ ...printer, paperSize: e.target.value as PaperSize })}
                >
                  {(Object.keys(PAPER_SIZES) as PaperSize[]).map((ps) => (
                    <option key={ps} value={ps}>{PAPER_SIZES[ps].label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>الاتجاه</label>
                <select
                  className={inputCls}
                  value={printer.orientation}
                  onChange={(e) => setPrinter({ ...printer, orientation: e.target.value as PaperOrientation })}
                >
                  <option value="portrait">عمودي (Portrait)</option>
                  <option value="landscape">أفقي (Landscape)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>الهامش (مم)</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  className={`${inputCls} font-mono`}
                  value={printer.marginMm}
                  onChange={(e) => setPrinter({ ...printer, marginMm: Number(e.target.value) || 0 })}
                />
              </div>
              <div>
                <label className={labelCls}>عدد النسخ</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  className={`${inputCls} font-mono`}
                  value={printer.copies}
                  onChange={(e) => setPrinter({ ...printer, copies: Math.max(1, Number(e.target.value) || 1) })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={printer.showHeader} onChange={(e) => setPrinter({ ...printer, showHeader: e.target.checked })} className="accent-amber-600" />
                <span>إظهار الترويسة</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={printer.showFooter} onChange={(e) => setPrinter({ ...printer, showFooter: e.target.checked })} className="accent-amber-600" />
                <span>إظهار التذييل</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={printer.showSignatures} onChange={(e) => setPrinter({ ...printer, showSignatures: e.target.checked })} className="accent-amber-600" />
                <span>خانات التوقيع</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={printer.autoThermalOnReceipt} onChange={(e) => setPrinter({ ...printer, autoThermalOnReceipt: e.target.checked })} className="accent-amber-600" />
                <span>حراري تلقائي للإيصالات</span>
              </label>
            </div>
            <button type="button" onClick={() => onSavePrinterSettings(printer)} className={btnPrimary}>
              <Save className="w-4 h-4" />
              <span>حفظ إعدادات الطباعة</span>
            </button>
          </div>

          {/* Budget Targets */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              أهداف الميزانية السنوية
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>هدف المبيعات (ج.م)</label>
                <input
                  type="number"
                  className={`${inputCls} font-mono`}
                  value={budget.targetRevenue}
                  onChange={(e) => setBudget({ ...budget, targetRevenue: Number(e.target.value) || 0 })}
                />
              </div>
              <div>
                <label className={labelCls}>سقف المصروفات (ج.م)</label>
                <input
                  type="number"
                  className={`${inputCls} font-mono`}
                  value={budget.targetExpenseLimit}
                  onChange={(e) => setBudget({ ...budget, targetExpenseLimit: Number(e.target.value) || 0 })}
                />
              </div>
            </div>
            <button type="button" onClick={() => onSaveBudget(budget)} className={btnSecondary}>
              حفظ أهداف الميزانية
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmReset}
        title="إعادة تحميل البيانات التجريبية"
        message="سيتم استبدال جميع البيانات الحالية بمجموعة البيانات التجريبية الافتراضية. يُنصح بتحميل نسخة احتياطية أولاً."
        confirmLabel="إعادة الضبط"
        danger
        onConfirm={onResetSampleData}
        onClose={() => setConfirmReset(false)}
      />

      <ConfirmModal
        open={confirmClear}
        title="مسح جميع البيانات المحلية"
        message="سيتم تفريغ جميع الطلبات والعملاء والمصروفات والخزنة والبدء بنظام فارغ تماماً. لا يمكن التراجع بدون نسخة احتياطية."
        confirmLabel="مسح الكل"
        danger
        onConfirm={onClearAllData}
        onClose={() => setConfirmClear(false)}
      />
    </div>
  );
}
