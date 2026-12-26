import type {
  ExpenseCategory,
  OrderCategory,
  OrderChannel,
  OrderStatus,
  PageId,
  PaperSize,
  PaymentMethod,
  PrinterSettings,
  UserRole,
  WhatsAppTemplateId,
} from './types';

export const STORAGE_KEY = 'almasrya_local_db_v1';
export const PRINTER_SETTINGS_KEY = 'almasrya_printer_settings_v1';

export const PAYMENT_METHODS: PaymentMethod[] = [
  'نقدي',
  'فودافون كاش',
  'إنستا باي',
  'تحويل بنكي',
];

export const ORDER_CATEGORIES: OrderCategory[] = [
  'كروت',
  'بنر',
  'مطبوعات',
  'ديجيتال',
  'تذكارية',
];

export const ORDER_CHANNELS: OrderChannel[] = ['من المقر', 'أونلاين', 'واتساب'];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'تشغيل',
  'خامات',
  'رواتب',
  'صيانة',
  'تسويق',
  'أخرى',
];

export const USER_ROLES: UserRole[] = [
  'مدير عام',
  'محاسب',
  'مصمم',
  'استقبال',
  'تنفيذ وطباعة',
  'مندوب توصيل',
  'عميل',
];

export const ACCOUNT_CLOSING_ROLES: UserRole[] = ['مدير عام', 'محاسب'];
export const FINANCE_ROLES: UserRole[] = ['مدير عام', 'محاسب'];
export const ORDER_CREATOR_ROLES: UserRole[] = ['مدير عام', 'استقبال', 'مصمم'];
export const FINANCE_PAGES: PageId[] = ['accounts', 'credit_ledger', 'expenses', 'treasury', 'reports'];

export const WORKFLOW_STATUSES: OrderStatus[] = [
  'استقبال',
  'تصميم',
  'طباعة',
  'جاهز للشحن',
  'مع المندوب',
  'بانتظار الحسابات',
  'مقفول',
];

export const ALL_STATUSES: OrderStatus[] = [...WORKFLOW_STATUSES, 'ملغى'];

export const STATUS_META: Record<
  OrderStatus,
  { short: string; label: string; textClass: string; bgClass: string; dotColor: string; stepIndex: number }
> = {
  استقبال: {
    short: 'استقبال',
    label: 'تم الاستقبال',
    textClass: 'text-slate-700 dark:text-slate-300',
    bgClass: 'bg-slate-100 dark:bg-slate-800',
    dotColor: '#64748b',
    stepIndex: 0,
  },
  تصميم: {
    short: 'تصميم',
    label: 'قيد التصميم',
    textClass: 'text-sky-700 dark:text-sky-300',
    bgClass: 'bg-sky-50 dark:bg-sky-950/60',
    dotColor: '#0284c7',
    stepIndex: 1,
  },
  طباعة: {
    short: 'طباعة',
    label: 'جاري الطباعة',
    textClass: 'text-indigo-700 dark:text-indigo-300',
    bgClass: 'bg-indigo-50 dark:bg-indigo-950/60',
    dotColor: '#4f46e5',
    stepIndex: 2,
  },
  'جاهز للشحن': {
    short: 'جاهز للشحن',
    label: 'جاهز للشحن',
    textClass: 'text-amber-800 dark:text-amber-300',
    bgClass: 'bg-amber-50 dark:bg-amber-950/60',
    dotColor: '#d97706',
    stepIndex: 3,
  },
  'مع المندوب': {
    short: 'مع المندوب',
    label: 'مع المندوب',
    textClass: 'text-orange-700 dark:text-orange-300',
    bgClass: 'bg-orange-50 dark:bg-orange-950/60',
    dotColor: '#ea580c',
    stepIndex: 4,
  },
  'بانتظار الحسابات': {
    short: 'مراجعة حسابات',
    label: 'بانتظار الحسابات',
    textClass: 'text-rose-700 dark:text-rose-300',
    bgClass: 'bg-rose-50 dark:bg-rose-950/60',
    dotColor: '#e11d48',
    stepIndex: 5,
  },
  مقفول: {
    short: 'مقفول ومُسلم',
    label: 'مقفول ومُسلم',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/60',
    dotColor: '#059669',
    stepIndex: 6,
  },
  ملغى: {
    short: 'ملغى',
    label: 'ملغى',
    textClass: 'text-red-700 dark:text-red-300',
    bgClass: 'bg-red-50 dark:bg-red-950/60',
    dotColor: '#dc2626',
    stepIndex: -1,
  },
};

