import React, { useMemo, useState } from 'react';
import { Activity, Clock, FileSpreadsheet, FileText } from 'lucide-react';
import { exportActivityLogsToExcel } from '../lib/export';
import type { ActivityActionType, ActivityLogEntry, PrintDocument } from '../types';
import { Modal, btnSecondary } from './ui/Primitives';

const ACTION_FILTERS: (ActivityActionType | 'ALL')[] = [
  'ALL',
  'إضافة',
  'تعديل',
  'حالة',
  'دور',
  'مالية',
  'حضور',
  'حذف',
];

function actionTone(action: ActivityActionType): string {
  switch (action) {
    case 'إضافة':
      return 'bg-emerald-50 dark:bg-[#10b981]/12 border-emerald-200 dark:border-[#10b981]/30 text-emerald-700 dark:text-[#10b981]';
    case 'حذف':
      return 'bg-rose-50 dark:bg-[#f43f5e]/12 border-rose-200 dark:border-[#f43f5e]/30 text-rose-700 dark:text-[#f43f5e]';
    case 'تعديل':
    case 'دور':
      return 'bg-amber-50 dark:bg-[#f59e0b]/12 border-amber-200 dark:border-[#f59e0b]/30 text-amber-700 dark:text-[#f59e0b]';
    case 'مالية':
      return 'bg-sky-50 dark:bg-sky-500/12 border-sky-200 dark:border-sky-500/30 text-sky-700 dark:text-sky-400';
    default:
      return 'bg-slate-100 dark:bg-[#162032] border-slate-200 dark:border-[#1e293b] text-slate-600 dark:text-[#94a3b8]';
  }
}

export function ActivityFeedModal({
  open,
  logs,
  canViewFinance,
  onClose,
  onPrintTable,
}: {
  open: boolean;
  logs: ActivityLogEntry[];
  canViewFinance: boolean;
  onClose: () => void;
  onPrintTable: (doc: PrintDocument) => void;
}) {
  const [filter, setFilter] = useState<ActivityActionType | 'ALL'>('ALL');

  const visibleLogs = useMemo(() => {
    return logs.filter((l) => {
      if (!canViewFinance && l.isFinanceOnly) return false;
      if (filter !== 'ALL' && l.action !== filter) return false;
      return true;
    });
  }, [logs, canViewFinance, filter]);

  const handlePdf = () => {
    onPrintTable({
      type: 'table',
      title: 'سجل التغييرات والنشاط الفوري',
      subtitle: `${visibleLogs.length} حدث مسجل`,
      headers: ['التاريخ', 'الساعة', 'المستخدم', 'الدور', 'النوع', 'القسم', 'البيان'],
      rows: visibleLogs.map((l) => [
        l.date,
        l.time,
        l.actorName,
        l.actorRole,
        l.action,
        l.module,
        l.summary,
      ]),
    });
  };

  return (
    <Modal
      open={open}
      title="سجل التغييرات المباشر لجميع المستخدمين"
      subtitle="يظهر كل إضافة أو تعديل أو حذف لحظياً مع اسم المنفّذ والتاريخ والساعة"
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {ACTION_FILTERS.filter((f) => canViewFinance || f !== 'مالية').map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold border transition-colors cursor-pointer ${
                  filter === f
                    ? 'bg-[#f59e0b] border-[#f59e0b] text-slate-950'
                    : 'bg-slate-50 dark:bg-[#162032] border-slate-200 dark:border-[#1e293b] text-slate-600 dark:text-[#94a3b8] hover:border-[#f59e0b]/40'
                }`}
              >
                {f === 'ALL' ? 'الكل' : f}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => exportActivityLogsToExcel(visibleLogs)}
              className={btnSecondary}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#10b981]" />
              <span>Excel</span>
            </button>
            <button type="button" onClick={handlePdf} className={btnSecondary}>
              <FileText className="w-3.5 h-3.5 text-[#f59e0b]" />
              <span>PDF</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-[#1e293b] border border-slate-200 dark:border-[#1e293b] rounded-xl overflow-hidden max-h-[58vh] overflow-y-auto bg-white dark:bg-[#0b0f17]">
          {visibleLogs.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-[#94a3b8] space-y-1">
              <Activity className="w-7 h-7 mx-auto opacity-40" />
              <p>لا توجد تحركات مسجلة ضمن هذا الفلتر حتى الآن.</p>
            </div>
          ) : (
            visibleLogs.map((item) => (
              <div
                key={item.id}
                className="p-3.5 hover:bg-slate-50/70 dark:hover:bg-[#111827] flex flex-wrap items-start justify-between gap-3 transition-colors"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${actionTone(item.action)}`}>
                      {item.action}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-[#f1f5f9]">
                      {item.module}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-[#94a3b8]">
                      بواسطة <strong className="text-slate-800 dark:text-[#f59e0b]">{item.actorName}</strong> ({item.actorRole})
                    </span>
                  </div>
                  <div className="text-xs text-slate-700 dark:text-[#f1f5f9]/90 leading-relaxed">
                    {item.summary}
                  </div>
                  {item.details && (
                    <div className="text-[11px] text-slate-500 dark:text-[#94a3b8]">
                      {item.details}
                    </div>
                  )}
                </div>
                <div className="text-left shrink-0 font-mono text-[11px] text-slate-500 dark:text-[#94a3b8] space-y-0.5" dir="ltr">
                  <div className="flex items-center justify-end gap-1 text-slate-800 dark:text-[#10b981] font-bold">
                    <Clock className="w-3 h-3" />
                    <span>{item.time}</span>
                  </div>
                  <div>{item.date}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
