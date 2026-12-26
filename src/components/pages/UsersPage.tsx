import React, { useState } from 'react';
import { Check, KeyRound, Lock, Plus, Save, ShieldCheck, UserCheck, UserCog } from 'lucide-react';
import { PAGE_META, ROLE_META, USER_ROLES } from '../../constants';
import type { CloudUserProfile, PageId, UserRole } from '../../types';
import { Modal, btnPrimary, btnSecondary, inputCls, labelCls } from '../ui/Primitives';

const EDITABLE_PAGES: PageId[] = [
  'dashboard',
  'orders',
  'whatsapp_hub',
  'schedule',
  'accounts',
  'alerts',
  'shipping',
  'customers',
  'inventory',
  'credit_ledger',
  'expenses',
  'treasury',
  'reports',
  'attendance',
  'users',
  'diagnostics',
  'backup',
  'trash',
];

export function UsersPage({
  cloudUsers,
  staffUsers,
  activeUserId,
  isAdmin,
  rolePermissions,
  onCreatePasswordUser,
  onUpdateUserRole,
  onSaveRolePermissions,
}: {
  cloudUsers: CloudUserProfile[];
  staffUsers: { id: string; username: string; fullName: string; role: UserRole; phone?: string; active: boolean; email?: string }[];
  activeUserId: string;
  isAdmin: boolean;
  rolePermissions: Record<UserRole, PageId[]>;
  onCreatePasswordUser: (data: {
    fullName: string;
    username: string;
    password: string;
    email?: string;
    phone?: string;
    role: UserRole;
  }) => Promise<void>;
  onUpdateUserRole: (profile: CloudUserProfile, nextRole: UserRole, nextActive: boolean) => Promise<void>;
  onSaveRolePermissions: (nextPermissions: Record<UserRole, PageId[]>) => Promise<void>;
}) {
  const [tab, setTab] = useState<'members' | 'permissions'>('members');
  const [modalOpen, setModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('استقبال');
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const [draftPerms, setDraftPerms] = useState<Record<UserRole, PageId[]>>(rolePermissions);
  const [savingPerms, setSavingPerms] = useState(false);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  React.useEffect(() => {
    setDraftPerms(rolePermissions);
  }, [rolePermissions]);

  const handleSubmitNewUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    if (!fullName.trim() || !username.trim() || password.length < 6) {
      setFormErr('يرجى إدخال الاسم الكامل واسم المستخدم وكلمة مرور لا تقل عن 6 أحرف.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreatePasswordUser({
        fullName: fullName.trim(),
        username: username.trim().toLowerCase().replace(/\s+/g, '_'),
        password,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        role,
      });
      setModalOpen(false);
      setFullName('');
      setUsername('');
      setPassword('');
      setEmail('');
      setPhone('');
      setRole('استقبال');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر إنشاء المستخدم';
      if (msg.includes('operation-not-allowed')) {
        setFormErr('يرجى تفعيل خيار Email/Password داخل Firebase Console أولاً.');
      } else if (msg.includes('email-already-in-use')) {
        setFormErr('اسم المستخدم أو البريد الإلكتروني مسجل مسبقاً.');
      } else if (msg.includes('weak-password')) {
        setFormErr('كلمة المرور ضعيفة — استخدم 6 أحرف على الأقل.');
      } else {
        setFormErr(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const togglePerm = (r: UserRole, pageId: PageId) => {
    if (r === 'مدير عام' && (pageId === 'dashboard' || pageId === 'users')) return;
    setDraftPerms((prev) => {
      const current = prev[r] || [];
      const exists = current.includes(pageId);
      const next = exists ? current.filter((p) => p !== pageId) : [...current, pageId];
      return { ...prev, [r]: next };
    });
  };

  const handleSavePerms = async () => {
    setSavingPerms(true);
    try {
      await onSaveRolePermissions(draftPerms);
    } finally {
      setSavingPerms(false);
    }
  };

  const displayList = isAdmin && cloudUsers.length > 0
    ? cloudUsers.map((u) => ({
        id: u.uid,
        username: u.username,
        fullName: u.fullName,
        role: u.role,
        phone: u.phone,
        active: u.active,
        email: u.email,
        profile: u,
      }))
    : staffUsers.map((u) => ({ ...u, profile: undefined as CloudUserProfile | undefined }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-[#f1f5f9]">
            إدارة المستخدمين وتعديل الأدوار
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94a3b8] mt-0.5">
            إضافة أعضاء جدد باسم مستخدم وكلمة مرور وتحديد دور وصلاحيات كل عضو مباشرة من المدير
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#162032] border border-transparent dark:border-[#1e293b]">
            <button
              type="button"
              onClick={() => setTab('members')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'members'
                  ? 'bg-white dark:bg-[#0b0f17] text-slate-900 dark:text-[#f59e0b] shadow-sm'
                  : 'text-slate-600 dark:text-[#94a3b8]'
              }`}
            >
              الأعضاء والأدوار ({displayList.length})
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setTab('permissions')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === 'permissions'
                    ? 'bg-white dark:bg-[#0b0f17] text-slate-900 dark:text-[#f59e0b] shadow-sm'
                    : 'text-slate-600 dark:text-[#94a3b8]'
                }`}
              >
                قائمة صلاحيات الأدوار
              </button>
            )}
          </div>
          {isAdmin && (
            <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}>
              <Plus className="w-4 h-4" />
              <span>إضافة مستخدم (باسم وباسورد)</span>
            </button>
          )}
        </div>
      </div>

      {tab === 'members' ? (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead className="bg-slate-50 dark:bg-[#111827] text-xs text-slate-500 dark:text-[#94a3b8] border-b border-slate-200 dark:border-[#1e293b]">
              <tr>
                <th className="py-3.5 px-5 text-right font-bold">العضو</th>
                <th className="py-3.5 px-4 text-right font-bold">اسم المستخدم / الحساب</th>
                <th className="py-3.5 px-4 text-right font-bold">الدور المعتمد</th>
                <th className="py-3.5 px-4 text-center font-bold">الحالة</th>
                {isAdmin && <th className="py-3.5 px-4 text-center font-bold">التحكم السريع</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1e293b]">
              {displayList.map((u) => {
                const isActive = u.id === activeUserId;
                const rMeta = ROLE_META[u.role];
                const isBusy = updatingUid === u.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-[#162032]/50 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900 dark:text-[#f1f5f9] flex items-center gap-2">
                        <span>{u.fullName}</span>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-[#f59e0b]">
                            <Check className="w-3.5 h-3.5" /> أنت
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-[#94a3b8] mt-0.5">{rMeta.desc}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-mono text-xs text-slate-800 dark:text-[#f1f5f9]" dir="ltr">{u.username}</div>
                      {u.email && (
                        <div className="font-mono text-[11px] text-slate-500 dark:text-[#94a3b8]" dir="ltr">{u.email}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {isAdmin && u.profile ? (
                        <select
                          aria-label={`تغيير دور ${u.fullName}`}
                          disabled={isBusy || u.id === activeUserId}
                          className="rounded-lg border border-slate-300 dark:border-[#1e293b] bg-white dark:bg-[#0b0f17] px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-[#f59e0b] focus:border-[#f59e0b] focus:outline-none disabled:opacity-60"
                          value={u.role}
                          onChange={async (e) => {
                            const nextRole = e.target.value as UserRole;
                            setUpdatingUid(u.id);
                            try {
                              await onUpdateUserRole(u.profile!, nextRole, u.active);
                            } finally {
                              setUpdatingUid(null);
                            }
                          }}
                        >
                          {USER_ROLES.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      ) : (
                        <span className={`text-xs font-bold ${rMeta.colorClass}`}>{u.role}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-md text-xs font-bold border ${
                          u.active
                            ? 'bg-emerald-50 dark:bg-[#10b981]/10 border-emerald-200 dark:border-[#10b981]/30 text-emerald-700 dark:text-[#10b981]'
                            : 'bg-rose-50 dark:bg-[#f43f5e]/10 border-rose-200 dark:border-[#f43f5e]/30 text-rose-700 dark:text-[#f43f5e]'
                        }`}
                      >
                        {u.active ? 'مفعّل' : 'موقوف'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="py-3.5 px-4 text-center">
                        {u.profile && u.id !== activeUserId ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={async () => {
                              setUpdatingUid(u.id);
                              try {
                                await onUpdateUserRole(u.profile!, u.role, !u.active);
                              } finally {
                                setUpdatingUid(null);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                              u.active
                                ? 'border-rose-200 dark:border-[#f43f5e]/30 text-rose-600 dark:text-[#f43f5e] hover:bg-rose-50 dark:hover:bg-[#f43f5e]/10'
                                : 'border-emerald-200 dark:border-[#10b981]/30 text-emerald-600 dark:text-[#10b981] hover:bg-emerald-50 dark:hover:bg-[#10b981]/10'
                            }`}
                          >
                            {u.active ? 'إيقاف الحساب' : 'تفعيل الحساب'}
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">الحساب الحالي</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-[#94a3b8]">
              <ShieldCheck className="w-4 h-4 text-[#f59e0b]" />
              <span>حدد الصفحات المسموح بها لكل دور. يتم التحديث فوراً لدى جميع المستخدمين.</span>
            </div>
            <button type="button" disabled={savingPerms} onClick={handleSavePerms} className={btnPrimary}>
              <Save className="w-4 h-4" />
              <span>{savingPerms ? 'جاري الحفظ...' : 'حفظ تعديلات الأدوار'}</span>
            </button>
          </div>
          <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] overflow-x-auto">
            <table className="w-full text-xs min-w-[780px]">
              <thead className="bg-slate-50 dark:bg-[#111827] border-b border-slate-200 dark:border-[#1e293b] text-slate-600 dark:text-[#94a3b8]">
                <tr>
                  <th className="py-3 px-4 text-right font-bold sticky right-0 bg-slate-50 dark:bg-[#111827]">القسم / الصفحة</th>
                  {USER_ROLES.map((r) => (
                    <th key={r} className="py-3 px-2.5 text-center font-bold whitespace-nowrap">{r}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1e293b]">
                {EDITABLE_PAGES.map((pid) => (
                  <tr key={pid} className="hover:bg-slate-50/70 dark:hover:bg-[#162032]/50">
                    <td className="py-2.5 px-4 font-bold text-slate-800 dark:text-[#f1f5f9] sticky right-0 bg-white dark:bg-[#111827] whitespace-nowrap">
                      {PAGE_META[pid].short}
                    </td>
                    {USER_ROLES.map((r) => {
                      const checked = (draftPerms[r] || []).includes(pid);
                      const locked = r === 'مدير عام' && (pid === 'dashboard' || pid === 'users');
                      return (
                        <td key={`${pid}-${r}`} className="py-2.5 px-2.5 text-center">
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => togglePerm(r, pid)}
                            aria-label={`${r} - ${PAGE_META[pid].short}`}
                            className={`w-6 h-6 rounded-md inline-flex items-center justify-center border transition-colors cursor-pointer disabled:opacity-60 ${
                              checked
                                ? 'bg-[#f59e0b] border-[#f59e0b] text-slate-950'
                                : 'bg-transparent border-slate-300 dark:border-[#1e293b] text-transparent hover:border-[#f59e0b]/50'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add User With Username + Password + Role */}
      <Modal
        open={modalOpen}
        title="إضافة مستخدم جديد وتحديد دوره"
        subtitle="ينشئ حساب دخول حقيقي باسم مستخدم وكلمة مرور دون تسجيل خروجك"
        onClose={() => {
          setModalOpen(false);
          setFormErr(null);
        }}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmitNewUser} className="space-y-3.5">
          {formErr && (
            <div className="rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 p-3 text-xs text-rose-700 dark:text-rose-300">
              {formErr}
            </div>
          )}
          <div>
            <label className={labelCls}>الاسم الكامل *</label>
            <input
              required
              className={inputCls}
              placeholder="مثال: أحمد علي"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>اسم المستخدم للدخول *</label>
              <input
                required
                dir="ltr"
                className={`${inputCls} font-mono text-xs`}
                placeholder="ahmed_ali"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>الدور / الصلاحية *</label>
              <select
                className={inputCls}
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>كلمة المرور (6 أحرف فأكثر) *</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                required
                minLength={6}
                type="password"
                dir="ltr"
                className={`${inputCls} pr-9 font-mono text-xs`}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>بريد إلكتروني (اختياري)</label>
              <input
                type="email"
                dir="ltr"
                className={`${inputCls} font-mono text-xs`}
                placeholder="اختياري"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>رقم الهاتف</label>
              <input
                dir="ltr"
                className={`${inputCls} font-mono text-xs`}
                placeholder="010..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 dark:bg-[#0b0f17] border border-slate-200 dark:border-[#1e293b] p-2.5 text-[11px] text-slate-500 dark:text-[#94a3b8] flex items-start gap-2">
            <Lock className="w-3.5 h-3.5 text-[#f59e0b] shrink-0 mt-0.5" />
            <span>
              كلمة المرور تُحفظ مشفرة داخل نظام المصادقة فقط ولا تُخزن كنص عادي في قاعدة البيانات.
            </span>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" disabled={submitting} className={btnPrimary}>
              <UserCheck className="w-4 h-4" />
              <span>{submitting ? 'جاري الإنشاء...' : 'إنشاء الحساب وتعيين الدور'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
