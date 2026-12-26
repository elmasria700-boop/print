import React, { useState } from 'react';
import { Clock, KeyRound, LogIn, LogOut, Megaphone, Send, ShieldAlert, User } from 'lucide-react';
import { LOGIN_BG_PRESETS, USER_ROLES } from '../constants';
import { nowDateTimeStr } from '../lib/format';
import type { PublicLoginConfig, RegistrationRequest, UserRole } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { btnPrimary, btnSecondary, inputCls, labelCls } from './ui/Primitives';

export function LoginScreen({
  config,
  authLoading,
  signedInEmail,
  signedInUid,
  existingRequest,
  errorText,
  onGoogleSignIn,
  onPasswordSignIn,
  onSignOut,
  onSubmitRequest,
}: {
  config: PublicLoginConfig;
  authLoading: boolean;
  signedInEmail: string | null;
  signedInUid: string | null;
  existingRequest: RegistrationRequest | null;
  errorText: string | null;
  onGoogleSignIn: () => void;
  onPasswordSignIn: (identifier: string, password: string) => Promise<void>;
  onSignOut: () => void;
  onSubmitRequest: (req: RegistrationRequest) => Promise<void>;
}) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [signingInPass, setSigningInPass] = useState(false);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [desiredRole, setDesiredRole] = useState<UserRole>('استقبال');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const presetCss =
    LOGIN_BG_PRESETS[config.loginBgPreset]?.css ||
    'radial-gradient(circle at 80% 15%, rgba(245,158,11,0.12), transparent 45%), #0b0f17';
  const hasCustomImage = config.loginBgPreset === 'custom' && !!config.loginBgUrl.trim();
  const blurPx = Math.max(0, Math.min(30, config.loginBgBlur || 0));
  const overlayAlpha = Math.max(0, Math.min(90, config.loginBgOverlay ?? 62)) / 100;
  const logoSrc = config.loginLogoUrl?.trim() || '/app-logo.jpg';
  const showAdminNotice = !!config.adminNoticeEnabled && !!config.adminNoticeMessage?.trim();

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return;
    setSigningInPass(true);
    try {
      await onPasswordSignIn(identifier.trim(), password);
    } finally {
      setSigningInPass(false);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signedInUid || !signedInEmail || !fullName.trim() || !username.trim()) return;
    setSubmitting(true);
    try {
      await onSubmitRequest({
        uid: signedInUid,
        email: signedInEmail,
        fullName: fullName.trim(),
        username: username.trim().toLowerCase().replace(/\s+/g, '_'),
        phone: phone.trim(),
        desiredRole,
        note: note.trim(),
        status: 'pending',
        createdAt: nowDateTimeStr(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen relative flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-[#0b0f17]"
      dir="rtl"
    >
      {/* Background Layer */}
      <div
        className="absolute inset-0 bg-cover bg-center scale-105"
        style={
          hasCustomImage
            ? { backgroundImage: `url("${config.loginBgUrl}")`, filter: blurPx ? `blur(${blurPx}px)` : undefined }
            : { background: presetCss }
        }
      />
      <div
        className="absolute inset-0"
        style={{ backgroundColor: `rgba(11, 15, 23, ${overlayAlpha})` }}
      />

      {/* Top-left install shortcut */}
      <div className="fixed top-4 left-4 z-20">
        <PWAInstallButton />
      </div>

      {/* Clean Login Card */}
      <div className="relative z-10 w-full max-w-[400px] rounded-2xl bg-[#111827]/92 backdrop-blur-md border border-[#1e293b] shadow-2xl p-6 sm:p-7 space-y-5">
        <div className="text-center space-y-3">
          <div
            className={`w-24 h-24 mx-auto overflow-hidden border border-[#f59e0b]/40 bg-[#0b0f17] shadow-[0_8px_28px_rgba(245,158,11,0.22)] ${
              config.loginLogoShape === 'circle' ? 'rounded-full' : 'rounded-2xl'
            }`}
          >
            <img
              src={logoSrc}
              alt={config.companyName}
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="text-xl font-black text-[#f1f5f9] tracking-tight">
            {config.companyName}
          </h1>
        </div>

        {/* Admin Broadcast Notice */}
        {showAdminNotice && (
          <div className="rounded-xl border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-3.5 py-2.5 text-xs text-amber-200 flex items-start gap-2 leading-relaxed">
            <Megaphone className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" />
            <span>{config.adminNoticeMessage}</span>
          </div>
        )}

        {errorText && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300 flex items-start gap-2 leading-relaxed">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorText}</span>
          </div>
        )}

        {authLoading ? (
          <div className="py-8 text-center text-sm text-[#94a3b8]">جاري التحقق...</div>
        ) : !signedInUid ? (
          <div className="space-y-4">
            <form onSubmit={handlePasswordSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#94a3b8] mb-1">
                  اسم المستخدم
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#64748b] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    required
                    type="text"
                    autoComplete="username"
                    dir="ltr"
                    className="w-full rounded-lg border border-[#1e293b] bg-[#0b0f17] pl-3 pr-9 py-2.5 text-xs font-mono text-left text-[#f1f5f9] placeholder:text-[#475569] focus:outline-none focus:ring-2 focus:ring-[#f59e0b]/40 focus:border-[#f59e0b]"
                    placeholder="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#94a3b8] mb-1">
                  كلمة المرور
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#64748b] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    required
                    type="password"
                    autoComplete="current-password"
                    dir="ltr"
                    className="w-full rounded-lg border border-[#1e293b] bg-[#0b0f17] pl-3 pr-9 py-2.5 text-xs font-mono text-left text-[#f1f5f9] placeholder:text-[#475569] focus:outline-none focus:ring-2 focus:ring-[#f59e0b]/40 focus:border-[#f59e0b]"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={signingInPass}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#f59e0b] hover:bg-[#d97706] text-slate-950 text-sm font-black transition-colors cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{signingInPass ? 'جاري الدخول...' : 'تسجيل الدخول'}</span>
              </button>
            </form>

            <div className="flex items-center gap-3 text-[11px] text-[#64748b]">
              <div className="flex-1 h-px bg-[#1e293b]" />
              <span>أو</span>
              <div className="flex-1 h-px bg-[#1e293b]" />
            </div>

            <button
              type="button"
              onClick={onGoogleSignIn}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-[#1e293b] bg-[#162032] hover:border-[#f59e0b]/50 text-[#f1f5f9] text-sm font-semibold transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-[#f59e0b]" />
              <span>الدخول بحساب Google</span>
            </button>
          </div>
        ) : existingRequest?.status === 'pending' ? (
          <div className="space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/15 text-[#f59e0b] flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#f1f5f9]">طلبك قيد المراجعة</h2>
              <p className="text-xs text-[#94a3b8]">
                {existingRequest.fullName} — {existingRequest.desiredRole}
              </p>
            </div>
            <button type="button" onClick={onSignOut} className={`${btnSecondary} w-full`}>
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        ) : existingRequest?.status === 'rejected' ? (
          <div className="space-y-4 text-center">
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 text-xs text-rose-300">
              تم رفض الطلب. يرجى التواصل مع الإدارة.
            </div>
            <button type="button" onClick={onSignOut} className={`${btnSecondary} w-full`}>
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        ) : !config.allowRegistrationRequests ? (
          <div className="space-y-4 text-center">
            <div className="rounded-xl bg-[#0b0f17] border border-[#1e293b] p-4 text-xs text-[#94a3b8]">
              طلبات الاشتراك متوقفة حالياً.
            </div>
            <button type="button" onClick={onSignOut} className={`${btnSecondary} w-full`}>
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleRequestSubmit} className="space-y-3">
            <div className="text-center pb-1">
              <div className="text-sm font-bold text-[#f1f5f9]">طلب اشتراك جديد</div>
              <div className="text-[11px] font-mono text-[#94a3b8] mt-0.5">{signedInEmail}</div>
            </div>
            <div>
              <label className={labelCls}>الاسم الكامل *</label>
              <input
                required
                className={inputCls}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: أحمد علي"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>اسم المستخدم *</label>
                <input
                  required
                  className={inputCls}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ahmed_ali"
                  dir="ltr"
                />
              </div>
              <div>
                <label className={labelCls}>الدور المطلوب</label>
                <select
                  className={inputCls}
                  value={desiredRole}
                  onChange={(e) => setDesiredRole(e.target.value as UserRole)}
                >
                  {USER_ROLES.filter((r) => r !== 'مدير عام').map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>الهاتف</label>
              <input
                className={inputCls}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01012345678"
                dir="ltr"
              />
            </div>
            <div>
              <label className={labelCls}>ملاحظة (اختياري)</label>
              <textarea
                rows={2}
                className={inputCls}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button type="submit" disabled={submitting} className={`${btnPrimary} flex-1`}>
                <Send className="w-4 h-4" />
                <span>{submitting ? 'جاري الإرسال...' : 'إرسال الطلب'}</span>
              </button>
              <button type="button" onClick={onSignOut} className={btnSecondary}>
                خروج
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
