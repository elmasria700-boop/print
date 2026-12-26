import React, { useState } from 'react';
import { Activity, CheckCircle2, Plus, Sparkles, Trash2, Wrench } from 'lucide-react';
import { repairSystemHealth, scanSystemHealth } from '../../lib/diagnostics';
import { nowDateTimeStr, uid } from '../../lib/format';
import type {
  AppState,
  DiagnosticIssue,
  DiagnosticLog,
  FeatureRequest,
} from '../../types';
import { EmptyState, StatCard, btnPrimary, btnSecondary, inputCls, labelCls } from '../ui/Primitives';

export function DiagnosticsPage({
  state,
  logs,
  featureRequests,
  isAdmin,
  activeUserName,
  activeUserUid,
  onApplyRepair,
  onAddLog,
  onSaveFeatureRequest,
  onDeleteFeatureRequest,
}: {
  state: AppState;
  logs: DiagnosticLog[];
  featureRequests: FeatureRequest[];
  isAdmin: boolean;
  activeUserName: string;
  activeUserUid: string;
  onApplyRepair: (nextState: AppState, fixedCount: number, summary: string, touchedOrderIds: string[]) => Promise<void>;
  onAddLog: (log: DiagnosticLog) => Promise<void>;
  onSaveFeatureRequest: (req: FeatureRequest) => Promise<void>;
  onDeleteFeatureRequest: (id: string) => Promise<void>;
}) {
  const [issues, setIssues] = useState<DiagnosticIssue[] | null>(null);
  const [busy, setBusy] = useState(false);

  // Feature request form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<FeatureRequest['category']>('ميزة جديدة');
  const [priority, setPriority] = useState<FeatureRequest['priority']>('متوسطة');
  const [description, setDescription] = useState('');

  const handleScan = async () => {
    const found = scanSystemHealth(state);
    setIssues(found);
    if (isAdmin) {
      await onAddLog({
        id: uid('diag'),
        kind: 'scan',
        issuesFound: found.length,
        issuesFixed: 0,
        summary:
          found.length === 0
            ? 'فحص كامل: لا توجد أي أخطاء أو تعارضات.'
            : `فحص كامل: تم رصد ${found.length} ملاحظة قابلة للإصلاح.`,
        runBy: activeUserName,
        runByUid: activeUserUid,
        createdAt: nowDateTimeStr(),
      });
    }
  };

  const handleRepair = async () => {
    if (!isAdmin) return;
    setBusy(true);
    try {
      const result = repairSystemHealth(state);
      await onApplyRepair(
        result.nextState,
        result.fixedCount,
        result.summary,
        result.touchedOrders.map((o) => o.id)
      );
      setIssues(scanSystemHealth(result.nextState));
    } finally {
      setBusy(false);
    }
  };

  const handleAddRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onSaveFeatureRequest({
      id: uid('frq'),
      title: title.trim(),
      category,
      priority,
      status: 'جديد',
      description: description.trim(),
      createdBy: activeUserName,
      createdByUid: activeUserUid,
      createdAt: nowDateTimeStr(),
    });
    setTitle('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            الإصلاح التلقائي والتطوير الذاتي
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            فحص صحة البيانات والحسابات وإصلاح الأخطاء تلقائياً + صندوق طلبات التطوير حسب احتياجات السوق
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleScan} className={btnSecondary}>
            <Activity className="w-4 h-4" />
            <span>فحص شامل للنظام</span>
          </button>
          {isAdmin && (
            <button type="button" disabled={busy} onClick={handleRepair} className={btnPrimary}>
              <Wrench className="w-4 h-4" />
              <span>{busy ? 'جاري الإصلاح...' : 'إصلاح تلقائي آمن'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="أخطاء مكتشفة الآن" value={issues === null ? '—' : String(issues.length)} tone={issues && issues.length > 0 ? 'rose' : 'emerald'} />
        <StatCard label="عمليات الفحص والإصلاح" value={String(logs.length)} />
        <StatCard label="طلبات التطوير المسجلة" value={String(featureRequests.length)} tone="amber" />
      </div>

      {/* Diagnostic Results */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">نتائج الفحص التلقائي</h3>
        {issues === null ? (
          <p className="text-xs text-slate-500">اضغط «فحص شامل للنظام» للتحقق من الفواتير والخزنة والمخزون والآجل والروابط.</p>
        ) : issues.length === 0 ? (
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
            <span>جميع الحسابات والبيانات متطابقة وسليمة تماماً!</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {issues.map((issue) => (
              <div key={issue.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-slate-900 dark:text-slate-100">{issue.title}</div>
                  <div className="text-slate-500 mt-0.5">{issue.detail}</div>
                </div>
                <span
                  className={`font-bold ${
                    issue.severity === 'high'
                      ? 'text-rose-600'
                      : issue.severity === 'medium'
                      ? 'text-amber-600'
                      : 'text-slate-500'
                  }`}
                >
                  {issue.severity === 'high' ? 'عالية' : issue.severity === 'medium' ? 'متوسطة' : 'منخفضة'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Feature / Market Requests Backlog */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">
        <form
          onSubmit={handleAddRequest}
          className="lg:col-span-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>إضافة طلب تطوير أو بلاغ خطأ</span>
          </h3>
          <div>
            <label className={labelCls}>عنوان الطلب *</label>
            <input required className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: إضافة تسعير تلقائي بالمتر المربع للبنر" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelCls}>النوع</label>
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as FeatureRequest['category'])}>
                <option value="ميزة جديدة">ميزة جديدة</option>
                <option value="تحسين سير عمل">تحسين سير عمل</option>
                <option value="طلب سوق">طلب سوق</option>
                <option value="إصلاح خطأ">إصلاح خطأ</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>الأولوية</label>
              <select className={inputCls} value={priority} onChange={(e) => setPriority(e.target.value as FeatureRequest['priority'])}>
                <option value="منخفضة">منخفضة</option>
                <option value="متوسطة">متوسطة</option>
                <option value="عالية">عالية</option>
                <option value="عاجلة">عاجلة</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>التفاصيل</label>
            <textarea rows={3} className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="اشرح الاحتياج أو المشكلة..." />
          </div>
          <button type="submit" className={`${btnPrimary} w-full`}>
            <Plus className="w-4 h-4" />
            <span>تسجيل الطلب</span>
          </button>
        </form>

        <div className="lg:col-span-3 space-y-3">
          {featureRequests.length === 0 ? (
            <EmptyState
              title="لا توجد طلبات تطوير مسجلة بعد"
              description="سجّل كل مقترحات فريق العمل وطلبات السوق والأخطاء هنا لتطوير النظام باستمرار."
            />
          ) : (
            featureRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-slate-500">
                      {req.category} · أولوية {req.priority} · {req.createdBy} · <span className="font-mono">{req.createdAt}</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">{req.title}</h4>
                    {req.description && <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{req.description}</p>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isAdmin ? (
                      <select
                        className={`${inputCls} py-1 text-xs w-28`}
                        value={req.status}
                        onChange={(e) =>
                          onSaveFeatureRequest({
                            ...req,
                            status: e.target.value as FeatureRequest['status'],
                            updatedAt: nowDateTimeStr(),
                          })
                        }
                      >
                        <option value="جديد">جديد</option>
                        <option value="قيد الدراسة">قيد الدراسة</option>
                        <option value="تم التنفيذ">تم التنفيذ</option>
                        <option value="مؤجل">مؤجل</option>
                      </select>
                    ) : (
                      <span className="text-xs font-bold text-amber-700 dark:text-amber-400">{req.status}</span>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onDeleteFeatureRequest(req.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Logs */}
      {logs.length > 0 && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3">
            سجل عمليات الفحص والإصلاح السابقة
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {[...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10).map((log) => (
              <div key={log.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>{log.kind === 'repair' ? 'إصلاح تلقائي' : 'فحص'}:</strong> {log.summary}
                </span>
                <span className="text-slate-500 font-mono">
                  {log.runBy} · {log.createdAt}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
