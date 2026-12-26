import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_ROLE_PERMISSIONS } from '../constants';
import type {
  ActivityActionType,
  ActivityLogEntry,
  AnnualBudget,
  AppState,
  CloudUserProfile,
  CompanySettings,
  CustomOrderField,
  CustomStage,
  DiagnosticLog,
  FeatureRequest,
  GlobalAlertRule,
  InvoiceAlert,
  Order,
  PageId,
  PublicLoginConfig,
  RegistrationRequest,
  StaffDirectoryEntry,
  TreasuryTransaction,
  UserInvite,
  UserPresence,
  UserRole,
} from '../types';
import { ADMIN_EMAIL, OperationType, db, handleFirestoreError } from './firebase';
import { nowDateTimeStr, todayISO, uid } from './format';

export const DEFAULT_PUBLIC_LOGIN_CONFIG: PublicLoginConfig = {
  companyName: 'المصرية للطباعة والتصميم',
  companyTagline: 'جودة طباعة احترافية وتنفيذ دقيق في الموعد',
  loginWelcomeTitle: 'مرحباً بك في نظام إدارة المصرية',
  loginWelcomeSubtitle: 'منصة سحابية موحدة لإدارة الطلبات والتصميم والطباعة والشحن والحسابات من أي مكان.',
  loginBgPreset: 'royal-navy',
  loginBgUrl: '',
  loginBgBlur: 4,
  loginBgOverlay: 55,
  loginLogoUrl: '',
  loginLogoShape: 'rounded',
  adminNoticeEnabled: false,
  adminNoticeMessage: '',
  accentColor: '#d97706',
  allowRegistrationRequests: true,
  updatedAt: nowDateTimeStr(),
};

export interface GlobalCloudSettings {
  company: CompanySettings;
  annualBudget: AnnualBudget;
  rolePermissions: Record<UserRole, PageId[]>;
  disabledModules: PageId[];
  customStages: CustomStage[];
  customOrderFields: CustomOrderField[];
  globalAlertRules: GlobalAlertRule[];
  nextDoSeq: number;
  nextOrderSeq: number;
  updatedAt: string;
}

// Strip undefined keys because Firestore rejects undefined values
export function cleanForFirestore<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export async function loadPublicLoginConfig(): Promise<PublicLoginConfig> {
  try {
    const snap = await getDoc(doc(db, 'publicConfig', 'login'));
    if (!snap.exists()) return DEFAULT_PUBLIC_LOGIN_CONFIG;
    return { ...DEFAULT_PUBLIC_LOGIN_CONFIG, ...(snap.data() as Partial<PublicLoginConfig>) };
  } catch {
    return DEFAULT_PUBLIC_LOGIN_CONFIG;
  }
}

export async function savePublicLoginConfig(config: PublicLoginConfig): Promise<void> {
  try {
    await setDoc(
      doc(db, 'publicConfig', 'login'),
      cleanForFirestore({ ...config, updatedAt: nowDateTimeStr() })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'publicConfig/login');
  }
}

