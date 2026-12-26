export type UserRole =
  | 'مدير عام'
  | 'محاسب'
  | 'مصمم'
  | 'استقبال'
  | 'تنفيذ وطباعة'
  | 'مندوب توصيل'
  | 'عميل';

export type OrderCategory = 'كروت' | 'بنر' | 'مطبوعات' | 'ديجيتال' | 'تذكارية';

export type OrderChannel = 'من المقر' | 'أونلاين' | 'واتساب';

export type OrderStatus =
  | 'استقبال'
  | 'تصميم'
  | 'طباعة'
  | 'جاهز للشحن'
  | 'مع المندوب'
  | 'بانتظار الحسابات'
  | 'مقفول'
  | 'ملغى';

export type ShippingMethod = 'استلام من المقر' | 'توصيل داخلي' | 'شحن محافظات';

export type PaymentMethod = 'نقدي' | 'فودافون كاش' | 'إنستا باي' | 'تحويل بنكي';

export type ExpenseCategory = 'تشغيل' | 'خامات' | 'رواتب' | 'صيانة' | 'تسويق' | 'أخرى';

export type PaperSize = 'A4' | 'A5' | 'A6' | '80mm' | '58mm' | 'Letter' | 'custom';

export type PaperOrientation = 'portrait' | 'landscape';

export type PageId =
  | 'dashboard'
  | 'orders'
  | 'whatsapp_hub'
  | 'schedule'
  | 'accounts'
  | 'credit_ledger'
  | 'shipping'
  | 'customers'
  | 'inventory'
  | 'expenses'
  | 'treasury'
  | 'reports'
  | 'attendance'
  | 'users'
  | 'control_panel'
  | 'diagnostics'
  | 'alerts'
  | 'backup'
  | 'trash';

export interface AuditEntry {
  id: string;
  at: string;
  by: string;
  role: UserRole;
  action: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  category: OrderCategory;
  orderChannel?: OrderChannel;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  itemTitle: string;
  pressName?: string;
  material: string;
  finish: string;
  size: string;
  qty: number;
  unitPrice: number;
  subtotal: number;
  discount: number;
  shippingMethod: ShippingMethod;
  shippingZone?: string;
  shippingFee: number;
  shippingAddress?: string;
  courierId?: string;
  total: number;
  deposit: number;
  remaining: number;
  codCollected: number;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  status: OrderStatus;
  deliveryDate: string;
  deliveryTime: string;
  createdAt: string;
  createdTime: string;
  createdBy: string;
  designNotes?: string;
  deliveryNotes?: string;
  designPreview?: string;
  designImageUrl?: string;
  finalDesignImageUrl?: string;
  paymentProofUrl?: string;
  invoiceStage?: 'design_draft' | 'issued';
  pricedBy?: string;
  pricedAt?: string;
  deliveryOrderNumber?: string;
  deliveryOrderIssuedBy?: string;
  deliveryOrderIssuedAt?: string;
  isAccountClosed: boolean;
  closedBy?: string;
  closedAt?: string;
  auditLog: AuditEntry[];
  alertConfig?: OrderAlertConfig;
  customFields?: Record<string, string>;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  notes?: string;
  imageUrl?: string;
  createdAt: string;
}

export interface Courier {
  id: string;
  name: string;
  phone: string;
  zone: string;
  vehicle: 'موتوسيكل' | 'سيارة' | 'دراجة' | 'شركة شحن';
  active: boolean;
  notes?: string;
  settledCod: number;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  type: string;
  unit: string;
  initialQty: number;
  usedQty: number;
  remaining: number;
  min: number;
  details?: string;
  imageUrl?: string;
  updatedAt: string;
}

export interface ProductItem {
  id: string;
  name: string;
  category: OrderCategory;
  unitPrice: number;
  sizes: string[];
  defaultMaterial: string;
  defaultFinish: string;
  notes?: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  type: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  time: string;
  paymentMethod?: PaymentMethod;
  notes?: string;
  createdBy: string;
  deductedFromTreasury?: boolean;
}