export const ROLE_META: Record<UserRole, { desc: string; colorClass: string }> = {
  'مدير عام': {
    desc: 'صلاحيات كاملة لإدارة الشركة والحسابات والمستخدمين',
    colorClass: 'text-amber-700 dark:text-amber-400',
  },
  محاسب: {
    desc: 'إصدار أمر التسليم، تقفيل الفواتير، الخزنة، والتقارير',
    colorClass: 'text-emerald-700 dark:text-emerald-400',
  },
  مصمم: {
    desc: 'استلام الطلبات وتجهيز التصميمات وإرسالها للطباعة',
    colorClass: 'text-sky-700 dark:text-sky-400',
  },
  استقبال: {
    desc: 'تسجيل الطلبات الجديدة، بيانات العملاء، وطلبات الشحن',
    colorClass: 'text-slate-700 dark:text-slate-300',
  },
  'تنفيذ وطباعة': {
    desc: 'استلام أوامر الطباعة وتجهيز الطلبات للشحن والتسليم',
    colorClass: 'text-indigo-700 dark:text-indigo-400',
  },
  'مندوب توصيل': {
    desc: 'متابعة الشحنات المخصصة وتحصيل مبالغ التسليم',
    colorClass: 'text-orange-700 dark:text-orange-400',
  },
  عميل: {
    desc: 'متابعة حالة الطلبات، مواعيد التسليم، والفواتير بشكل مباشر',
    colorClass: 'text-teal-700 dark:text-teal-400',
  },
};

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, PageId[]> = {
  'مدير عام': [
    'dashboard',
    'orders',
    'whatsapp_hub',
    'schedule',
    'accounts',
    'alerts',
    'credit_ledger',
    'shipping',
    'customers',
    'inventory',
    'expenses',
    'treasury',
    'reports',
    'attendance',
    'users',
    'control_panel',
    'diagnostics',
    'backup',
    'trash',
  ],
  محاسب: [
    'dashboard',
    'orders',
    'whatsapp_hub',
    'schedule',
    'accounts',
    'alerts',
    'credit_ledger',
    'shipping',
    'customers',
    'expenses',
    'treasury',
    'reports',
    'attendance',
    'backup',
  ],
  مصمم: ['dashboard', 'orders', 'whatsapp_hub', 'schedule', 'alerts', 'customers', 'attendance'],
  استقبال: ['dashboard', 'orders', 'whatsapp_hub', 'schedule', 'alerts', 'shipping', 'customers', 'attendance'],
  'تنفيذ وطباعة': ['dashboard', 'orders', 'schedule', 'alerts', 'inventory', 'shipping', 'attendance'],
  'مندوب توصيل': ['dashboard', 'shipping', 'schedule', 'alerts', 'orders', 'attendance'],
  عميل: ['dashboard', 'orders', 'schedule', 'alerts'],
};

export const PAGE_META: Record<PageId, { title: string; short: string; group: string }> = {
  dashboard: { title: 'لوحة التحكم', short: 'الرئيسية', group: 'العمليات والتنفيذ' },
  orders: { title: 'الطلبات ومسار التنفيذ', short: 'الطلبات', group: 'العمليات والتنفيذ' },
  whatsapp_hub: { title: 'واتساب لإدخال الطلبات', short: 'واتساب', group: 'العمليات والتنفيذ' },
  schedule: { title: 'الجدول والمواعيد', short: 'الجدول', group: 'العمليات والتنفيذ' },
  accounts: { title: 'الحسابات وأوامر التسليم', short: 'الحسابات', group: 'العمليات والتنفيذ' },
  alerts: { title: 'صندوق التنبيهات الفورية', short: 'التنبيهات', group: 'العمليات والتنفيذ' },
  shipping: { title: 'الشحن والمندوبين', short: 'الشحن', group: 'العمليات والتنفيذ' },
  customers: { title: 'قائمة العملاء', short: 'العملاء', group: 'الإدارة والمخزون' },
  inventory: { title: 'المخزون والمنتجات', short: 'المخزون', group: 'الإدارة والمخزون' },
  credit_ledger: { title: 'آجل المحلات والمشتريات وآجل المندوبين', short: 'الآجل والمناديب', group: 'المالية والتقارير' },
  expenses: { title: 'المصروفات والمشتريات', short: 'المصروفات', group: 'المالية والتقارير' },
  treasury: { title: 'الخزنة', short: 'الخزنة', group: 'المالية والتقارير' },
  reports: { title: 'التقارير الشاملة', short: 'التقارير', group: 'المالية والتقارير' },
  attendance: { title: 'تقرير الحضور وساعات العمل', short: 'الحضور والعمل', group: 'النظام' },
  users: { title: 'المستخدمين والأدوار', short: 'الأدوار', group: 'النظام' },
  control_panel: { title: 'لوحة التحكم الشاملة بالنظام', short: 'التحكم الشامل', group: 'النظام' },
  diagnostics: { title: 'الإصلاح التلقائي والتطوير الذاتي', short: 'الإصلاح والتطوير', group: 'النظام' },
  backup: { title: 'المزامنة والنسخ الاحتياطي', short: 'السحابة والنسخ', group: 'النظام' },
  trash: { title: 'سلة المحذوفات', short: 'السلة', group: 'النظام' },
};

