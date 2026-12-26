import React, { useRef, useState } from 'react';
import {
  BellRing,
  Check,
  CloudUpload,
  Image as ImageIcon,
  Layers,
  Megaphone,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  ALL_STATUSES,
  LOGIN_BG_PRESETS,
  PAGE_META,
  USER_ROLES,
  WORKFLOW_STATUSES,
} from '../../constants';
import type { GlobalCloudSettings } from '../../lib/cloudSync';
import { uid } from '../../lib/format';
import type {
  CloudUserProfile,
  CustomOrderField,
  CustomStage,
  GlobalAlertRule,
  OrderStatus,
  PageId,
  PublicLoginConfig,
  RegistrationRequest,
  StaffDirectoryEntry,
  UserInvite,
  UserRole,
} from '../../types';
import { btnPrimary, btnSecondary, inputCls, labelCls } from '../ui/Primitives';

type Tab = 'login_ui' | 'requests_users' | 'modules' | 'dynamic_rules' | 'migrate';

const ALL_PAGES: PageId[] = [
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
  'trash',
];

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 960;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('تعذر معالجة الصورة'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.68));
      };
      img.onerror = () => reject(new Error('ملف الصورة غير صالح'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
    reader.readAsDataURL(file);
  });
}

function compressLogoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 256;
        const scale = Math.max(img.width, img.height) > maxSize ? maxSize / Math.max(img.width, img.height) : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('تعذر معالجة الشعار'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('ملف الشعار غير صالح'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الشعار'));
    reader.readAsDataURL(file);
  });
}

