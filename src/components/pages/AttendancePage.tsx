import React from 'react';
import { Clock, FileSpreadsheet, FileText, LogIn, LogOut } from 'lucide-react';
import { exportAttendanceToExcel } from '../../lib/export';
import { todayISO } from '../../lib/format';
import type { AttendanceRecord, PrintDocument, UserAccount } from '../../types';
import { StatCard, btnPrimary, btnSecondary } from '../ui/Primitives';

function formatWorked(minutes?: number): string {
  if (!minutes || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h} س ${m} د`;
}

export function AttendancePage({
  attendance,
  activeUser,
  onCheckIn,
  onCheckOut,
  onPrintTable,
}: {
  attendance: AttendanceRecord[];
  activeUser: UserAccount;
  onCheckIn: () => void;
  onCheckOut: (recordId: string) => void;
  onPrintTable: (doc: PrintDocument) => void;
}) {
  const today = todayISO();
  const todayOpen = attendance.find(
    (a) => a.userId === activeUser.id && a.date === today && !a.checkOutTime
  );
  const todayRecords = attendance.filter((a) => a.date === today);
  const totalMinutes = attendance.reduce((s, a) => s + (a.workedMinutes || 0), 0);

  const handleExportPdf = () => {
    onPrintTable({
      type: 'table',
      title: 'تقرير الحضور وساعات العمل',
      subtitle: `تاريخ الإصدار: ${today}`,
      headers: ['الموظف', 'الدور', 'التاريخ', 'الحضور', 'الانصراف', 'المدة', 'الحالة'],
      rows: [...attendance].reverse().map((r) => [
        r.fullName,
        r.role,
        r.date,
        r.checkInTime,
        r.checkOutTime || '—',
        formatWorked(r.workedMinutes),
        r.status,
      ]),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-[#f1f5f9]">
            تقرير الحضور وساعات العمل
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94a3b8] mt-1">
            تسجيل دخول وانصراف الموظفين وحساب ساعات العمل ومزامنتها لحظياً
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportAttendanceToExcel(attendance)}
            className={btnSecondary}
          >
            <FileSpreadsheet className="w-4 h-4 text-[#10b981]" />
            <span>Excel</span>
          </button>
          <button type="button" onClick={handleExportPdf} className={btnSecondary}>
            <FileText className="w-4 h-4 text-[#f59e0b]" />
            <span>PDF</span>
          </button>
          {todayOpen ? (
            <button
              type="button"
              onClick={() => onCheckOut(todayOpen.id)}
              className="inline-flex items-center gap-2 bg-white dark:bg-[#162032] border border-slate-200 dark:border-[#1e293b] text-slate-900 dark:text-[#f1f5f9] hover:border-[#f43f5e] hover:text-[#f43f5e] px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-[#f43f5e]" />
              <span>تسجيل انصراف ({activeUser.fullName})</span>
            </button>
          ) : (
            <button type="button" onClick={onCheckIn} className={btnPrimary}>
              <LogIn className="w-4 h-4" />
              <span>تسجيل حضور ({activeUser.fullName})</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="سجلات حضور اليوم" value={String(todayRecords.length)} />
        <StatCard label="إجمالي السجلات" value={String(attendance.length)} />
        <StatCard
          label="إجمالي ساعات العمل المسجلة"
          value={formatWorked(totalMinutes)}
          tone="emerald"
        />
      </div>

      <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] overflow-x-auto">
        <table className="w-full text-sm min-w-[680px]">
          <thead className="bg-slate-50 dark:bg-[#111827] text-xs text-slate-500 dark:text-[#94a3b8] border-b border-slate-200 dark:border-[#1e293b]">
            <tr>
              <th className="py-3.5 px-5 text-right font-bold">الموظف</th>
              <th className="py-3.5 px-5 text-right font-bold">التاريخ</th>
              <th className="py-3.5 px-5 text-center font-bold">الحضور</th>
              <th className="py-3.5 px-5 text-center font-bold">الانصراف</th>
              <th className="py-3.5 px-5 text-center font-bold">المدة</th>
              <th className="py-3.5 px-5 text-right font-bold">الحالة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#1e293b]">
            {[...attendance].reverse().map((rec) => (
              <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-[#162032]/50 transition-colors">
                <td className="py-4 px-5">
                  <div className="font-bold text-slate-900 dark:text-[#f1f5f9]">{rec.fullName}</div>
                  <div className="text-xs text-slate-500 dark:text-[#94a3b8] mt-0.5">
                    {rec.role} · {rec.locationLabel}
                  </div>
                </td>
                <td className="py-4 px-5 font-mono text-xs text-slate-600 dark:text-[#94a3b8]">{rec.date}</td>
                <td className="py-4 px-5 text-center font-mono text-xs text-emerald-700 dark:text-[#10b981] font-bold">
                  {rec.checkInTime}
                </td>
                <td className="py-4 px-5 text-center font-mono text-xs">
                  {rec.checkOutTime || (
                    <button
                      type="button"
                      onClick={() => onCheckOut(rec.id)}
                      className="text-amber-700 dark:text-[#f59e0b] font-bold hover:underline cursor-pointer"
                    >
                      تسجيل الآن
                    </button>
                  )}
                </td>
                <td className="py-4 px-5 text-center text-xs text-slate-600 dark:text-[#94a3b8] font-semibold tabular-nums">
                  <Clock className="w-3.5 h-3.5 inline ml-1 opacity-70" />
                  {formatWorked(rec.workedMinutes)}
                </td>
                <td className="py-4 px-5">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold border ${
                      rec.status === 'حاضر'
                        ? 'bg-emerald-50 dark:bg-[#10b981]/12 border-emerald-200 dark:border-[#10b981]/30 text-emerald-700 dark:text-[#10b981]'
                        : 'bg-slate-100 dark:bg-[#162032] border-slate-200 dark:border-[#1e293b] text-slate-600 dark:text-[#94a3b8]'
                    }`}
                  >
                    {rec.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
