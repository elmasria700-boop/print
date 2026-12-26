import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  ExternalLink,
  MessageSquareText,
  Send,
  ShieldAlert,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { USER_ROLES } from '../../constants';
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
} from '../../lib/notifications';
import type { InvoiceAlert, StaffDirectoryEntry, UserRole } from '../../types';
import { checkUserMatchesAlert } from '../../lib/cloudSync';
import { EmptyState, btnPrimary, btnSecondary, inputCls, labelCls } from '../ui/Primitives';

export function AlertsPage({
  alerts,
  staffDirectory = [],
  currentUid,
  currentRole,
  isAdmin,
  onMarkRead,
  onDeleteAlert,
  onSendDirectAlert,
  onOpenOrder,
  onOpenControlPanel,
  onToast,
}: {
  alerts: InvoiceAlert[];
  staffDirectory?: StaffDirectoryEntry[];
  currentUid: string;
  currentRole: UserRole;
  isAdmin: boolean;
  onMarkRead: (alert: InvoiceAlert) => void;
  onDeleteAlert: (alertId: string) => void;
  onSendDirectAlert: (payload: {
    targetUserId: string;
    targetRole: UserRole | 'ALL';
    title: string;
    message: string;
  }) => Promise<void>;
  onOpenOrder: (orderId: string) => void;
  onOpenControlPanel?: () => void;
  onToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [filter, setFilter] = useState<'mine' | 'direct' | 'unread' | 'security' | 'registration' | 'all'>(
    isAdmin ? 'all' : 'mine'
  );
  const [perm, setPerm] = useState(() => getBrowserNotificationPermission());

  // Direct message composer
  const [targetMode, setTargetMode] = useState<'user' | 'role' | 'all'>('user');
  const [targetUid, setTargetUid] = useState<string>(staffDirectory.find((s) => s.uid !== currentUid)?.uid || '');
  const [targetRole, setTargetRole] = useState<UserRole>('مصمم');
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [sending, setSending] = useState(false);

  const handleEnableBrowser = async () => {
    const result = await requestBrowserNotificationPermission();
    setPerm(result);
    if (result === 'granted') onToast('تم تفعيل إشعارات المتصفح بنجاح');
    else if (result === 'denied') onToast('تم رفض إذن الإشعارات من إعدادات المتصفح', 'error');
    else onToast('المتصفح الحالي لا يدعم إشعارات سطح المكتب', 'info');
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgTitle.trim() || !msgBody.trim()) return;
    if (targetMode === 'user' && !targetUid) {
      onToast('يرجى اختيار المستخدم المستهدف', 'error');
      return;
    }
    setSending(true);
    try {
      await onSendDirectAlert({
        targetUserId: targetMode === 'user' ? targetUid : 'ALL',
        targetRole: targetMode === 'role' ? targetRole : 'ALL',
        title: msgTitle.trim(),
        message: msgBody.trim(),
      });
      setMsgTitle('');
      setMsgBody('');
      onToast('تم إرسال التنبيه والرسالة بنجاح — سيظهر بنافذة على شاشة المستلم فوراً');
    } finally {
      setSending(false);
    }
  };

  const visible = alerts
    .filter((a) => {
      const mine = checkUserMatchesAlert(a, currentUid, currentRole);
      const unread = !a.readBy.includes(currentUid);
      if (filter === 'mine') return mine;
      if (filter === 'direct') return a.kind === 'direct' && (isAdmin || mine || a.createdByUid === currentUid);
      if (filter === 'unread') return mine && unread;
      if (filter === 'security') return isAdmin && a.kind === 'security';
      if (filter === 'registration') return isAdmin && a.kind === 'registration';
      return isAdmin ? true : mine || a.createdByUid === currentUid;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            صندوق التنبيهات والرسائل المباشرة والأمان
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            أرسل تنبيهاً لأي مستخدم أو دور ليظهر له بنافذة فورية على شاشته · تنبيهات الأمان وطلبات الإضافة تبقى داخل الجرس فقط
          </p>
        </div>
        <button
          type="button"
          onClick={handleEnableBrowser}
          className={perm === 'granted' ? btnSecondary : btnPrimary}
        >
          <BellRing className="w-4 h-4" />
          <span>
            {perm === 'granted'
              ? 'إشعارات المتصفح مفعّلة'
              : perm === 'denied'
              ? 'الإشعارات مرفوضة في المتصفح'
              : 'تفعيل إشعارات المتصفح'}
          </span>
        </button>
      </div>

      {/* Send direct alert composer */}
      <form
        onSubmit={handleSend}
        className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-white dark:bg-slate-900 p-4 space-y-3"
      >
        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-100">
          <MessageSquareText className="w-4 h-4 text-sky-600" />
          <span>إرسال تنبيه مباشر ورسالة لمستخدم أو دور</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>توجيه التنبيه إلى</label>
            <select
              className={inputCls}
              value={targetMode}
              onChange={(e) => setTargetMode(e.target.value as 'user' | 'role' | 'all')}
            >
              <option value="user">مستخدم محدد</option>
              <option value="role">دور كامل (مثلاً كل المصممين)</option>
              <option value="all">جميع المستخدمين</option>
            </select>
          </div>
          {targetMode === 'user' && (
            <div>
              <label className={labelCls}>اختر المستخدم *</label>
              <select
                required
                className={inputCls}
                value={targetUid}
                onChange={(e) => setTargetUid(e.target.value)}
              >
                <option value="">— اختر مستخدماً —</option>
                {staffDirectory.map((s) => (
                  <option key={s.uid} value={s.uid}>
                    {s.fullName} ({s.role})
                  </option>
                ))}
              </select>
            </div>
          )}
          {targetMode === 'role' && (
            <div>
              <label className={labelCls}>اختر الدور *</label>
              <select
                className={inputCls}
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as UserRole)}
              >
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          )}
          <div className={targetMode === 'all' ? 'sm:col-span-2' : ''}>
            <label className={labelCls}>عنوان التنبيه *</label>
            <input
              required
              className={inputCls}
              value={msgTitle}
              onChange={(e) => setMsgTitle(e.target.value)}
              placeholder="مثال: مطلوب تعديل تصميم عميل أو متابعة تسليم"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[240px]">
            <label className={labelCls}>نص الرسالة المطلوبة *</label>
            <textarea
              required
              rows={2}
              className={inputCls}
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="اكتب التفاصيل والمطلوب تنفيذه من المستخدم بوضوح..."
            />
          </div>
          <button type="submit" disabled={sending} className={btnPrimary}>
            <Send className="w-4 h-4" />
            <span>{sending ? 'جاري الإرسال...' : 'إرسال التنبيه فوراً'}</span>
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 w-fit max-w-full">
        {[
          { id: 'mine' as const, label: 'تنبيهاتي' },
          { id: 'direct' as const, label: 'رسائل مباشرة' },
          { id: 'unread' as const, label: 'غير مقروء' },
          ...(isAdmin
            ? [
                { id: 'security' as const, label: 'أمان ودخول' },
                { id: 'registration' as const, label: 'طلبات إضافة' },
                { id: 'all' as const, label: 'كل التنبيهات' },
              ]
            : []),
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              filter === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="لا توجد تنبيهات حالياً"
          description="تظهر هنا الرسائل المباشرة وتنبيهات مراحل الفواتير وأحداث الأمان وطلبات الاشتراك."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((alert) => {
            const unread = !alert.readBy.includes(currentUid);
            const isSecurity = alert.kind === 'security';
            const isReg = alert.kind === 'registration';
            const isDirect = alert.kind === 'direct';
            const hasOrder = !!alert.orderId && !['DIRECT', 'SECURITY', 'REGISTRATION'].includes(alert.orderId);
            const borderCls = isSecurity
              ? unread
                ? 'border-rose-400 dark:border-rose-700'
                : 'border-rose-200/70 dark:border-rose-900/50'
              : isDirect || isReg
              ? unread
                ? 'border-sky-400 dark:border-sky-700'
                : 'border-slate-200 dark:border-slate-800'
              : unread
              ? 'border-amber-400 dark:border-amber-700'
              : 'border-slate-200 dark:border-slate-800';
            const iconBg = isSecurity
              ? 'bg-rose-600 text-white'
              : isDirect || isReg
              ? 'bg-sky-600 text-white'
              : unread
              ? 'bg-amber-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500';
            const recipientLabel =
              alert.targetUserId && alert.targetUserId !== 'ALL'
                ? staffDirectory.find((s) => s.uid === alert.targetUserId)?.fullName || 'مستخدم محدد'
                : alert.targetRole === 'ALL'
                ? 'الجميع'
                : alert.targetRole;

            return (
              <div
                key={alert.id}
                className={`rounded-xl border p-4 bg-white dark:bg-slate-900 flex flex-wrap items-start justify-between gap-3 ${borderCls}`}
              >
                <div className="flex items-start gap-3 flex-1 min-w-[220px]">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
                    {isSecurity ? (
                      <ShieldAlert className="w-4 h-4" />
                    ) : isReg ? (
                      <UserPlus className="w-4 h-4" />
                    ) : isDirect ? (
                      <MessageSquareText className="w-4 h-4" />
                    ) : (
                      <Bell className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span
                        className={`font-bold ${
                          isSecurity
                            ? 'text-rose-600 dark:text-rose-400'
                            : isDirect || isReg
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'font-mono text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {isSecurity
                          ? 'تنبيه أمان'
                          : isReg
                          ? 'طلب اشتراك'
                          : isDirect
                          ? 'رسالة مباشرة'
                          : alert.orderNumber}
                      </span>
                      <span>·</span>
                      <span>من: {alert.createdBy || alert.actorEmail || alert.customerName}</span>
                      <span>·</span>
                      <span className="font-mono">{alert.createdAt}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                      {alert.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 whitespace-pre-line">
                      {alert.message}
                    </p>
                    <div className="text-[11px] text-slate-500 mt-1">
                      المستهدف: {recipientLabel}
                      {alert.actorRole ? ` · دور المرسل: ${alert.actorRole}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isReg && isAdmin && onOpenControlPanel ? (
                    <button type="button" onClick={onOpenControlPanel} className={btnSecondary}>
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>مراجعة الطلب</span>
                    </button>
                  ) : hasOrder ? (
                    <button
                      type="button"
                      onClick={() => onOpenOrder(alert.orderId)}
                      className={btnSecondary}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>فتح</span>
                    </button>
                  ) : null}
                  {unread && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(alert)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>قرأت</span>
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => onDeleteAlert(alert.id)}
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