export const NAV_GROUPS: { title: string; ids: PageId[] }[] = [
  {
    title: 'العمليات والتنفيذ',
    ids: ['dashboard', 'orders', 'whatsapp_hub', 'schedule', 'accounts', 'alerts', 'shipping'],
  },
  {
    title: 'الإدارة والمخزون',
    ids: ['customers', 'inventory'],
  },
  {
    title: 'المالية والتقارير',
    ids: ['credit_ledger', 'expenses', 'treasury', 'reports'],
  },
  {
    title: 'النظام والتحكم السحابي',
    ids: ['control_panel', 'diagnostics', 'attendance', 'users', 'backup', 'trash'],
  },
];

export const ROLE_WORKSPACE_META: Record<
  UserRole,
  { menuTitle: string; subtitle: string; primaryIds: PageId[] }
> = {
  'مدير عام': {
    menuTitle: 'قائمة المدير العام',
    subtitle: 'تحكم كامل بالعمليات والمالية والأعضاء',
    primaryIds: ['dashboard', 'control_panel', 'orders', 'accounts', 'alerts'],
  },
  محاسب: {
    menuTitle: 'قائمة الحسابات والمالية',
    subtitle: 'تسعير الفواتير، الخزنة، والآجل',
    primaryIds: ['dashboard', 'accounts', 'treasury', 'credit_ledger', 'expenses', 'reports'],
  },
  مصمم: {
    menuTitle: 'قائمة المصمم',
    subtitle: 'تجهيز التصميمات ونصف الفاتورة الأول',
    primaryIds: ['dashboard', 'orders', 'whatsapp_hub', 'schedule', 'alerts', 'customers'],
  },
  استقبال: {
    menuTitle: 'قائمة الاستقبال والطلبات',
    subtitle: 'تسجيل الطلبات الجديدة وخدمة العملاء',
    primaryIds: ['dashboard', 'orders', 'whatsapp_hub', 'customers', 'shipping', 'schedule'],
  },
  'تنفيذ وطباعة': {
    menuTitle: 'قائمة التنفيذ والمطبعة',
    subtitle: 'استلام ملفات الطباعة الجاهزة والمخزون',
    primaryIds: ['dashboard', 'orders', 'inventory', 'schedule', 'shipping', 'alerts'],
  },
  'مندوب توصيل': {
    menuTitle: 'قائمة المندوب والتوصيل',
    subtitle: 'الشحنات المخصصة ومواعيد التسليم',
    primaryIds: ['dashboard', 'shipping', 'schedule', 'orders', 'alerts'],
  },
  عميل: {
    menuTitle: 'قائمة متابعة العميل',
    subtitle: 'متابعة حالة الطلبات ومواعيد الاستلام',
    primaryIds: ['dashboard', 'orders', 'schedule', 'alerts'],
  },
};

export const LOGIN_BG_PRESETS: Record<
  'slate-grid' | 'royal-navy' | 'amber-dusk' | 'emerald-mint' | 'charcoal' | 'custom',
  { label: string; css: string }