export async function saveGlobalSettings(settings: GlobalCloudSettings): Promise<void> {
  try {
    await setDoc(
      doc(db, 'settings', 'global'),
      cleanForFirestore({ ...settings, updatedAt: nowDateTimeStr() })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/global');
  }
}

export async function ensureAdminUserProfile(
  uid: string,
  email: string,
  displayName: string
): Promise<CloudUserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as CloudUserProfile;
      // Ensure admin email stays approved admin
      if (email === ADMIN_EMAIL && (!existing.approved || !existing.active || existing.role !== 'مدير عام')) {
        const fixed: CloudUserProfile = {
          ...existing,
          role: 'مدير عام',
          approved: true,
          active: true,
          updatedAt: nowDateTimeStr(),
        };
        await setDoc(ref, cleanForFirestore(fixed));
        await setDoc(doc(db, 'staffDirectory', uid), {
          uid,
          fullName: fixed.fullName,
          username: fixed.username,
          role: fixed.role,
          active: true,
        });
        return fixed;
      }
      return existing;
    }

    if (email === ADMIN_EMAIL) {
      const profile: CloudUserProfile = {
        uid,
        email,
        username: 'owner_almasrya',
        fullName: displayName || 'مدير عام المصرية',
        role: 'مدير عام',
        phone: '',
        active: true,
        approved: true,
        notes: 'الحساب الرئيسي للإدارة العامة',
        createdAt: nowDateTimeStr(),
        updatedAt: nowDateTimeStr(),
      };
      await setDoc(ref, cleanForFirestore(profile));
      await setDoc(doc(db, 'staffDirectory', uid), {
        uid,
        fullName: profile.fullName,
        username: profile.username,
        role: profile.role,
        active: true,
      });
      return profile;
    }

    // Check if this verified email has a pre-approved direct invite from Admin
    const inviteId = email.trim().toLowerCase();
    if (inviteId) {
      try {
        const invRef = doc(db, 'userInvites', inviteId);
        const invSnap = await getDoc(invRef);
        if (invSnap.exists()) {
          const invite = invSnap.data() as UserInvite;
          if (invite.status === 'pending') {
            const now = nowDateTimeStr();
            const profile: CloudUserProfile = {
              uid,
              email: inviteId,
              username: invite.username,
              fullName: invite.fullName || displayName || invite.username,
              role: invite.role,
              phone: invite.phone || '',
              active: true,
              approved: true,
              notes: 'تم التفعيل تلقائياً عبر دعوة مباشرة من المدير',
              createdAt: now,
              updatedAt: now,
            };
            const batch = writeBatch(db);
            batch.set(ref, cleanForFirestore(profile));
            batch.set(doc(db, 'staffDirectory', uid), {
              uid,
              fullName: profile.fullName,
              username: profile.username,
              role: profile.role,
              active: true,
            });
            batch.update(invRef, {
              status: 'claimed',
              claimedUid: uid,
              claimedAt: now,
            });
            await batch.commit();
            return profile;
          }
        }
      } catch (invErr) {
        console.warn('Invite claim skipped:', invErr);
      }
    }

    throw new Error('NOT_APPROVED');
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_APPROVED') throw err;
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createUserInvite(invite: Omit<UserInvite, 'id' | 'status' | 'createdAt'>): Promise<UserInvite> {
  const emailKey = invite.email.trim().toLowerCase();
  const payload: UserInvite = {
    ...invite,
    id: emailKey,
    email: emailKey,
    username: invite.username.trim().toLowerCase().replace(/\s+/g, '_'),
    fullName: invite.fullName.trim(),
    phone: (invite.phone || '').trim(),
    status: 'pending',
    createdAt: nowDateTimeStr(),
  };
  try {
    await setDoc(doc(db, 'userInvites', emailKey), cleanForFirestore(payload));
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userInvites/${emailKey}`);
  }
}

export async function revokeUserInvite(inviteId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'userInvites', inviteId), { status: 'revoked' });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `userInvites/${inviteId}`);
  }
}

export async function deleteUserInvite(inviteId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'userInvites', inviteId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `userInvites/${inviteId}`);
  }
}

export async function emitSecurityAlert(params: {
  actorUid: string;
  actorEmail: string;
  actorName?: string;
  actorRole?: string;
  eventType: string;
  title: string;
  message: string;
}): Promise<void> {
  try {
    const id = uid('sec');
    const alert: InvoiceAlert = {
      id,
      kind: 'security',
      orderId: 'SECURITY',
      orderNumber: 'أمان',
      customerName: params.actorName || params.actorEmail || 'مستخدم غير مصرح',
      fromStatus: '',
      toStatus: params.eventType,
      title: params.title.slice(0, 155),
      message: params.message.slice(0, 490),
      targetUserId: 'ALL',
      targetRole: 'مدير عام',
      createdBy: params.actorName || params.actorEmail || 'النظام الأمني',
      createdByUid: params.actorUid,
      actorEmail: (params.actorEmail || '').slice(0, 155),
      actorRole: (params.actorRole || 'غير معتمد').slice(0, 55),
      eventType: params.eventType.slice(0, 55),
      readBy: [],
      createdAt: nowDateTimeStr(),
    };
    await setDoc(doc(db, 'alerts', id), cleanForFirestore(alert));
  } catch (err) {
    console.warn('Security alert write skipped:', err);
  }
}

export async function emitRegistrationAlert(req: RegistrationRequest): Promise<void> {
  try {
    const id = uid('reg');
    const alert: InvoiceAlert = {
      id,
      kind: 'registration',
      orderId: 'REGISTRATION',
      orderNumber: 'طلب إضافة',
      customerName: req.fullName,
      fromStatus: '',
      toStatus: 'بانتظار الموافقة',
      title: `طلب انضمام جديد: ${req.fullName}`.slice(0, 155),
      message: `البريد: ${req.email} · اسم المستخدم: ${req.username} · الدور المطلوب: ${req.desiredRole}${req.phone ? ` · هاتف: ${req.phone}` : ''}${req.note ? ` · ملاحظة: ${req.note}` : ''}`.slice(0, 490),
      targetUserId: 'ALL',
      targetRole: 'مدير عام',
      createdBy: req.fullName,
      createdByUid: req.uid,
      actorEmail: req.email.slice(0, 155),
      actorRole: req.desiredRole,
      eventType: 'registration_request',
      readBy: [],
      createdAt: nowDateTimeStr(),
    };
    await setDoc(doc(db, 'alerts', id), cleanForFirestore(alert));
  } catch (err) {
    console.warn('Registration alert write skipped:', err);
  }
}

export async function emitDirectAlert(params: {
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  targetUserId: string; // uid or 'ALL'
  targetRole: UserRole | 'ALL';
  title: string;
  message: string;
  orderId?: string;
  orderNumber?: string;
}): Promise<InvoiceAlert> {
  const id = uid('msg');
  const alert: InvoiceAlert = {
    id,
    kind: 'direct',
    orderId: params.orderId || 'DIRECT',
    orderNumber: params.orderNumber || 'رسالة مباشرة',
    customerName: params.senderName,
    fromStatus: '',
    toStatus: 'رسالة مخصصة',
    title: params.title.trim().slice(0, 155),
    message: params.message.trim().slice(0, 490),
    targetUserId: params.targetUserId,
    targetRole: params.targetRole,
    createdBy: params.senderName,
    createdByUid: params.senderUid,
    actorRole: params.senderRole,
    eventType: 'direct_message',
    readBy: [],
    createdAt: nowDateTimeStr(),
  };
  try {
    await setDoc(doc(db, 'alerts', id), cleanForFirestore(alert));
    return alert;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `alerts/${id}`);
  }
}

export async function emitDraftInvoiceAlert(params: {
  order: Order;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
}): Promise<void> {
  try {
    const id = uid('drf');
    const alert: InvoiceAlert = {
      id,
      kind: 'stage',
      orderId: params.order.id,
      orderNumber: params.order.orderNumber,
      customerName: params.order.customerName,
      fromStatus: 'نصف الفاتورة الأول',
      toStatus: 'بانتظار التسعير',
      title: `فاتورة بانتظار التسعير والإصدار: ${params.order.orderNumber}`.slice(0, 155),
      message: `قام ${params.senderName} (${params.senderRole}) بحفظ مواصفات الطلب «${params.order.itemTitle}» للعميل ${params.order.customerName}. يرجى إضافة الأسعار وإصدار الفاتورة.`.slice(0, 490),
      targetUserId: 'ALL',
      targetRole: 'محاسب',
      createdBy: params.senderName,
      createdByUid: params.senderUid,
      actorRole: params.senderRole,
      eventType: 'pricing_needed',
      readBy: [],
      createdAt: nowDateTimeStr(),
    };
    const adminAlert: InvoiceAlert = {
      ...alert,
      id: uid('drf'),
      targetRole: 'مدير عام',
    };
    await setDoc(doc(db, 'alerts', alert.id), cleanForFirestore(alert));
    await setDoc(doc(db, 'alerts', adminAlert.id), cleanForFirestore(adminAlert));
  } catch (err) {
    console.warn('Draft invoice alert skipped:', err);
  }
}

export async function upsertPresence(entry: UserPresence): Promise<void> {
  try {
    await setDoc(doc(db, 'presence', entry.uid), cleanForFirestore(entry));
  } catch (err) {
    console.warn('Presence update skipped:', err);
  }
}

export async function markPresenceOffline(uidVal: string, profile: CloudUserProfile, currentPage: PageId): Promise<void> {
  try {
    await setDoc(
      doc(db, 'presence', uidVal),
      cleanForFirestore({
        uid: uidVal,
        fullName: profile.fullName,
        username: profile.username,
        role: profile.role,
        currentPage,
        online: false,
        lastSeenMs: Date.now(),
        lastSeenAt: nowDateTimeStr(),
      })
    );
  } catch {
    // ignore on unload
  }
}

export async function getRegistrationRequest(uid: string): Promise<RegistrationRequest | null> {
  try {
    const snap = await getDoc(doc(db, 'registrationRequests', uid));
    return snap.exists() ? (snap.data() as RegistrationRequest) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `registrationRequests/${uid}`);
  }
}

export async function submitRegistrationRequest(req: RegistrationRequest): Promise<void> {
  try {
    await setDoc(doc(db, 'registrationRequests', req.uid), cleanForFirestore(req));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `registrationRequests/${req.uid}`);
  }
}

export async function approveRegistrationRequest(
  req: RegistrationRequest,
  role: UserRole,
  username: string,
  reviewerName: string
): Promise<void> {
  try {
    const now = nowDateTimeStr();
    const batch = writeBatch(db);
    const profile: CloudUserProfile = {
      uid: req.uid,
      email: req.email,
      username: username.trim() || req.username,
      fullName: req.fullName,
      role,
      phone: req.phone || '',
      active: true,
      approved: true,
      notes: req.note || '',
      createdAt: now,
      updatedAt: now,
    };
    batch.set(doc(db, 'users', req.uid), cleanForFirestore(profile));
    batch.set(doc(db, 'staffDirectory', req.uid), {
      uid: req.uid,
      fullName: profile.fullName,
      username: profile.username,
      role: profile.role,
      active: true,
    });
    batch.update(doc(db, 'registrationRequests', req.uid), {
      status: 'approved',
      reviewedAt: now,
      reviewedBy: reviewerName,
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `registrationRequests/${req.uid}`);
  }
}

export async function rejectRegistrationRequest(uid: string, reviewerName: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'registrationRequests', uid), {
      status: 'rejected',
      reviewedAt: nowDateTimeStr(),
      reviewedBy: reviewerName,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `registrationRequests/${uid}`);
  }
}

export async function adminCreateMemberProfile(params: {
  uid: string;
  email: string;
  username: string;
  fullName: string;
  role: UserRole;
  phone?: string;
  notes?: string;
}): Promise<CloudUserProfile> {
  const now = nowDateTimeStr();
  const profile: CloudUserProfile = {
    uid: params.uid,
    email: params.email.trim().toLowerCase(),
    username: params.username.trim().toLowerCase().replace(/\s+/g, '_'),
    fullName: params.fullName.trim(),
    role: params.role,
    phone: (params.phone || '').trim(),
    active: true,
    approved: true,
    notes: (params.notes || 'تم الإنشاء مباشرة من المدير باسم مستخدم وكلمة مرور').trim(),
    createdAt: now,
    updatedAt: now,
  };
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', params.uid), cleanForFirestore(profile));
    batch.set(doc(db, 'staffDirectory', params.uid), {
      uid: params.uid,
      fullName: profile.fullName,
      username: profile.username,
      role: profile.role,
      active: true,
    });
    await batch.commit();
    return profile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function logActivity(params: {
  action: ActivityActionType;
  module: string;
  summary: string;
  details?: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  isFinanceOnly?: boolean;
}): Promise<void> {
  try {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const timeSec = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const entry: ActivityLogEntry = {
      id: uid('act'),
      action: params.action,
      module: params.module.slice(0, 60),
      summary: params.summary.slice(0, 220),
      ...(params.details ? { details: params.details.slice(0, 400) } : {}),
      actorUid: params.actorUid,
      actorName: params.actorName.slice(0, 100),
      actorRole: params.actorRole,
      date: todayISO(),
      time: timeSec,
      timestampMs: now.getTime(),
      createdAt: `${todayISO()} ${timeSec}`,
      isFinanceOnly: Boolean(params.isFinanceOnly),
    };
    await setDoc(doc(db, 'activityLogs', entry.id), cleanForFirestore(entry));
  } catch (err) {
    console.warn('Activity log write skipped:', err);
  }
}

export async function updateCloudUserRole(
  profile: CloudUserProfile,
  nextRole: UserRole,
  nextActive: boolean
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'users', profile.uid),
      cleanForFirestore({
        ...profile,
        role: nextRole,
        active: nextActive,
        updatedAt: nowDateTimeStr(),
      })
    );
    batch.set(doc(db, 'staffDirectory', profile.uid), {
      uid: profile.uid,
      fullName: profile.fullName,
      username: profile.username,
      role: nextRole,
      active: nextActive,
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${profile.uid}`);
  }
}