export function ControlPanelPage({
  publicConfig,
  globalSettings,
  cloudUsers,
  staffDirectory,
  requests,
  invites = [],
  onSavePublicConfig,
  onSaveGlobalSettings,
  onCreateInvite,
  onRevokeInvite,
  onDeleteInvite,
  onApproveRequest,
  onRejectRequest,
  onUpdateUserRole,
  onMigrateLocalData,
  onToast,
}: {
  publicConfig: PublicLoginConfig;
  globalSettings: GlobalCloudSettings;
  cloudUsers: CloudUserProfile[];
  staffDirectory: StaffDirectoryEntry[];
  requests: RegistrationRequest[];
  invites?: UserInvite[];
  onSavePublicConfig: (next: PublicLoginConfig) => Promise<void>;
  onSaveGlobalSettings: (next: GlobalCloudSettings) => Promise<void>;
  onCreateInvite: (invite: { email: string; fullName: string; username: string; phone: string; role: UserRole }) => Promise<void>;
  onRevokeInvite: (inviteId: string) => Promise<void>;
  onDeleteInvite: (inviteId: string) => Promise<void>;
  onApproveRequest: (req: RegistrationRequest, role: UserRole, username: string) => Promise<void>;
  onRejectRequest: (uid: string) => Promise<void>;
  onUpdateUserRole: (profile: CloudUserProfile, role: UserRole, active: boolean) => Promise<void>;
  onMigrateLocalData: () => Promise<void>;
  onToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [tab, setTab] = useState<Tab>('login_ui');
  const [loginCfg, setLoginCfg] = useState<PublicLoginConfig>(publicConfig);
  const [settings, setSettings] = useState<GlobalCloudSettings>(globalSettings);
  const [saving, setSaving] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const imgRef = useRef<HTMLInputElement | null>(null);
  const logoRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setLoginCfg(publicConfig);
  }, [publicConfig]);

  React.useEffect(() => {
    setSettings(globalSettings);
  }, [globalSettings]);

  // Direct email invite form state
  const [invEmail, setInvEmail] = useState('');
  const [invName, setInvName] = useState('');
  const [invUsername, setInvUsername] = useState('');
  const [invPhone, setInvPhone] = useState('');
  const [invRole, setInvRole] = useState<UserRole>('استقبال');
  const [invSubmitting, setInvSubmitting] = useState(false);

  // Per-request role selection
  const [reqRoles, setReqRoles] = useState<Record<string, UserRole>>({});
  const [reqUsernames, setReqUsernames] = useState<Record<string, string>>({});

  // Custom field form
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<CustomOrderField['type']>('text');
  const [newFieldOpts, setNewFieldOpts] = useState('');

  // Custom stage form
  const [newStageLabel, setNewStageLabel] = useState('');
  const [newStageColor, setNewStageColor] = useState('#0ea5e9');

  // Global alert rule form
  const [ruleStage, setRuleStage] = useState<OrderStatus>('بانتظار الحسابات');
  const [ruleRole, setRuleRole] = useState<UserRole | 'ALL'>('مدير عام');
  const [ruleUserId, setRuleUserId] = useState('ALL');
  const [ruleMsg, setRuleMsg] = useState('وصلت الفاتورة إلى المرحلة المحددة وتحتاج إلى مراجعتك');

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  const handleUploadBg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      if (dataUrl.length > 240000) {
        onToast('الصورة كبيرة جداً — جرّب صورة أصغر أو ضع رابط صورة مباشر', 'error');
        return;
      }
      setLoginCfg((prev) => ({ ...prev, loginBgPreset: 'custom', loginBgUrl: dataUrl }));
      onToast('تم ضغط الصورة وتطبيقها في المعاينة — اضغط حفظ لتثبيتها');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'تعذر رفع الصورة', 'error');
    }
    e.target.value = '';
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressLogoToDataUrl(file);
      if (dataUrl.length > 185000) {
        onToast('الشعار كبير جداً — استخدم صورة أصغر أو رابطاً مباشراً', 'error');
        return;
      }
      setLoginCfg((prev) => ({ ...prev, loginLogoUrl: dataUrl }));
      onToast('تم تجهيز الشعار في المعاينة — اضغط حفظ لتثبيته في شاشة الدخول');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'تعذر رفع الشعار', 'error');
    }
    e.target.value = '';
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailClean = invEmail.trim().toLowerCase();
    if (!emailClean || !emailClean.includes('@') || !invName.trim() || !invUsername.trim()) {
      onToast('يرجى إدخال بريد إلكتروني صحيح واسم كامل واسم مستخدم', 'error');
      return;
    }
    setInvSubmitting(true);
    try {
      await onCreateInvite({
        email: emailClean,
        fullName: invName.trim(),
        username: invUsername.trim(),
        phone: invPhone.trim(),
        role: invRole,
      });
      setInvEmail('');
      setInvName('');
      setInvUsername('');
      setInvPhone('');
      setInvRole('استقبال');
    } finally {
      setInvSubmitting(false);
    }
  };

  const handleSaveLogin = async () => {
    setSaving(true);
    try {
      await onSavePublicConfig(loginCfg);
      onToast('تم حفظ إعدادات وخلفية شاشة الدخول سحابياً');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (next: GlobalCloudSettings = settings) => {
    setSaving(true);
    try {
      await onSaveGlobalSettings(next);
      onToast('تم حفظ إعدادات النظام السحابية بنجاح');
    } finally {
      setSaving(false);
    }
  };

  const toggleModule = (pageId: PageId) => {
    const disabled = settings.disabledModules || [];
    const next = disabled.includes(pageId)
      ? disabled.filter((x) => x !== pageId)
      : [...disabled, pageId];
    setSettings({ ...settings, disabledModules: next });
  };

  const addCustomField = () => {
    if (!newFieldLabel.trim()) return;
    const f: CustomOrderField = {
      id: uid('fld'),
      label: newFieldLabel.trim(),
      type: newFieldType,
      options:
        newFieldType === 'select'
          ? newFieldOpts.split(',').map((s) => s.trim()).filter(Boolean)
          : undefined,
    };
    setSettings({ ...settings, customOrderFields: [...(settings.customOrderFields || []), f] });
    setNewFieldLabel('');
    setNewFieldOpts('');
  };

  const addCustomStage = () => {
    if (!newStageLabel.trim()) return;
    const st: CustomStage = { id: uid('stg'), label: newStageLabel.trim(), color: newStageColor };
    setSettings({ ...settings, customStages: [...(settings.customStages || []), st] });
    setNewStageLabel('');
  };

  const addAlertRule = () => {
    const r: GlobalAlertRule = {
      id: uid('rule'),
      enabled: true,
      onStage: ruleStage,
      targetUserId: ruleUserId,
      targetRole: ruleRole,
      message: ruleMsg.trim() || `وصلت الفاتورة إلى مرحلة «${ruleStage}»`,
    };
    setSettings({ ...settings, globalAlertRules: [...(settings.globalAlertRules || []), r] });
  };

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'login_ui', label: 'شاشة الدخول والخلفية', icon: ImageIcon },
    { id: 'requests_users', label: `الاشتراكات والمستخدمين (${pendingRequests.length})`, icon: UserCheck },
    { id: 'modules', label: 'إدارة الأقسام', icon: Layers },
    { id: 'dynamic_rules', label: 'الحقول وقواعد التنبيه', icon: BellRing },
    { id: 'migrate', label: 'نقل البيانات للسحابة', icon: CloudUpload },
  ];

  const previewPreset = LOGIN_BG_PRESETS[loginCfg.loginBgPreset]?.css || LOGIN_BG_PRESETS['royal-navy'].css;
  const previewCustom = loginCfg.loginBgPreset === 'custom' && !!loginCfg.loginBgUrl.trim();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-amber-600" />
          <span>لوحة التحكم الشاملة بالنظام</span>
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          تحكم كامل للمدير في خلفية شاشة الدخول، طلبات الاشتراك، أدوار المستخدمين، الأقسام، الحقول المخصصة، وقواعد تنبيهات الفواتير
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 w-fit max-w-full">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'login_ui' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3.5">
            <div>
              <label className={labelCls}>اسم النظام الظاهر في الدخول</label>
              <input
                className={inputCls}
                value={loginCfg.companyName}
                onChange={(e) => setLoginCfg({ ...loginCfg, companyName: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>عنوان الترحيب</label>
              <input
                className={inputCls}
                value={loginCfg.loginWelcomeTitle}
                onChange={(e) => setLoginCfg({ ...loginCfg, loginWelcomeTitle: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>النص الترحيبي الفرعي</label>
              <textarea
                rows={2}
                className={inputCls}
                value={loginCfg.loginWelcomeSubtitle}
                onChange={(e) => setLoginCfg({ ...loginCfg, loginWelcomeSubtitle: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>خلفية شاشة الدخول</label>
              <select
                className={inputCls}
                value={loginCfg.loginBgPreset}
                onChange={(e) =>
                  setLoginCfg({
                    ...loginCfg,
                    loginBgPreset: e.target.value as PublicLoginConfig['loginBgPreset'],
                  })
                }
              >
                {(Object.keys(LOGIN_BG_PRESETS) as PublicLoginConfig['loginBgPreset'][]).map((k) => (
                  <option key={k} value={k}>{LOGIN_BG_PRESETS[k].label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className={labelCls}>رابط صورة مخصصة أو رفع صورة من جهازك</label>
              <input
                className={inputCls}
                dir="ltr"
                placeholder="https://... أو ارفع صورة بالزر بالأسفل"
                value={loginCfg.loginBgUrl.startsWith('data:') ? '(صورة مرفوعة ومضغوطة محلياً)' : loginCfg.loginBgUrl}
                onChange={(e) =>
                  setLoginCfg({ ...loginCfg, loginBgPreset: 'custom', loginBgUrl: e.target.value })
                }
              />
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => imgRef.current?.click()} className={btnSecondary}>
                  <ImageIcon className="w-4 h-4" />
                  <span>رفع صورة خلفية</span>
                </button>
                <input ref={imgRef} type="file" accept="image/*" onChange={handleUploadBg} className="hidden" />
                {loginCfg.loginBgUrl && (
                  <button
                    type="button"
                    onClick={() => setLoginCfg({ ...loginCfg, loginBgPreset: 'royal-navy', loginBgUrl: '' })}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    إزالة الصورة
                  </button>
                )}
              </div>
            </div>
            <div className="space-y-2 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
              <label className={labelCls}>شعار (لوجو) شاشة الدخول فقط</label>
              <input
                className={inputCls}
                dir="ltr"
                placeholder="https://... رابط صورة الشعار أو ارفع من جهازك"
                value={(loginCfg.loginLogoUrl || '').startsWith('data:') ? '(شعار مرفوع ومضغوط محلياً)' : (loginCfg.loginLogoUrl || '')}
                onChange={(e) => setLoginCfg({ ...loginCfg, loginLogoUrl: e.target.value })}
              />
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => logoRef.current?.click()} className={btnSecondary}>
                  <ImageIcon className="w-4 h-4" />
                  <span>رفع شعار جديد</span>
                </button>
                <input ref={logoRef} type="file" accept="image/*" onChange={handleUploadLogo} className="hidden" />
                <select
                  className={`${inputCls} w-36 py-1.5 text-xs`}
                  value={loginCfg.loginLogoShape || 'rounded'}
                  onChange={(e) =>
                    setLoginCfg({ ...loginCfg, loginLogoShape: e.target.value as 'rounded' | 'circle' })
                  }
                >
                  <option value="rounded">إطار مربع ناعم</option>
                  <option value="circle">إطار دائري</option>
                </select>
                {loginCfg.loginLogoUrl && (
                  <button
                    type="button"
                    onClick={() => setLoginCfg({ ...loginCfg, loginLogoUrl: '' })}
                    className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    استعادة الافتراضي
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                يظهر هذا الشعار في شاشة الدخول فقط، بينما يبقى الشعار الافتراضي داخل النظام.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>درجة الضبابية ({loginCfg.loginBgBlur}px)</label>
                <input
                  type="range"
                  min={0}
                  max={20}
                  className="w-full accent-amber-600"
                  value={loginCfg.loginBgBlur}
                  onChange={(e) => setLoginCfg({ ...loginCfg, loginBgBlur: Number(e.target.value) })}
                />
              </div>
              <div>
                <label className={labelCls}>درجة التعتيم ({loginCfg.loginBgOverlay}%)</label>
                <input
                  type="range"
                  min={10}
                  max={85}
                  className="w-full accent-amber-600"
                  value={loginCfg.loginBgOverlay}
                  onChange={(e) => setLoginCfg({ ...loginCfg, loginBgOverlay: Number(e.target.value) })}
                />
              </div>
            </div>
            {/* Admin Broadcast Notice (shown on Login Screen & inside App) */}
            <div className="space-y-2 p-3 rounded-lg border border-amber-300/60 dark:border-[#f59e0b]/35 bg-amber-50/50 dark:bg-[#f59e0b]/[0.06]">
              <label className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-[#f59e0b] cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!loginCfg.adminNoticeEnabled}
                  onChange={(e) =>
                    setLoginCfg({ ...loginCfg, adminNoticeEnabled: e.target.checked })
                  }
                  className="accent-[#f59e0b]"
                />
                <Megaphone className="w-3.5 h-3.5" />
                <span>إظهار رسالة تنبيه من المدير عند الدخول وداخل النظام</span>
              </label>
              <textarea
                rows={2}
                maxLength={400}
                className={inputCls}
                value={loginCfg.adminNoticeMessage || ''}
                onChange={(e) =>
                  setLoginCfg({ ...loginCfg, adminNoticeMessage: e.target.value })
                }
                placeholder="مثال: اجتماع الفريق الساعة 2 ظهراً — يرجى إنهاء طلبات اليوم أولاً..."
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={loginCfg.allowRegistrationRequests}
                onChange={(e) =>
                  setLoginCfg({ ...loginCfg, allowRegistrationRequests: e.target.checked })
                }
                className="accent-amber-600"
              />
              <span>السماح للمستخدمين الجدد بتقديم طلبات اشتراك</span>
            </label>
            <button type="button" disabled={saving} onClick={handleSaveLogin} className={btnPrimary}>
              <Save className="w-4 h-4" />
              <span>{saving ? 'جاري الحفظ...' : 'حفظ شاشة الدخول'}</span>
            </button>
          </div>

          {/* Live Preview */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden h-80 sm:h-96 relative flex items-center justify-center p-6">
            <div
              className="absolute inset-0 bg-cover bg-center scale-105"
              style={
                previewCustom
                  ? {
                      backgroundImage: `url("${loginCfg.loginBgUrl}")`,
                      filter: loginCfg.loginBgBlur ? `blur(${loginCfg.loginBgBlur}px)` : undefined,
                    }
                  : { background: previewPreset }
              }
            />
            <div
              className="absolute inset-0"
              style={{ backgroundColor: `rgba(2, 6, 23, ${(loginCfg.loginBgOverlay ?? 55) / 100})` }}
            />
            <div className="relative z-10 w-full max-w-xs rounded-xl bg-[#111827]/95 border border-[#1e293b] p-5 text-center space-y-3 shadow-xl text-[#f1f5f9]">
              <div
                className={`w-16 h-16 mx-auto overflow-hidden border border-[#f59e0b]/40 bg-[#0b0f17] ${
                  loginCfg.loginLogoShape === 'circle' ? 'rounded-full' : 'rounded-xl'
                }`}
              >
                <img
                  src={loginCfg.loginLogoUrl?.trim() || '/app-logo.jpg'}
                  alt="معاينة الشعار"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-sm font-black">{loginCfg.companyName}</div>
              {loginCfg.adminNoticeEnabled && loginCfg.adminNoticeMessage?.trim() && (
                <div className="rounded-lg bg-[#f59e0b]/15 border border-[#f59e0b]/35 px-2.5 py-1.5 text-[10px] text-amber-200 leading-relaxed">
                  {loginCfg.adminNoticeMessage}
                </div>
              )}
              <div className="py-1.5 rounded-lg bg-[#f59e0b] text-slate-950 text-[11px] font-black">
                تسجيل الدخول
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'requests_users' && (
        <div className="space-y-5">
          {/* Direct Email Member Invite */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-amber-600" />
                <span>إضافة عضو جديد مباشرة بالبريد الإلكتروني</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                أضف إيميل العضو وحدد دوره مسبقاً — بمجرد تسجيل دخوله عبر Google بنفس الإيميل سيتم تفعيله تلقائياً بدون انتظار.
              </p>
            </div>
            <form onSubmit={handleInviteSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
              <div className="lg:col-span-2">
                <label className={labelCls}>البريد الإلكتروني (Gmail) *</label>
                <input
                  type="email"
                  required
                  dir="ltr"
                  className={inputCls}
                  value={invEmail}
                  onChange={(e) => setInvEmail(e.target.value)}
                  placeholder="member@gmail.com"
                />
              </div>
              <div>
                <label className={labelCls}>الاسم الكامل *</label>
                <input
                  required
                  className={inputCls}
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  placeholder="أحمد محمود"
                />
              </div>
              <div>
                <label className={labelCls}>اسم المستخدم *</label>
                <input
                  required
                  dir="ltr"
                  className={inputCls}
                  value={invUsername}
                  onChange={(e) => setInvUsername(e.target.value)}
                  placeholder="ahmed_m"
                />
              </div>
              <div>
                <label className={labelCls}>الدور</label>
                <select
                  className={inputCls}
                  value={invRole}
                  onChange={(e) => setInvRole(e.target.value as UserRole)}
                >
                  {USER_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div>
                <button type="submit" disabled={invSubmitting} className={`${btnPrimary} w-full`}>
                  <Plus className="w-4 h-4" />
                  <span>{invSubmitting ? 'جاري...' : 'إضافة عضو'}</span>
                </button>
              </div>
            </form>

            {invites.length > 0 && (
              <div className="overflow-x-auto pt-2 border-t border-slate-100 dark:border-slate-800">
                <table className="w-full text-xs min-w-[620px]">
                  <thead className="text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2 text-right font-semibold">العضو</th>
                      <th className="py-2 text-right font-semibold">البريد</th>
                      <th className="py-2 text-right font-semibold">الدور</th>
                      <th className="py-2 text-center font-semibold">الحالة</th>
                      <th className="py-2 text-center font-semibold">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {invites.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2 font-semibold">{inv.fullName} ({inv.username})</td>
                        <td className="py-2 font-mono">{inv.email}</td>
                        <td className="py-2">{inv.role}</td>
                        <td className="py-2 text-center">
                          <span
                            className={`px-2 py-0.5 rounded font-semibold ${
                              inv.status === 'claimed'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                : inv.status === 'revoked'
                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                            }`}
                          >
                            {inv.status === 'claimed' ? 'مفعّل' : inv.status === 'revoked' ? 'ملغاة' : 'بانتظار الدخول'}
                          </span>
                        </td>
                        <td className="py-2 text-center">
                          <div className="inline-flex items-center gap-1">
                            {inv.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => onRevokeInvite(inv.id)}
                                className="px-2 py-1 rounded text-[11px] font-semibold text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                              >
                                إلغاء
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteInvite(inv.id)}
                              className="p-1 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              title="حذف الدعوة"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              طلبات الاشتراك بانتظار موافقتك ({pendingRequests.length})
            </h3>
            {pendingRequests.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد طلبات اشتراك معلقة حالياً.</p>
            ) : (
              <div className="space-y-3">
                {pendingRequests.map((req) => (
                  <div
                    key={req.uid}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-[200px]">
                      <div className="font-bold text-sm">{req.fullName}</div>
                      <div className="text-xs font-mono text-slate-500">{req.email}</div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        الدور المطلوب: {req.desiredRole} {req.phone ? `· ${req.phone}` : ''}
                      </div>
                      {req.note && <div className="text-[11px] text-slate-500 mt-0.5">{req.note}</div>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        className={`${inputCls} w-32 py-1.5 text-xs`}
                        dir="ltr"
                        value={reqUsernames[req.uid] ?? req.username}
                        onChange={(e) => setReqUsernames({ ...reqUsernames, [req.uid]: e.target.value })}
                        placeholder="اسم المستخدم"
                      />
                      <select
                        className={`${inputCls} w-36 py-1.5 text-xs`}
                        value={reqRoles[req.uid] ?? req.desiredRole}
                        onChange={(e) => setReqRoles({ ...reqRoles, [req.uid]: e.target.value as UserRole })}
                      >
                        {USER_ROLES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          onApproveRequest(
                            req,
                            reqRoles[req.uid] ?? req.desiredRole,
                            reqUsernames[req.uid] ?? req.username
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> موافقة
                      </button>
                      <button
                        type="button"
                        onClick={() => onRejectRequest(req.uid)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> رفض
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 overflow-x-auto">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              المستخدمون المعتمدون ({cloudUsers.length})
            </h3>
            <table className="w-full text-sm min-w-[680px]">
              <thead className="text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 text-right font-semibold">الاسم / اسم المستخدم</th>
                  <th className="py-2 text-right font-semibold">البريد الإلكتروني</th>
                  <th className="py-2 text-right font-semibold">الدور</th>
                  <th className="py-2 text-center font-semibold">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {cloudUsers.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-2.5">
                      <div className="font-bold">{u.fullName}</div>
                      <div className="text-[11px] font-mono text-slate-500">{u.username}</div>
                    </td>
                    <td className="py-2.5 font-mono text-xs">{u.email}</td>
                    <td className="py-2.5">
                      <select
                        className={`${inputCls} py-1 text-xs w-40`}
                        value={u.role}
                        onChange={(e) => onUpdateUserRole(u, e.target.value as UserRole, u.active)}
                      >
                        {USER_ROLES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => onUpdateUserRole(u, u.role, !u.active)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                          u.active
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                        }`}
                      >
                        {u.active ? 'مفعّل' : 'موقوف'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'modules' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            إظهار أو إخفاء أقسام البرنامج لجميع المستخدمين
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {ALL_PAGES.map((pid) => {
              const disabled = (settings.disabledModules || []).includes(pid);
              return (
                <label
                  key={pid}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold cursor-pointer ${
                    !disabled
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-slate-200 dark:border-slate-800 opacity-60'
                  }`}
                >
                  <span>{PAGE_META[pid].short}</span>
                  <input
                    type="checkbox"
                    checked={!disabled}
                    onChange={() => toggleModule(pid)}
                    className="accent-emerald-600"
                  />
                </label>
              );
            })}
          </div>
          <button type="button" disabled={saving} onClick={() => handleSaveSettings()} className={btnPrimary}>
            <Save className="w-4 h-4" />
            <span>حفظ إعدادات الأقسام</span>
          </button>
        </div>
      )}

      {tab === 'dynamic_rules' && (
        <div className="space-y-5">
          {/* Global Stage Alert Rules */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              قواعد التنبيه التلقائي عند انتقال الفواتير (صلاحية المدير فقط)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <select className={inputCls} value={ruleStage} onChange={(e) => setRuleStage(e.target.value as OrderStatus)}>
                {ALL_STATUSES.map((st) => <option key={st} value={st}>عند وصول إلى: {st}</option>)}
              </select>
              <select className={inputCls} value={ruleRole} onChange={(e) => setRuleRole(e.target.value as UserRole | 'ALL')}>
                <option value="ALL">كل الأدوار</option>
                {USER_ROLES.map((r) => <option key={r} value={r}>دور: {r}</option>)}
              </select>
              <select className={inputCls} value={ruleUserId} onChange={(e) => setRuleUserId(e.target.value)}>
                <option value="ALL">جميع مستخدمي الدور</option>
                {staffDirectory.map((s) => (
                  <option key={s.uid} value={s.uid}>مستخدم: {s.fullName}</option>
                ))}
              </select>
              <button type="button" onClick={addAlertRule} className={btnPrimary}>
                <Plus className="w-4 h-4" /> إضافة قاعدة
              </button>
            </div>
            <input
              className={inputCls}
              value={ruleMsg}
              onChange={(e) => setRuleMsg(e.target.value)}
              placeholder="نص رسالة التنبيه..."
            />
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(settings.globalAlertRules || []).map((rule) => (
                <div key={rule.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <strong>{rule.onStage}</strong> ← {rule.targetRole === 'ALL' ? 'الجميع' : rule.targetRole} · {rule.message}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        globalAlertRules: (settings.globalAlertRules || []).filter((x) => x.id !== rule.id),
                      })
                    }
                    className="p-1.5 text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Order Fields */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                حقول مخصصة إضافية للطلبات
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <input
                  className={inputCls}
                  value={newFieldLabel}
                  onChange={(e) => setNewFieldLabel(e.target.value)}
                  placeholder="اسم الحقل (مثلاً: نوع التغليف)"
                />
                <select
                  className={inputCls}
                  value={newFieldType}
                  onChange={(e) => setNewFieldType(e.target.value as CustomOrderField['type'])}
                >
                  <option value="text">نص</option>
                  <option value="number">رقم</option>
                  <option value="date">تاريخ</option>
                  <option value="select">قائمة خيارات</option>
                </select>
              </div>
              {newFieldType === 'select' && (
                <input
                  className={inputCls}
                  value={newFieldOpts}
                  onChange={(e) => setNewFieldOpts(e.target.value)}
                  placeholder="الخيارات مفصولة بفاصلة: خيار 1, خيار 2"
                />
              )}
              <button type="button" onClick={addCustomField} className={btnSecondary}>
                <Plus className="w-4 h-4" /> إضافة حقل
              </button>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {(settings.customOrderFields || []).map((f) => (
                  <div key={f.id} className="py-2 flex items-center justify-between">
                    <span><strong>{f.label}</strong> ({f.type})</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          customOrderFields: (settings.customOrderFields || []).filter((x) => x.id !== f.id),
                        })
                      }
                      className="text-rose-600 cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                مراحل عمل إضافية (إضافة على المراحل {WORKFLOW_STATUSES.length} الأساسية)
              </h3>
              <div className="flex items-center gap-2">
                <input
                  className={inputCls}
                  value={newStageLabel}
                  onChange={(e) => setNewStageLabel(e.target.value)}
                  placeholder="اسم المرحلة (مثلاً: مراجعة جودة)"
                />
                <input
                  type="color"
                  value={newStageColor}
                  onChange={(e) => setNewStageColor(e.target.value)}
                  className="w-10 h-10 rounded border border-slate-300 cursor-pointer"
                />
                <button type="button" onClick={addCustomStage} className={btnSecondary}>
                  إضافة
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {(settings.customStages || []).map((s) => (
                  <div key={s.id} className="py-2 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      <strong>{s.label}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          customStages: (settings.customStages || []).filter((x) => x.id !== s.id),
                        })
                      }
                      className="text-rose-600 cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button type="button" disabled={saving} onClick={() => handleSaveSettings()} className={btnPrimary}>
            <Save className="w-4 h-4" />
            <span>حفظ القواعد والحقول والمراحل سحابياً</span>
          </button>
        </div>
      )}

      {tab === 'migrate' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            رفع ونقل البيانات الحالية إلى السحابة
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
            إذا كنت قد أدخلت بيانات في النسخة المحلية سابقاً، يمكنك الضغط على الزر أدناه لرفع جميع الطلبات، العملاء، المندوبين، المخزون، المنتجات، المصروفات، حركات الخزنة، ودفتر الآجل إلى قاعدة بيانات Firebase السحابية لتتم مزامنتها على كل الأجهزة فوراً.
          </p>
          <button
            type="button"
            disabled={migrating}
            onClick={async () => {
              setMigrating(true);
              try {
                await onMigrateLocalData();
              } finally {
                setMigrating(false);
              }
            }}
            className={btnPrimary}
          >
            <CloudUpload className="w-4 h-4" />
            <span>{migrating ? 'جاري رفع البيانات...' : 'رفع البيانات الحالية إلى السحابة الآن'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