export interface TreasuryTransaction {
  id: string;
  type: string;
  direction: 'in' | 'out';
  amount: number; // positive for in, negative for out
  date: string;
  time: string;
  by: string;
  orderNumber?: string;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  paymentProofUrl?: string;
  notes?: string;
}

export interface TreasuryState {
  balance: number;
  transactions: TreasuryTransaction[];
}

export interface CreditPayment {
  id: string;
  amount: number;
  date: string;
  by: string;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  paymentProofUrl?: string;
  note?: string;
}

export interface CreditLedgerEntry {
  id: string;
  partyType: 'محل' | 'مشروبات' | 'مندوب' | 'مورد' | 'عميل' | 'أخرى';
  partyName: string;
  phone?: string;
  category: 'آجل' | 'مشتريات' | 'طلبات';
  description: string;
  amount: number;
  paidAmount: number;
  remaining: number;
  status: 'غير مسدد' | 'مسدد جزئي' | 'مسدد بالكامل';
  date: string;
  orderId?: string;
  orderNumber?: string;
  createdBy: string;
  payments: CreditPayment[];
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  username: string;
  fullName: string;
  role: UserRole;
  date: string;
  checkInTime: string;
  checkInAtMs: number;
  checkOutTime?: string;
  checkOutAtMs?: number;
  workedMinutes?: number;
  status: 'حاضر' | 'انصرف' | 'غياب' | 'إجازة';
  locationLabel: string;
}

export interface UserAccount {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  phone?: string;
  active: boolean;
  notes?: string;
  createdAt: string;
}

export interface TrashItem {
  id: string;
  kind: 'order' | 'customer' | 'expense' | 'inventory' | 'credit' | 'product';
  label: string;
  deletedAt: string;
  deletedBy: string;
  payload: unknown;
}

export interface CompanySettings {
  name: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  address: string;
  invoiceFooter: string;
}

export interface AnnualBudget {
  year: number;
  targetRevenue: number;
  targetExpenseLimit: number;
  notes: string;
}

export interface PrinterSettings {
  printerName: string;
  paperSize: PaperSize;
  customWidthMm: number;
  customHeightMm: number;
  orientation: PaperOrientation;
  marginMm: number;
  scalePercent: number;
  copies: number;
  directPrint: boolean;
  showLogo: boolean;
  showHeader: boolean;
  showFooter: boolean;
  showSignatures: boolean;
  autoThermalOnReceipt: boolean;
}

export interface AppState {
  version: number;
  theme: 'light' | 'dark';
  activeUserId: string;
  company: CompanySettings;
  annualBudget: AnnualBudget;
  rolePermissions: Record<UserRole, PageId[]>;
  users: UserAccount[];
  couriers: Courier[];
  customers: Customer[];
  orders: Order[];
  inventory: InventoryItem[];
  products: ProductItem[];
  expenses: Expense[];
  treasury: TreasuryState;
  creditLedger: CreditLedgerEntry[];
  attendance: AttendanceRecord[];
  trash: TrashItem[];
  nextDoSeq: number;
  nextOrderSeq: number;
}

export type WhatsAppTemplateId =
  | 'received'
  | 'design_ready'
  | 'in_print'
  | 'out_for_delivery'
  | 'payment_reminder'
  | 'closed_delivery';

export type PrintDocument =
  | { type: 'invoice'; order: Order }
  | { type: 'delivery_order'; order: Order }
  | { type: 'report'; periodLabel: string }
  | { type: 'table'; title: string; subtitle?: string; headers: string[]; rows: string[][] };