> = {
  'slate-grid': {
    label: 'رمادي داكن احترافي',
    css: 'radial-gradient(circle at 20% 20%, #1e293b 0%, #0f172a 55%, #020617 100%)',
  },
  'royal-navy': {
    label: 'أزرق ملكي عميق',
    css: 'linear-gradient(135deg, #0b192c 0%, #1e3a5f 50%, #0f172a 100%)',
  },
  'amber-dusk': {
    label: 'غروب عنبري فاخر',
    css: 'linear-gradient(135deg, #1c1917 0%, #451a03 48%, #78350f 100%)',
  },
  'emerald-mint': {
    label: 'زمردي هادئ',
    css: 'linear-gradient(135deg, #022c22 0%, #064e3b 50%, #0f172a 100%)',
  },
  charcoal: {
    label: 'فحمي كلاسيكي',
    css: 'linear-gradient(160deg, #18181b 0%, #27272a 55%, #09090b 100%)',
  },
  custom: {
    label: 'صورة مخصصة (رابط أو رفع)',
    css: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
  },
};

export const SHIPPING_ZONES: { name: string; defaultFee: number }[] = [
  { name: 'المنصورة - وسط البلد', defaultFee: 35 },
  { name: 'المنصورة - توريل / جديلة', defaultFee: 45 },
  { name: 'طلخا والقرى القريبة', defaultFee: 55 },
  { name: 'شحن الدقهلية والمراكز', defaultFee: 75 },
  { name: 'شحن محافظات (شركة شحن)', defaultFee: 110 },
];

export const WHATSAPP_TEMPLATES: { id: WhatsAppTemplateId; label: string; color: string }[] = [
  { id: 'received', label: 'تأكيد استلام الطلب', color: '#0f172a' },
  { id: 'design_ready', label: 'جاهز لمراجعة التصميم', color: '#0284c7' },
  { id: 'in_print', label: 'جاري الطباعة والتنفيذ', color: '#4f46e5' },
  { id: 'out_for_delivery', label: 'خرج مع المندوب', color: '#ea580c' },
  { id: 'payment_reminder', label: 'تذكير بالمتبقي', color: '#e11d48' },
  { id: 'closed_delivery', label: 'إصدار أمر تسليم وإغلاق', color: '#059669' },
];

export const PAPER_SIZES: Record<
  PaperSize,
  { id: PaperSize; label: string; shortLabel: string; desc: string; widthMm: number; heightMm: number; isThermal?: boolean }
> = {
  A4: { id: 'A4', label: 'A4 (210 × 297 مم)', shortLabel: 'A4', desc: 'ورق مكتب قياسي للفواتير والتقارير', widthMm: 210, heightMm: 297 },
  A5: { id: 'A5', label: 'A5 (148 × 210 مم)', shortLabel: 'A5', desc: 'نصف A4 مناسب للفواتير وأوامر التسليم', widthMm: 148, heightMm: 210 },
  A6: { id: 'A6', label: 'A6 (105 × 148 مم)', shortLabel: 'A6', desc: 'ورق صغير للإيصالات السريعة والملصقات', widthMm: 105, heightMm: 148 },
  '80mm': { id: '80mm', label: 'حراري 80 مم (POS)', shortLabel: '80mm', desc: 'طابعة كاشير رول حراري 80 مم', widthMm: 80, heightMm: 200, isThermal: true },
  '58mm': { id: '58mm', label: 'حراري 58 مم (POS)', shortLabel: '58mm', desc: 'طابعة كاشير رول حراري صغيرة 58 مم', widthMm: 58, heightMm: 200, isThermal: true },
  Letter: { id: 'Letter', label: 'Letter (216 × 279 مم)', shortLabel: 'Letter', desc: 'المقاس الأمريكي القياسي', widthMm: 216, heightMm: 279 },
  custom: { id: 'custom', label: 'مقاس مخصص (مم)', shortLabel: 'مخصص', desc: 'تحديد العرض والارتفاع يدوياً بالمليمتر', widthMm: 148, heightMm: 210 },
};

export const DEFAULT_PRINTER_SETTINGS: PrinterSettings = {
  printerName: 'طابعة المكتب الافتراضية',
  paperSize: 'A4',
  customWidthMm: 148,
  customHeightMm: 210,
  orientation: 'portrait',
  marginMm: 6,
  scalePercent: 100,
  copies: 1,
  directPrint: true,
  showLogo: true,
  showHeader: true,
  showFooter: true,
  showSignatures: true,
  autoThermalOnReceipt: false,
};

export const CATEGORY_PREFIX: Record<OrderCategory, string> = {
  كروت: 'ORD',
  بنر: 'BNR',
  مطبوعات: 'PRT',
  ديجيتال: 'DGT',
  تذكارية: 'GFT',
};