export async function upsertDoc(collectionName: string, id: string, data: Record<string, unknown>): Promise<void> {
  try {
    await setDoc(doc(db, collectionName, id), cleanForFirestore(data));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${id}`);
  }
}

export async function removeDoc(collectionName: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${id}`);
  }
}

export async function createInvoiceAlert(alert: InvoiceAlert): Promise<void> {
  try {
    await setDoc(doc(db, 'alerts', alert.id), cleanForFirestore(alert));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `alerts/${alert.id}`);
  }
}

export async function markAlertRead(alert: InvoiceAlert, uid: string): Promise<void> {
  if (alert.readBy.includes(uid)) return;
  try {
    const nextRead = [...alert.readBy, uid].slice(0, 100);
    await updateDoc(doc(db, 'alerts', alert.id), { readBy: nextRead });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `alerts/${alert.id}`);
  }
}

export async function saveDiagnosticLog(entry: DiagnosticLog): Promise<void> {
  try {
    await setDoc(doc(db, 'diagnosticsLog', entry.id), cleanForFirestore(entry));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `diagnosticsLog/${entry.id}`);
  }
}

export async function saveFeatureRequest(entry: FeatureRequest): Promise<void> {
  try {
    await setDoc(doc(db, 'featureRequests', entry.id), cleanForFirestore(entry));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `featureRequests/${entry.id}`);
  }
}