export interface PublicLoginConfig {
  companyName: string;
  companyTagline: string;
  loginWelcomeTitle: string;
  loginWelcomeSubtitle: string;
  loginBgPreset: 'slate-grid' | 'royal-navy' | 'amber-dusk' | 'emerald-mint' | 'charcoal' | 'custom';
  loginBgUrl: string;
  loginBgBlur: number;
  loginBgOverlay: number;
  loginLogoUrl?: string;
  loginLogoShape?: 'rounded' | 'circle';
  adminNoticeEnabled?: boolean;
  adminNoticeMessage?: string;
  accentColor: string;
  allowRegistrationRequests: boolean;
  updatedAt: string;
}

export interface CustomOrderField {
  id: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select';
  options?: string[];
  required?: boolean;
}

export interface CustomStage {
  id: string;
  label: string;
  color: string;
}

export interface OrderAlertConfig {
  enabled: boolean;
  onStage: OrderStatus | 'ANY';
  targetUserId: string; // uid or 'ALL'
  targetRole: UserRole | 'ALL';
  message: string;
}

export interface GlobalAlertRule {
  id: string;
  enabled: boolean;
  onStage: OrderStatus;
  targetUserId: string; // uid or 'ALL'
  targetRole: UserRole | 'ALL';
  message: string;
}

export interface InvoiceAlert {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  fromStatus: string;
  toStatus: string;
  title: string;
  message: string;
  targetUserId: string;
  targetRole: string;
  createdBy: string;
  createdByUid: string;
  readBy: string[];
  createdAt: string;
  kind?: 'stage' | 'security' | 'registration' | 'direct';
  actorEmail?: string;
  actorRole?: string;
  eventType?: string;
}

export interface UserPresence {
  uid: string;
  fullName: string;
  username: string;
  role: UserRole;
  currentPage: PageId;
  online: boolean;
  lastSeenMs: number;
  lastSeenAt: string;
}

export interface CloudUserProfile {
  uid: string;
  email: string;
  username: string;
  fullName: string;
  role: UserRole;
  phone?: string;
  active: boolean;
  approved: boolean;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface StaffDirectoryEntry {
  uid: string;
  fullName: string;
  username: string;
  role: UserRole;
  active: boolean;
}

export interface RegistrationRequest {
  uid: string;
  email: string;
  fullName: string;
  username: string;
  phone?: string;
  desiredRole: UserRole;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface UserInvite {
  id: string;
  email: string;
  fullName: string;
  username: string;
  phone?: string;
  role: UserRole;
  status: 'pending' | 'claimed' | 'revoked';
  createdBy: string;
  createdByUid: string;
  createdAt: string;
  claimedUid?: string;
  claimedAt?: string;
}

export interface DiagnosticIssue {
  id: string;
  severity: 'high' | 'medium' | 'low';
  area: 'orders' | 'treasury' | 'credit' | 'inventory' | 'links';
  title: string;
  detail: string;
  fixable: boolean;
}

export interface DiagnosticLog {
  id: string;
  kind: 'scan' | 'repair';
  issuesFound: number;
  issuesFixed: number;
  summary: string;
  runBy: string;
  runByUid: string;
  createdAt: string;
}

export interface FeatureRequest {
  id: string;
  title: string;
  category: 'تحسين سير عمل' | 'ميزة جديدة' | 'إصلاح خطأ' | 'طلب سوق';
  priority: 'منخفضة' | 'متوسطة' | 'عالية' | 'عاجلة';
  status: 'جديد' | 'قيد الدراسة' | 'تم التنفيذ' | 'مؤجل';
  description: string;
  createdBy: string;
  createdByUid: string;
  createdAt: string;
  updatedAt?: string;
}

export type ActivityActionType = 'إضافة' | 'تعديل' | 'حذف' | 'حالة' | 'دور' | 'مالية' | 'حضور' | 'نظام';

export interface ActivityLogEntry {
  id: string;
  action: ActivityActionType;
  module: string;
  summary: string;
  details?: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS
  timestampMs: number;
  createdAt: string;
  isFinanceOnly?: boolean;
}