export function subscribeCollection<T>(
  collectionName: string,
  maxDocs: number,
  onData: (items: T[]) => void,
  onErr?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, collectionName), limit(maxDocs));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as T);
      onData(rows);
    },
    (error) => {
      if (onErr) onErr(error);
      else console.error(`Listener error on ${collectionName}:`, error);
    }
  );
}

export function subscribeDoc<T>(
  collectionName: string,
  docId: string,
  onData: (data: T | null) => void,
  onErr?: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, collectionName, docId),
    (snap) => {
      onData(snap.exists() ? (snap.data() as T) : null);
    },
    (error) => {
      if (onErr) onErr(error);
      else console.error(`Doc listener error on ${collectionName}/${docId}:`, error);
    }
  );
}

export function computeTreasuryBalance(transactions: TreasuryTransaction[]): number {
  return Math.round(
    transactions.reduce((sum, tx) => {
      return sum + (tx.direction === 'in' ? Math.abs(tx.amount) : -Math.abs(tx.amount));
    }, 0) * 100
  ) / 100;
}

export async function migrateLocalStateToCloud(localState: AppState): Promise<void> {
  try {
    const batch = writeBatch(db);
    localState.orders.forEach((o: Order) => batch.set(doc(db, 'orders', o.id), cleanForFirestore(o)));
    localState.customers.forEach((c) => batch.set(doc(db, 'customers', c.id), cleanForFirestore(c)));
    localState.couriers.forEach((c) => batch.set(doc(db, 'couriers', c.id), cleanForFirestore(c)));
    localState.inventory.forEach((i) => batch.set(doc(db, 'inventory', i.id), cleanForFirestore(i)));
    localState.products.forEach((p) => batch.set(doc(db, 'products', p.id), cleanForFirestore(p)));
    localState.expenses.forEach((e) => batch.set(doc(db, 'expenses', e.id), cleanForFirestore(e)));
    localState.treasury.transactions.forEach((t) =>
      batch.set(doc(db, 'treasuryTransactions', t.id), cleanForFirestore(t))
    );
    localState.creditLedger.forEach((cr) =>
      batch.set(doc(db, 'creditLedger', cr.id), cleanForFirestore(cr))
    );
    localState.attendance.forEach((att) =>
      batch.set(doc(db, 'attendance', att.id), cleanForFirestore(att))
    );
    localState.trash.forEach((tr) => batch.set(doc(db, 'trash', tr.id), cleanForFirestore(tr)));

    const globalSettings: GlobalCloudSettings = {
      company: localState.company,
      annualBudget: localState.annualBudget,
      rolePermissions: localState.rolePermissions || DEFAULT_ROLE_PERMISSIONS,
      disabledModules: [],
      customStages: [],
      customOrderFields: [],
      globalAlertRules: [],
      nextDoSeq: localState.nextDoSeq,
      nextOrderSeq: localState.nextOrderSeq,
      updatedAt: nowDateTimeStr(),
    };
    batch.set(doc(db, 'settings', 'global'), cleanForFirestore(globalSettings));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'migration_batch');
  }
}

export type CloudStatusState = {
  connected: boolean;
  syncing: boolean;
  lastError: string | null;
};

export function checkUserMatchesAlert(
  alert: InvoiceAlert,
  uid: string,
  role: UserRole
): boolean {
  if (alert.targetUserId === uid) return true;
  if (alert.targetUserId === 'ALL' && alert.targetRole === 'ALL') return true;
  if (alert.targetUserId === 'ALL' && alert.targetRole === role) return true;
  if (role === 'مدير عام' && alert.targetRole === 'مدير عام') return true;
  return false;
}

export type { StaffDirectoryEntry };
