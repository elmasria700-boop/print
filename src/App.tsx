import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import {
  Activity,
  BarChart3,
  BellRing,
  CalendarDays,
  ClipboardList,
  Clock,
  CreditCard,
  FileCheck2,
  HardDrive,
  History,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageCircle,
  Moon,
  Package,
  Plus,
  Receipt,
  ShieldCheck,
  Sun,
  Trash2,
  Truck,
  UserCog,
  Users,
  Vault,
  X,
} from 'lucide-react';
import {
  DEFAULT_ROLE_PERMISSIONS,
  FINANCE_PAGES,
  FINANCE_ROLES,
  NAV_GROUPS,
  ORDER_CREATOR_ROLES,
  PAGE_META,
  ROLE_WORKSPACE_META,
} from './constants';
import {
  DEFAULT_PUBLIC_LOGIN_CONFIG,
  type GlobalCloudSettings,
  adminCreateMemberProfile,
  approveRegistrationRequest,
  checkUserMatchesAlert,
  computeTreasuryBalance,
  createInvoiceAlert,
  createUserInvite,
  deleteUserInvite,
  emitDirectAlert,
  emitDraftInvoiceAlert,
  emitRegistrationAlert,
  emitSecurityAlert,
  ensureAdminUserProfile,
  getRegistrationRequest,
  loadPublicLoginConfig,
  logActivity,
  markAlertRead,
  markPresenceOffline,
  migrateLocalStateToCloud,
  rejectRegistrationRequest,
  removeDoc,
  revokeUserInvite,
  saveDiagnosticLog,
  saveFeatureRequest,
  saveGlobalSettings,
  savePublicLoginConfig,
  subscribeCollection,
  subscribeDoc,
  submitRegistrationRequest,
  updateCloudUserRole,
  upsertDoc,
  upsertPresence,
} from './lib/cloudSync';
import {
  ADMIN_EMAIL,
  auth,
  googleProvider,
  provisionPasswordAccount,
  resolveAuthEmail,
  testConnection,
} from './lib/firebase';
import {
  generateOrderNumber,
  nowDateTimeStr,
  nowTimeHHMM,
  todayISO,
  uid,
} from './lib/format';
import { playAlertChime, showBrowserNotification } from './lib/notifications';
import { downloadDocumentAsPdf } from './lib/pdfExport';
import {
  applyPrintPageStyle,
  loadPrinterSettings,
  savePrinterSettings,
} from './lib/printer';
import { createSeedState, loadLocalState, saveLocalState } from './lib/storage';
import type {
  ActivityActionType,
  ActivityLogEntry,
  AppState,
  CloudUserProfile,
  CreditLedgerEntry,
  Customer,
  DiagnosticLog,
  Expense,
  FeatureRequest,
  InventoryItem,
  InvoiceAlert,
  Order,
  OrderAlertConfig,
  OrderStatus,
  PageId,
  PaymentMethod,
  PrintDocument,
  PrinterSettings,
  ProductItem,
  PublicLoginConfig,
  RegistrationRequest,
  StaffDirectoryEntry,
  TrashItem,
  TreasuryTransaction,
  UserAccount,
  UserInvite,
  UserPresence,
  UserRole,
} from './types';
import { ActivityFeedModal } from './components/ActivityFeedModal';
import { AlertPopupBanner } from './components/AlertPopupBanner';
import { LoginScreen } from './components/LoginScreen';
import { OrderDetailsModal } from './components/OrderDetailsModal';
import { type OrderDraft, OrderFormModal } from './components/OrderFormModal';
import { PrintSheet } from './components/PrintSheet';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ImagePickerField } from './components/ui/ImagePicker';
import { Modal, ToastContainer, type ToastMessage, btnPrimary, btnSecondary } from './components/ui/Primitives';
import { WhatsAppModal } from './components/WhatsAppModal';
import { AccountsPage } from './components/pages/AccountsPage';
import { AlertsPage } from './components/pages/AlertsPage';
import { AttendancePage } from './components/pages/AttendancePage';
import { ControlPanelPage } from './components/pages/ControlPanelPage';
import { CreditLedgerPage } from './components/pages/CreditLedgerPage';
import { CustomersPage } from './components/pages/CustomersPage';
import { DashboardPage } from './components/pages/DashboardPage';
import { DiagnosticsPage } from './components/pages/DiagnosticsPage';
import { ExpensesPage } from './components/pages/ExpensesPage';
import { InventoryPage } from './components/pages/InventoryPage';
import { OrdersPage } from './components/pages/OrdersPage';
import { ReportsPage } from './components/pages/ReportsPage';
import { SchedulePage } from './components/pages/SchedulePage';
import { SettingsBackupPage } from './components/pages/SettingsBackupPage';
import { ShippingPage } from './components/pages/ShippingPage';
import { TrashPage } from './components/pages/TrashPage';
import { TreasuryPage } from './components/pages/TreasuryPage';
import { UsersPage } from './components/pages/UsersPage';
import { WhatsAppHubPage } from './components/pages/WhatsAppHubPage';

const NAV_ICONS: Record<PageId, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  orders: ClipboardList,
  whatsapp_hub: MessageCircle,
  schedule: CalendarDays,
  accounts: FileCheck2,
  alerts: BellRing,
  credit_ledger: CreditCard,
  shipping: Truck,
  customers: Users,
  inventory: Package,
  expenses: Receipt,
  treasury: Vault,
  reports: BarChart3,
  attendance: Clock,
  users: UserCog,
  control_panel: ShieldCheck,
  diagnostics: Activity,
  backup: HardDrive,
  trash: Trash2,
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadLocalState());
  const [printerSettings, setPrinterSettings] = useState<PrinterSettings>(() => loadPrinterSettings());
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Cloud Auth & Config state
  const [authReady, setAuthReady] = useState(false);
  const [firebaseEmail, setFirebaseEmail] = useState<string | null>(null);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [cloudProfile, setCloudProfile] = useState<CloudUserProfile | null>(null);
  const [pendingRegReq, setPendingRegReq] = useState<RegistrationRequest | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [publicConfig, setPublicConfig] = useState<PublicLoginConfig>(DEFAULT_PUBLIC_LOGIN_CONFIG);
  const [globalSettings, setGlobalSettings] = useState<GlobalCloudSettings>(() => {
    const seed = createSeedState();
    return {
      company: seed.company,
      annualBudget: seed.annualBudget,
      rolePermissions: DEFAULT_ROLE_PERMISSIONS,
      disabledModules: [],
      customStages: [],
      customOrderFields: [],
      globalAlertRules: [],
      nextDoSeq: seed.nextDoSeq,
      nextOrderSeq: seed.nextOrderSeq,
      updatedAt: nowDateTimeStr(),
    };
  });

  // Cloud Admin & Collaboration state
  const [cloudUsers, setCloudUsers] = useState<CloudUserProfile[]>([]);
  const [staffDirectory, setStaffDirectory] = useState<StaffDirectoryEntry[]>([]);
  const [regRequests, setRegRequests] = useState<RegistrationRequest[]>([]);
  const [userInvites, setUserInvites] = useState<UserInvite[]>([]);
  const [alerts, setAlerts] = useState<InvoiceAlert[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [unreadActivityCount, setUnreadActivityCount] = useState(0);
  const [liveClock, setLiveClock] = useState(() => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      date: todayISO(),
      time: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
    };
  });
  const [diagLogs, setDiagLogs] = useState<DiagnosticLog[]>([]);
  const [featureRequests, setFeatureRequests] = useState<FeatureRequest[]>([]);
  const [presenceList, setPresenceList] = useState<UserPresence[]>([]);
  const [onlinePopoverOpen, setOnlinePopoverOpen] = useState(false);
  const [printGate, setPrintGate] = useState<{ order: Order; note?: string; finalImage: string } | null>(null);
  const [popupAlert, setPopupAlert] = useState<InvoiceAlert | null>(null);
  const seenAlertIdsRef = useRef<Set<string>>(new Set());
  const alertsBootedRef = useRef(false);
  const seenActivityIdsRef = useRef<Set<string>>(new Set());
  const activityBootedRef = useRef(false);
  const autoAttendanceInitRef = useRef(false);
  const activeAttendanceRef = useRef<AppState['attendance'][number] | null>(null);
  const [noticeDismissedText, setNoticeDismissedText] = useState<string>('');

  // Modals & notifications
  const [orderFormOpen, setOrderFormOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [orderPrefill, setOrderPrefill] = useState<Partial<OrderDraft> | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [whatsAppOrder, setWhatsAppOrder] = useState<Order | null>(null);
  const [printDoc, setPrintDoc] = useState<PrintDocument | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // Keep local backup copy updated
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [state.theme]);

  // Apply dynamic @page print CSS
  useEffect(() => {
    applyPrintPageStyle(printerSettings);
  }, [printerSettings]);

  // Live local clock (date + HH:MM:SS) with zero Firestore cost
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      setLiveClock({
        date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
        time: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
      });
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  // Boot: test Firestore reachability & load public login config
  useEffect(() => {
    testConnection().catch(() => {});
    loadPublicLoginConfig().then((cfg) => setPublicConfig(cfg));
  }, []);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthError(null);
      if (!user) {
        setFirebaseUid(null);
        setFirebaseEmail(null);
        setCloudProfile(null);
        setPendingRegReq(null);
        setAuthReady(true);
        return;
      }

      setFirebaseUid(user.uid);
      setFirebaseEmail(user.email || '');
      const isPasswordUser = user.providerData.some((p) => p.providerId === 'password');
      if (!user.emailVerified && !isPasswordUser) {
        setAuthError('يجب أن يكون بريدك الإلكتروني مفعّلاً وموثقاً عبر Google للدخول.');
        setCloudProfile(null);
        await emitSecurityAlert({
          actorUid: user.uid,
          actorEmail: user.email || '',
          actorName: user.displayName || 'مستخدم غير موثق',
          eventType: 'unverified_login',
          title: 'محاولة دخول ببريد غير موثق',
          message: `حاول الحساب ${user.email || user.uid} تسجيل الدخول ببريد إلكتروني غير موثق.`,
        });
        setAuthReady(true);
        return;
      }

      try {
        const profile = await ensureAdminUserProfile(
          user.uid,
          user.email || '',
          user.displayName || 'مستخدم المصرية'
        );
        if (!profile.approved || !profile.active) {
          setAuthError('هذا الحساب موقوف حالياً من قبل الإدارة.');
          setCloudProfile(null);
          await emitSecurityAlert({
            actorUid: user.uid,
            actorEmail: user.email || '',
            actorName: profile.fullName,
            actorRole: profile.role,
            eventType: 'disabled_account_login',
            title: `محاولة دخول لحساب موقوف: ${profile.fullName}`,
            message: `حاول الحساب الموقوف ${user.email} (${profile.role}) تسجيل الدخول إلى النظام.`,
          });
        } else {
          setCloudProfile(profile);
          setPendingRegReq(null);
        }
      } catch {
        // Not yet approved — check for existing registration request
        setCloudProfile(null);
        try {
          const req = await getRegistrationRequest(user.uid);
          setPendingRegReq(req);
          if (req?.status === 'rejected') {
            await emitSecurityAlert({
              actorUid: user.uid,
              actorEmail: user.email || '',
              actorName: req.fullName,
              actorRole: req.desiredRole,
              eventType: 'rejected_account_login',
              title: `محاولة دخول لحساب مرفوض: ${req.fullName}`,
              message: `حاول الحساب المرفوض سابقاً ${user.email} الدخول إلى النظام مجدداً.`,
            });
          }
        } catch {
          setPendingRegReq(null);
        }
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const isAdmin = useMemo(() => {
    if (!cloudProfile) return false;
    return cloudProfile.email === ADMIN_EMAIL || cloudProfile.role === 'مدير عام';
  }, [cloudProfile]);

  const activeUser: UserAccount = useMemo(() => {
    if (cloudProfile) {
      return {
        id: cloudProfile.uid,
        username: cloudProfile.username,
        fullName: cloudProfile.fullName,
        role: cloudProfile.role,
        phone: cloudProfile.phone,
        active: cloudProfile.active,
        createdAt: cloudProfile.createdAt,
      };
    }
    return state.users[0];
  }, [cloudProfile, state.users]);

  const canViewFinance = useMemo(() => {
    if (!cloudProfile) return false;
    return isAdmin || FINANCE_ROLES.includes(cloudProfile.role);
  }, [cloudProfile, isAdmin]);

  const canCreateOrder = useMemo(() => {
    if (!cloudProfile) return false;
    return isAdmin || ORDER_CREATOR_ROLES.includes(cloudProfile.role);
  }, [cloudProfile, isAdmin]);

  // Real-time Firestore Subscriptions once authenticated & approved
  useEffect(() => {
    if (!authReady || !cloudProfile?.approved || !cloudProfile?.active) return;

    const unsubs: (() => void)[] = [];

    unsubs.push(
      subscribeDoc<PublicLoginConfig>('publicConfig', 'login', (cfg) => {
        if (cfg) setPublicConfig({ ...DEFAULT_PUBLIC_LOGIN_CONFIG, ...cfg });
      })
    );

    unsubs.push(
      subscribeDoc<GlobalCloudSettings>('settings', 'global', (cfg) => {
        if (cfg) {
          setGlobalSettings(cfg);
          setState((prev) => ({
            ...prev,
            company: cfg.company || prev.company,
            annualBudget: cfg.annualBudget || prev.annualBudget,
            rolePermissions: cfg.rolePermissions || prev.rolePermissions,
            nextDoSeq: typeof cfg.nextDoSeq === 'number' ? cfg.nextDoSeq : prev.nextDoSeq,
            nextOrderSeq: typeof cfg.nextOrderSeq === 'number' ? cfg.nextOrderSeq : prev.nextOrderSeq,
          }));
        }
      })
    );

    unsubs.push(
      subscribeCollection<StaffDirectoryEntry>('staffDirectory', 100, (rows) => {
        setStaffDirectory(rows);
      })
    );

    unsubs.push(
      subscribeCollection<Order>('orders', 250, (rows) => {
        setState((prev) => ({
          ...prev,
          orders: rows.sort((a, b) => `${b.createdAt} ${b.createdTime}`.localeCompare(`${a.createdAt} ${a.createdTime}`)),
        }));
      })
    );

    unsubs.push(
      subscribeCollection<Customer>('customers', 250, (rows) => {
        setState((prev) => ({ ...prev, customers: rows }));
      })
    );

    unsubs.push(
      subscribeCollection<AppState['couriers'][number]>('couriers', 60, (rows) => {
        setState((prev) => ({ ...prev, couriers: rows }));
      })
    );

    unsubs.push(
      subscribeCollection<InventoryItem>('inventory', 120, (rows) => {
        setState((prev) => ({ ...prev, inventory: rows }));
      })
    );

    unsubs.push(
      subscribeCollection<ProductItem>('products', 120, (rows) => {
        setState((prev) => ({ ...prev, products: rows }));
      })
    );

    if (canViewFinance) {
      unsubs.push(
        subscribeCollection<Expense>('expenses', 200, (rows) => {
          setState((prev) => ({ ...prev, expenses: rows }));
        })
      );

      unsubs.push(
        subscribeCollection<TreasuryTransaction>('treasuryTransactions', 300, (rows) => {
          const sorted = [...rows].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
          setState((prev) => ({
            ...prev,
            treasury: {
              balance: computeTreasuryBalance(sorted),
              transactions: sorted,
            },
          }));
        })
      );

      unsubs.push(
        subscribeCollection<CreditLedgerEntry>('creditLedger', 200, (rows) => {
          setState((prev) => ({ ...prev, creditLedger: rows }));
        })
      );
    } else {
      setState((prev) => ({
        ...prev,
        expenses: [],
        creditLedger: [],
        treasury: { balance: 0, transactions: [] },
      }));
    }

    unsubs.push(
      subscribeCollection<AppState['attendance'][number]>('attendance', 200, async (rows) => {
        setState((prev) => ({ ...prev, attendance: rows }));

        // Automatic check-in on open & cleanup of stale previous-session open shifts
        if (autoAttendanceInitRef.current) return;
        autoAttendanceInitRef.current = true;

        const today = todayISO();
        const myOpenRecords = rows.filter((r) => r.userId === cloudProfile.uid && !r.checkOutTime);
        const lastSeenKey = `almasrya_att_lastseen_${cloudProfile.uid}`;
        const savedLastSeen = Number(window.localStorage.getItem(lastSeenKey) || 0);

        let todayOpen: AppState['attendance'][number] | null = null;
        for (const rec of myOpenRecords) {
          if (rec.date === today) {
            todayOpen = rec;
          } else {
            // Auto-close previous day's unclosed shift using saved heartbeat or safe check-in + 1 min
            const endMs =
              savedLastSeen > rec.checkInAtMs
                ? Math.min(savedLastSeen, Date.now())
                : rec.checkInAtMs + 60_000;
            const endDate = new Date(endMs);
            const pad = (n: number) => String(n).padStart(2, '0');
            const workedMinutes = Math.max(1, Math.round((endMs - rec.checkInAtMs) / 60_000));
            const closedRec = {
              ...rec,
              checkOutTime: `${pad(endDate.getHours())}:${pad(endDate.getMinutes())}`,
              checkOutAtMs: endMs,
              workedMinutes,
              status: 'انصرف' as const,
            };
            upsertDoc('attendance', rec.id, closedRec as unknown as Record<string, unknown>).catch(() => {});
          }
        }

        if (todayOpen) {
          activeAttendanceRef.current = todayOpen;
          window.localStorage.setItem(lastSeenKey, String(Date.now()));
          return;
        }

        const nowMs = Date.now();
        const rec: AppState['attendance'][number] = {
          id: uid('att'),
          userId: cloudProfile.uid,
          username: cloudProfile.username,
          fullName: cloudProfile.fullName,
          role: cloudProfile.role,
          date: today,
          checkInTime: nowTimeHHMM(),
          checkInAtMs: nowMs,
          status: 'حاضر',
          locationLabel: 'دخول تلقائي للنظام',
        };
        activeAttendanceRef.current = rec;
        window.localStorage.setItem(lastSeenKey, String(nowMs));
        try {
          await upsertDoc('attendance', rec.id, rec as unknown as Record<string, unknown>);
          await logActivity({
            action: 'حضور',
            module: 'الحضور والانصراف',
            summary: `تسجيل حضور تلقائي: ${cloudProfile.fullName}`,
            details: `الساعة ${rec.checkInTime}`,
            actorUid: cloudProfile.uid,
            actorName: cloudProfile.fullName,
            actorRole: cloudProfile.role,
          });
          toast(`تم تسجيل حضورك تلقائياً الساعة ${rec.checkInTime}`, 'info');
        } catch {
          // ignore if offline
        }
      })
    );

    unsubs.push(
      subscribeCollection<TrashItem>('trash', 100, (rows) => {
        setState((prev) => ({ ...prev, trash: rows }));
      })
    );

    unsubs.push(
      subscribeCollection<InvoiceAlert>('alerts', 100, (rows) => {
        setAlerts(rows);
        if (!alertsBootedRef.current) {
          rows.forEach((a) => seenAlertIdsRef.current.add(a.id));
          alertsBootedRef.current = true;
          return;
        }
        // Check for newly arrived unread alert matching current user
        // Security & registration alerts stay in the bell inbox ONLY (no floating popup or chime)
        for (const a of rows) {
          if (seenAlertIdsRef.current.has(a.id)) continue;
          seenAlertIdsRef.current.add(a.id);
          const isPopupEligible = !a.kind || a.kind === 'stage' || a.kind === 'direct';
          if (
            isPopupEligible &&
            !a.readBy.includes(cloudProfile.uid) &&
            checkUserMatchesAlert(a, cloudProfile.uid, cloudProfile.role)
          ) {
            setPopupAlert(a);
            playAlertChime();
            showBrowserNotification(a.title, `${a.orderNumber} — ${a.message}`, a.id);
          }
        }
      })
    );

    unsubs.push(
      subscribeCollection<UserPresence>('presence', 80, (rows) => {
        setPresenceList(rows);
      })
    );

    unsubs.push(
      subscribeCollection<ActivityLogEntry>('activityLogs', 120, (rows) => {
        const sorted = [...rows].sort((a, b) => (b.timestampMs || 0) - (a.timestampMs || 0));
        setActivityLogs(sorted);
        if (!activityBootedRef.current) {
          sorted.forEach((l) => seenActivityIdsRef.current.add(l.id));
          activityBootedRef.current = true;
          return;
        }
        let addedCount = 0;
        for (const entry of sorted) {
          if (seenActivityIdsRef.current.has(entry.id)) continue;
          seenActivityIdsRef.current.add(entry.id);
          if (!canViewFinance && entry.isFinanceOnly) continue;
          if (entry.actorUid !== cloudProfile.uid) {
            addedCount += 1;
            toast(`${entry.actorName} (${entry.time}): ${entry.summary}`, 'info');
          }
        }
        if (addedCount > 0) {
          setUnreadActivityCount((c) => c + addedCount);
        }
      })
    );

    unsubs.push(
      subscribeCollection<DiagnosticLog>('diagnosticsLog', 50, (rows) => {
        setDiagLogs(rows);
      })
    );

    unsubs.push(
      subscribeCollection<FeatureRequest>('featureRequests', 100, (rows) => {
        setFeatureRequests(rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      })
    );

    if (isAdmin) {
      unsubs.push(
        subscribeCollection<CloudUserProfile>('users', 100, (rows) => {
          setCloudUsers(rows);
        })
      );
      unsubs.push(
        subscribeCollection<RegistrationRequest>('registrationRequests', 100, (rows) => {
          setRegRequests(rows);
        })
      );
      unsubs.push(
        subscribeCollection<UserInvite>('userInvites', 100, (rows) => {
          setUserInvites(rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        })
      );
    }

    return () => {
      alertsBootedRef.current = false;
      activityBootedRef.current = false;
      autoAttendanceInitRef.current = false;
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, cloudProfile, isAdmin, canViewFinance, toast]);

  // Automatic attendance heartbeat & auto check-out on tab/window close
  useEffect(() => {
    if (!authReady || !cloudProfile?.approved || !cloudProfile?.active) return;
    const lastSeenKey = `almasrya_att_lastseen_${cloudProfile.uid}`;

    const beat = () => {
      window.localStorage.setItem(lastSeenKey, String(Date.now()));
    };
    beat();
    const timer = setInterval(beat, 30_000);

    const handleClose = () => {
      beat();
      const rec = activeAttendanceRef.current;
      if (!rec || rec.checkOutTime) return;
      const nowMs = Date.now();
      const workedMinutes = Math.max(1, Math.round((nowMs - rec.checkInAtMs) / 60_000));
      const closedRec: AppState['attendance'][number] = {
        ...rec,
        checkOutTime: nowTimeHHMM(),
        checkOutAtMs: nowMs,
        workedMinutes,
        status: 'انصرف',
      };
      activeAttendanceRef.current = null;
      upsertDoc('attendance', rec.id, closedRec as unknown as Record<string, unknown>).catch(() => {});
    };

    window.addEventListener('pagehide', handleClose);
    window.addEventListener('beforeunload', handleClose);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pagehide', handleClose);
      window.removeEventListener('beforeunload', handleClose);
    };
  }, [authReady, cloudProfile]);

  // Heartbeat for live online presence (quota-friendly: on mount, page change, and every 90s while visible)
  useEffect(() => {
    if (!authReady || !cloudProfile?.approved || !cloudProfile?.active) return;
    const ping = (online = true) => {
      upsertPresence({
        uid: cloudProfile.uid,
        fullName: cloudProfile.fullName,
        username: cloudProfile.username,
        role: cloudProfile.role,
        currentPage: activePage,
        online,
        lastSeenMs: Date.now(),
        lastSeenAt: nowDateTimeStr(),
      });
    };
    ping(true);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') ping(true);
    }, 90_000);
    const onVis = () => {
      if (document.visibilityState === 'visible') ping(true);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [authReady, cloudProfile, activePage]);

  const onlineUsers = useMemo(() => {
    const now = Date.now();
    return presenceList
      .filter((p) => p.online && now - p.lastSeenMs < 240_000)
      .sort((a, b) => b.lastSeenMs - a.lastSeenMs);
  }, [presenceList]);

  const recordActivity = useCallback(
    async (
      action: ActivityActionType,
      module: string,
      summary: string,
      details?: string,
      isFinanceOnly = false
    ) => {
      if (!cloudProfile) return;
      await logActivity({
        action,
        module,
        summary,
        details,
        actorUid: cloudProfile.uid,
        actorName: cloudProfile.fullName,
        actorRole: cloudProfile.role,
        isFinanceOnly,
      });
    },
    [cloudProfile]
  );

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول عبر Google');
    }
  };

  const handlePasswordSignIn = async (identifier: string, password: string) => {
    setAuthError(null);
    const resolvedEmail = resolveAuthEmail(identifier);
    try {
      await signInWithEmailAndPassword(auth, resolvedEmail, password);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      let msg = 'تعذر تسجيل الدخول باسم المستخدم أو كلمة المرور.';
      if (code === 'auth/operation-not-allowed') {
        msg = 'الدخول بالاسم وكلمة المرور غير مفعّل بعد في Firebase Console (Authentication → Sign-in method → Email/Password).';
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        msg = 'اسم المستخدم أو كلمة المرور غير صحيحة.';
      } else if (code === 'auth/too-many-requests') {
        msg = 'تم إيقاف المحاولات مؤقتاً بسبب كثرة المحاولات الخاطئة. حاول بعد قليل.';
      } else if (code === 'auth/user-disabled') {
        msg = 'هذا الحساب موقوف من الإدارة.';
      } else if (code === 'auth/invalid-email') {
        msg = 'صيغة اسم المستخدم أو البريد الإلكتروني غير صحيحة.';
      }
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const handleCreatePasswordUser = async (data: {
    fullName: string;
    username: string;
    password: string;
    email?: string;
    phone?: string;
    role: UserRole;
  }) => {
    if (!isAdmin) {
      toast('إضافة المستخدمين متاحة للمدير العام فقط', 'error');
      return;
    }
    const identifier = (data.email || '').trim() || data.username.trim();
    const { uid: createdUid, email: createdEmail } = await provisionPasswordAccount(identifier, data.password);
    await adminCreateMemberProfile({
      uid: createdUid,
      email: createdEmail,
      username: data.username,
      fullName: data.fullName,
      role: data.role,
      phone: data.phone,
    });
    await recordActivity(
      'إضافة',
      'المستخدمون',
      `إضافة مستخدم جديد: ${data.fullName} بدور «${data.role}»`,
      `اسم المستخدم: ${data.username}`
    );
    toast(`تم إنشاء حساب «${data.fullName}» وتعيين دوره «${data.role}» بنجاح`);
  };

  const handleSaveRolePermissions = async (nextPermissions: Record<UserRole, PageId[]>) => {
    if (!isAdmin) return;
    const nextSettings: GlobalCloudSettings = {
      ...globalSettings,
      rolePermissions: nextPermissions,
      updatedAt: nowDateTimeStr(),
    };
    await saveGlobalSettings(nextSettings);
    setGlobalSettings(nextSettings);
    setState((prev) => ({ ...prev, rolePermissions: nextPermissions }));
    await recordActivity('دور', 'الأدوار والصلاحيات', 'تحديث مصفوفة صلاحيات الأدوار في النظام');
    toast('تم حفظ صلاحيات الأدوار ومزامنتها مع كل المستخدمين');
  };

  const handleSignOut = async () => {
    if (cloudProfile) {
      const rec = activeAttendanceRef.current;
      if (rec && !rec.checkOutTime) {
        const nowMs = Date.now();
        const workedMinutes = Math.max(1, Math.round((nowMs - rec.checkInAtMs) / 60_000));
        const closedRec: AppState['attendance'][number] = {
          ...rec,
          checkOutTime: nowTimeHHMM(),
          checkOutAtMs: nowMs,
          workedMinutes,
          status: 'انصرف',
        };
        activeAttendanceRef.current = null;
        try {
          await upsertDoc('attendance', rec.id, closedRec as unknown as Record<string, unknown>);
          await recordActivity(
            'حضور',
            'الحضور والانصراف',
            `تسجيل انصراف تلقائي: ${cloudProfile.fullName}`,
            `المدة: ${Math.floor(workedMinutes / 60)}س ${workedMinutes % 60}د`
          );
        } catch {
          // proceed with sign out even if network hiccups
        }
      }
      await markPresenceOffline(cloudProfile.uid, cloudProfile, activePage);
    }
    autoAttendanceInitRef.current = false;
    await signOut(auth);
    setActivePage('dashboard');
  };

  const selectedOrder = useMemo(() => {
    return state.orders.find((o) => o.id === selectedOrderId) || null;
  }, [state.orders, selectedOrderId]);

  const allowedPages = useMemo(() => {
    const base = state.rolePermissions[activeUser.role] || ['dashboard'];
    const disabled = globalSettings.disabledModules || [];
    return base.filter((p) => {
      if (!canViewFinance && FINANCE_PAGES.includes(p)) return false;
      if (isAdmin) return true;
      return !disabled.includes(p);
    });
  }, [state.rolePermissions, activeUser.role, globalSettings.disabledModules, isAdmin, canViewFinance]);

  useEffect(() => {
    if (!authReady || !cloudProfile) return;
    if (!allowedPages.includes(activePage)) {
      setActivePage('dashboard');
    }
  }, [activePage, allowedPages, authReady, cloudProfile]);

  const counts = useMemo(() => {
    const openOrders = state.orders.filter((o) => o.status !== 'ملغى' && o.status !== 'مقفول').length;
    const pendingAccounts = state.orders.filter((o) => o.status === 'بانتظار الحسابات').length;
    const openCredit = state.creditLedger.filter((c) => c.remaining > 0).length;
    const unreadAlerts = cloudProfile
      ? alerts.filter(
          (a) => !a.readBy.includes(cloudProfile.uid) && checkUserMatchesAlert(a, cloudProfile.uid, cloudProfile.role)
        ).length
      : 0;
    const pendingReqs = isAdmin ? regRequests.filter((r) => r.status === 'pending').length : 0;
    return { openOrders, pendingAccounts, openCredit, unreadAlerts, pendingReqs, trash: state.trash.length };
  }, [state.orders, state.creditLedger, state.trash, alerts, cloudProfile, isAdmin, regRequests]);

  const navigate = (page: PageId) => {
    if (!allowedPages.includes(page)) {
      toast('ليس لديك صلاحية للوصول إلى هذا القسم', 'error');
      if (cloudProfile) {
        emitSecurityAlert({
          actorUid: cloudProfile.uid,
          actorEmail: cloudProfile.email,
          actorName: cloudProfile.fullName,
          actorRole: cloudProfile.role,
          eventType: 'unauthorized_page_access',
          title: `محاولة وصول غير مصرح به: ${PAGE_META[page].short}`,
          message: `حاول ${cloudProfile.fullName} (${cloudProfile.role}) فتح قسم «${PAGE_META[page].title}» غير المسموح له.`,
        });
      }
      return;
    }
    setActivePage(page);
    setSidebarOpen(false);
  };

  const triggerPrint = async (doc: PrintDocument) => {
    setPrintDoc(doc);
    toast('جاري تجهيز وتحميل ملف PDF...', 'info');
    try {
      await downloadDocumentAsPdf(doc, state, !canViewFinance);
      toast('تم تصدير وتحميل ملف PDF بنجاح');
    } catch (err) {
      console.error('PDF export failed, falling back to print:', err);
      toast('تعذر التحميل المباشر — جاري فتح نافذة الطباعة', 'info');
      setTimeout(() => {
        window.print();
      }, 150);
    }
  };

  // --- Helper to trigger invoice stage alerts ---
  const fireStageAlerts = async (order: Order, fromStatus: string, toStatus: string) => {
    if (!cloudProfile) return;
    const candidates: { targetUserId: string; targetRole: string; message: string }[] = [];

    if (
      order.alertConfig?.enabled &&
      (order.alertConfig.onStage === 'ANY' || order.alertConfig.onStage === toStatus)
    ) {
      candidates.push({
        targetUserId: order.alertConfig.targetUserId,
        targetRole: order.alertConfig.targetRole,
        message: order.alertConfig.message,
      });
    }

    (globalSettings.globalAlertRules || []).forEach((rule) => {
      if (rule.enabled && rule.onStage === toStatus) {
        candidates.push({
          targetUserId: rule.targetUserId,
          targetRole: rule.targetRole,
          message: rule.message,
        });
      }
    });

    for (const c of candidates) {
      const alertDoc: InvoiceAlert = {
        id: uid('alrt'),
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        fromStatus,
        toStatus,
        title: `انتقل الطلب ${order.orderNumber} إلى «${toStatus}»`,
        message: c.message,
        targetUserId: c.targetUserId,
        targetRole: c.targetRole,
        createdBy: activeUser.fullName,
        createdByUid: cloudProfile.uid,
        readBy: [],
        createdAt: nowDateTimeStr(),
      };
      await createInvoiceAlert(alertDoc);
    }
  };

  // --- Order CRUD & Workflow ---
  const handleSaveOrder = async (draft: OrderDraft, editingId: string | null) => {
    if (!editingId && !canCreateOrder) {
      toast('إضافة الطلبات الجديدة مسموحة فقط للمدير العام والاستقبال والمصمم', 'error');
      if (cloudProfile) {
        await emitSecurityAlert({
          actorUid: cloudProfile.uid,
          actorEmail: cloudProfile.email,
          actorName: cloudProfile.fullName,
          actorRole: cloudProfile.role,
          eventType: 'unauthorized_order_create',
          title: `محاولة إضافة طلب غير مصرح بها`,
          message: `حاول ${cloudProfile.fullName} (${cloudProfile.role}) إنشاء طلب جديد بدون صلاحية.`,
        });
      }
      return;
    }

    const safeUnitPrice = canViewFinance ? draft.unitPrice : 0;
    const safeDiscount = canViewFinance ? draft.discount : 0;
    const safeDeposit = canViewFinance ? draft.deposit : 0;
    const safeShippingFee = canViewFinance ? draft.shippingFee : 0;
    const subtotal = Math.round(draft.qty * safeUnitPrice * 100) / 100;
    const total = Math.max(0, Math.round((subtotal - safeDiscount + safeShippingFee) * 100) / 100);
    const remaining = Math.max(0, Math.round((total - safeDeposit) * 100) / 100);

    let customer = state.customers.find(
      (c) => (draft.customerPhone && c.phone === draft.customerPhone) || c.name === draft.customerName
    );
    if (!customer) {
      customer = {
        id: uid('c'),
        name: draft.customerName.trim(),
        phone: draft.customerPhone.trim(),
        address: draft.customerAddress.trim(),
        createdAt: todayISO(),
      };
      await upsertDoc('customers', customer.id, customer as unknown as Record<string, unknown>);
    }

    if (editingId) {
      const existing = state.orders.find((o) => o.id === editingId);
      if (!existing) return;
      const keepUnit = canViewFinance ? draft.unitPrice : existing.unitPrice;
      const keepDiscount = canViewFinance ? draft.discount : existing.discount;
      const keepDeposit = canViewFinance ? draft.deposit : existing.deposit;
      const keepShipping = canViewFinance ? draft.shippingFee : existing.shippingFee;
      const editSubtotal = Math.round(draft.qty * keepUnit * 100) / 100;
      const editTotal = Math.max(0, Math.round((editSubtotal - keepDiscount + keepShipping) * 100) / 100);
      const editRemaining = Math.max(0, Math.round((editTotal - keepDeposit) * 100) / 100);
      const updated: Order = {
        ...existing,
        ...draft,
        unitPrice: keepUnit,
        discount: keepDiscount,
        deposit: keepDeposit,
        shippingFee: keepShipping,
        paymentMethod: canViewFinance ? draft.paymentMethod : existing.paymentMethod,
        paymentReference: canViewFinance ? (draft.paymentReference.trim() || existing.paymentReference) : existing.paymentReference,
        paymentProofUrl: canViewFinance ? (draft.paymentProofUrl || existing.paymentProofUrl) : existing.paymentProofUrl,
        designImageUrl: draft.designImageUrl || undefined,
        finalDesignImageUrl: draft.finalDesignImageUrl || undefined,
        invoiceStage: canViewFinance
          ? (draft.saveAsDesignDraft ? 'design_draft' : 'issued')
          : existing.invoiceStage || 'design_draft',
        customerId: customer.id,
        subtotal: editSubtotal,
        total: editTotal,
        remaining: editRemaining,
        auditLog: [
          ...existing.auditLog,
          {
            id: uid('aud'),
            at: nowDateTimeStr(),
            by: activeUser.fullName,
            role: activeUser.role,
            action: 'تعديل بيانات الطلب',
          },
        ],
      };
      await upsertDoc('orders', updated.id, updated as unknown as Record<string, unknown>);
      await recordActivity('تعديل', 'الطلبات', `تعديل الطلب ${updated.orderNumber} (${updated.customerName})`, updated.itemTitle);
      toast('تم حفظ تعديلات الطلب سحابياً');
      return;
    }

    const isDesignDraft = !canViewFinance || draft.saveAsDesignDraft;
    const orderNumber = generateOrderNumber(draft.category, state.nextOrderSeq);
    const newOrder: Order = {
      id: uid('o'),
      orderNumber,
      category: draft.category,
      orderChannel: draft.orderChannel,
      customerId: customer.id,
      customerName: draft.customerName.trim(),
      customerPhone: draft.customerPhone.trim(),
      customerAddress: draft.customerAddress.trim(),
      itemTitle: draft.itemTitle.trim(),
      pressName: draft.pressName.trim() || undefined,
      material: draft.material.trim(),
      finish: draft.finish.trim(),
      size: draft.size.trim(),
      qty: draft.qty,
      unitPrice: safeUnitPrice,
      subtotal,
      discount: safeDiscount,
      shippingMethod: draft.shippingMethod,
      shippingZone: draft.shippingMethod === 'استلام من المقر' ? undefined : draft.shippingZone,
      shippingFee: safeShippingFee,
      shippingAddress: draft.shippingAddress.trim() || draft.customerAddress.trim(),
      courierId: draft.courierId || undefined,
      total,
      deposit: safeDeposit,
      remaining,
      codCollected: 0,
      paymentMethod: draft.paymentMethod,
      paymentReference: canViewFinance ? (draft.paymentReference.trim() || undefined) : undefined,
      paymentProofUrl: canViewFinance ? (draft.paymentProofUrl || undefined) : undefined,
      designImageUrl: draft.designImageUrl || undefined,
      finalDesignImageUrl: draft.finalDesignImageUrl || undefined,
      invoiceStage: isDesignDraft ? 'design_draft' : 'issued',
      status: 'استقبال',
      deliveryDate: draft.deliveryDate,
      deliveryTime: draft.deliveryTime,
      createdAt: todayISO(),
      createdTime: nowTimeHHMM(),
      createdBy: activeUser.fullName,
      designNotes: draft.designNotes.trim() || undefined,
      customFields: Object.keys(draft.customFields || {}).length > 0 ? draft.customFields : undefined,
      isAccountClosed: false,
      auditLog: [
        {
          id: uid('aud'),
          at: nowDateTimeStr(),
          by: activeUser.fullName,
          role: activeUser.role,
          action: isDesignDraft
            ? 'حفظ نصف الفاتورة الأول (بانتظار إضافة الأسعار وإصدار الفاتورة)'
            : safeDeposit > 0
            ? `إنشاء الطلب وإصدار الفاتورة مع عربون (${safeDeposit.toLocaleString('en-US')} ج.م)`
            : 'إنشاء الطلب وإصدار الفاتورة',
        },
      ],
    };

    await upsertDoc('orders', newOrder.id, newOrder as unknown as Record<string, unknown>);
    if (isDesignDraft && cloudProfile) {
      await emitDraftInvoiceAlert({
        order: newOrder,
        senderUid: cloudProfile.uid,
        senderName: cloudProfile.fullName,
        senderRole: cloudProfile.role,
      });
    }
    if (canViewFinance && safeDeposit > 0) {
      const tx: TreasuryTransaction = {
        id: uid('tr'),
        type: `عربون ${orderNumber} (${newOrder.customerName})`,
        direction: 'in',
        amount: safeDeposit,
        date: todayISO(),
        time: nowTimeHHMM(),
        by: activeUser.fullName,
        orderNumber,
        paymentMethod: draft.paymentMethod,
        paymentReference: draft.paymentReference.trim() || undefined,
        paymentProofUrl: draft.paymentProofUrl || undefined,
      };
      await upsertDoc('treasuryTransactions', tx.id, tx as unknown as Record<string, unknown>);
    }

    if (isAdmin) {
      await saveGlobalSettings({ ...globalSettings, nextOrderSeq: state.nextOrderSeq + 1 });
    } else {
      setState((prev) => ({ ...prev, nextOrderSeq: prev.nextOrderSeq + 1 }));
    }
    await recordActivity(
      'إضافة',
      'الطلبات',
      isDesignDraft
        ? `حفظ مسودة تصميم جديدة ${newOrder.orderNumber} (${newOrder.customerName})`
        : `إضافة طلب وفاتورة جديدة ${newOrder.orderNumber} (${newOrder.customerName})`,
      newOrder.itemTitle
    );
    toast(
      isDesignDraft
        ? 'تم حفظ نصف الفاتورة الأول وإرسال إشعار للمحاسب/المدير لإضافة الأسعار'
        : 'تم تسجيل الطلب الجديد وإصدار الفاتورة سحابياً'
    );
  };

  const handleChangeOrderStatus = async (orderId: string, status: OrderStatus, note?: string) => {
    const existing = state.orders.find((o) => o.id === orderId);
    if (!existing) return;
    // Require final design image before sending any order to printing
    if (status === 'طباعة' && !existing.finalDesignImageUrl) {
      setPrintGate({ order: existing, note, finalImage: '' });
      toast('يرجى إرفاق صورة التصميم النهائي قبل إرسال الطلب للطباعة', 'info');
      return;
    }
    const fromStatus = existing.status;
    const updated: Order = {
      ...existing,
      status,
      auditLog: [
        ...existing.auditLog,
        {
          id: uid('aud'),
          at: nowDateTimeStr(),
          by: activeUser.fullName,
          role: activeUser.role,
          action: note ? `تحويل الحالة إلى «${status}» — ${note}` : `تحويل الحالة إلى «${status}»`,
        },
      ],
    };
    await upsertDoc('orders', updated.id, updated as unknown as Record<string, unknown>);
    if (fromStatus !== status) {
      await fireStageAlerts(updated, fromStatus, status);
    }
    await recordActivity(
      'حالة',
      'الطلبات',
      `تغيير حالة ${updated.orderNumber} من «${fromStatus}» إلى «${status}»`,
      note || updated.customerName
    );
    toast(`تم تحديث حالة الطلب إلى «${status}»`);
  };

  const handleConfirmPrintGate = async () => {
    if (!printGate || !printGate.finalImage) return;
    const { order, note, finalImage } = printGate;
    const fromStatus = order.status;
    const updated: Order = {
      ...order,
      finalDesignImageUrl: finalImage,
      status: 'طباعة',
      auditLog: [
        ...order.auditLog,
        {
          id: uid('aud'),
          at: nowDateTimeStr(),
          by: activeUser.fullName,
          role: activeUser.role,
          action: note
            ? `إرفاق التصميم النهائي وتحويل الحالة إلى «طباعة» — ${note}`
            : 'إرفاق التصميم النهائي وتحويل الحالة إلى «طباعة»',
        },
      ],
    };
    await upsertDoc('orders', updated.id, updated as unknown as Record<string, unknown>);
    setPrintGate(null);
    if (fromStatus !== 'طباعة') {
      await fireStageAlerts(updated, fromStatus, 'طباعة');
    }
    await recordActivity('حالة', 'الطلبات', `إرفاق التصميم النهائي وإرسال ${updated.orderNumber} للطباعة`, updated.customerName);
    toast('تم إرفاق صورة التصميم النهائي وإرسال الطلب للطباعة');
  };

  const handleUpdateOrderImages = async (
    orderId: string,
    patch: { designImageUrl?: string; finalDesignImageUrl?: string; paymentProofUrl?: string }
  ) => {
    const existing = state.orders.find((o) => o.id === orderId);
    if (!existing) return;
    const updated: Order = {
      ...existing,
      ...(patch.designImageUrl !== undefined ? { designImageUrl: patch.designImageUrl || undefined } : {}),
      ...(patch.finalDesignImageUrl !== undefined ? { finalDesignImageUrl: patch.finalDesignImageUrl || undefined } : {}),
      ...(canViewFinance && patch.paymentProofUrl !== undefined ? { paymentProofUrl: patch.paymentProofUrl || undefined } : {}),
    };
    await upsertDoc('orders', updated.id, updated as unknown as Record<string, unknown>);
    await recordActivity('تعديل', 'الطلبات', `تحديث صور الطلب ${updated.orderNumber}`, updated.customerName);
    toast('تم تحديث صور الطلب بنجاح');
  };

  const handleIssueSecondHalf = async (
    orderId: string,
    payload: {
      unitPrice: number;
      discount: number;
      shippingFee: number;
      deposit: number;
      paymentMethod: PaymentMethod;
      paymentReference: string;
      paymentProofUrl: string;
    }
  ) => {
    if (!canViewFinance) {
      toast('تسعير وإصدار الفاتورة متاح للمدير العام والمحاسب فقط', 'error');
      return;
    }
    const existing = state.orders.find((o) => o.id === orderId);
    if (!existing) return;
    const subtotal = Math.round(existing.qty * payload.unitPrice * 100) / 100;
    const total = Math.max(0, Math.round((subtotal - payload.discount + payload.shippingFee) * 100) / 100);
    const remaining = Math.max(0, Math.round((total - payload.deposit) * 100) / 100);
    const prevDeposit = existing.deposit || 0;
    const addedDeposit = Math.max(0, payload.deposit - prevDeposit);

    const updated: Order = {
      ...existing,
      unitPrice: payload.unitPrice,
      subtotal,
      discount: payload.discount,
      shippingFee: payload.shippingFee,
      total,
      deposit: payload.deposit,
      remaining,
      paymentMethod: payload.paymentMethod,
      paymentReference: payload.paymentReference || existing.paymentReference,
      paymentProofUrl: payload.paymentProofUrl || existing.paymentProofUrl,
      invoiceStage: 'issued',
      pricedBy: activeUser.fullName,
      pricedAt: nowDateTimeStr(),
      auditLog: [
        ...existing.auditLog,
        {
          id: uid('aud'),
          at: nowDateTimeStr(),
          by: activeUser.fullName,
          role: activeUser.role,
          action: `اعتماد الأسعار وإصدار الفاتورة النهائية (الإجمالي ${total.toLocaleString('en-US')} ج.م)`,
        },
      ],
    };
    await upsertDoc('orders', updated.id, updated as unknown as Record<string, unknown>);
    if (addedDeposit > 0) {
      const tx: TreasuryTransaction = {
        id: uid('tr'),
        type: `عربون إصدار فاتورة ${updated.orderNumber} (${updated.customerName})`,
        direction: 'in',
        amount: addedDeposit,
        date: todayISO(),
        time: nowTimeHHMM(),
        by: activeUser.fullName,
        orderNumber: updated.orderNumber,
        paymentMethod: payload.paymentMethod,
        paymentReference: payload.paymentReference || undefined,
        paymentProofUrl: payload.paymentProofUrl || undefined,
      };
      await upsertDoc('treasuryTransactions', tx.id, tx as unknown as Record<string, unknown>);
    }
    await fireStageAlerts(updated, 'بانتظار التسعير', 'تم إصدار الفاتورة');
    await recordActivity(
      'مالية',
      'الحسابات والفواتير',
      `اعتماد الأسعار وإصدار فاتورة ${updated.orderNumber}`,
      `${updated.customerName} — الإجمالي ${total.toLocaleString('en-US')} ج.م`,
      true
    );
    toast('تم إضافة الأسعار وإصدار الفاتورة الرسمية بنجاح');
  };

  const handleSaveAlertConfig = async (orderId: string, config: OrderAlertConfig | null) => {
    if (!isAdmin) return;
    const existing = state.orders.find((o) => o.id === orderId);
    if (!existing) return;
    const updated: Order = { ...existing };
    if (config) updated.alertConfig = config;
    else delete updated.alertConfig;
    await upsertDoc('orders', updated.id, updated as unknown as Record<string, unknown>);
    toast(config ? 'تم حفظ قاعدة التنبيه للفاتورة' : 'تم إلغاء التنبيه عن الفاتورة');
  };

  const handleAssignCourier = async (orderId: string, courierId: string) => {
    const existing = state.orders.find((o) => o.id === orderId);
    if (!existing) return;
    const courier = state.couriers.find((c) => c.id === courierId);
    const updated: Order = {
      ...existing,
      courierId: courierId || undefined,
      auditLog: [
        ...existing.auditLog,
        {
          id: uid('aud'),
          at: nowDateTimeStr(),
          by: activeUser.fullName,
          role: activeUser.role,
          action: courier ? `إسناد الشحنة للمندوب ${courier.name}` : 'إزالة إسناد المندوب',
        },
      ],
    };
    await upsertDoc('orders', updated.id, updated as unknown as Record<string, unknown>);
    await recordActivity(
      'تعديل',
      'الشحن والمندوبين',
      courier ? `إسناد ${updated.orderNumber} للمندوب ${courier.name}` : `إزالة إسناد المندوب عن ${updated.orderNumber}`
    );
    toast('تم تحديث المندوب المكلف');
  };

  const handleAddOrderPayment = async (
    orderId: string,
    amount: number,
    addToTreasury: boolean,
    meta?: { paymentMethod?: PaymentMethod; paymentReference?: string; paymentProofUrl?: string }
  ) => {
    if (!canViewFinance) {
      toast('تحصيل الدفعات متاح للمدير العام والمحاسب فقط');
      return;
    }
    const target = state.orders.find((o) => o.id === orderId);
    if (!target) return;
    const applied = Math.min(amount, target.remaining);
    if (applied <= 0) return;

    const deposit = Math.round((target.deposit + applied) * 100) / 100;
    const remaining = Math.max(0, Math.round((target.total - deposit) * 100) / 100);
    const updated: Order = {
      ...target,
      deposit,
      remaining,
      paymentMethod: meta?.paymentMethod || target.paymentMethod,
      paymentReference: meta?.paymentReference || target.paymentReference,
      paymentProofUrl: meta?.paymentProofUrl || target.paymentProofUrl,
      auditLog: [
        ...target.auditLog,
        {
          id: uid('aud'),
          at: nowDateTimeStr(),
          by: activeUser.fullName,
          role: activeUser.role,
          action: `تحصيل دفعة بقيمة ${applied.toLocaleString('en-US')} ج.م${meta?.paymentMethod ? ` (${meta.paymentMethod})` : ''}`,
        },
      ],
    };
    await upsertDoc('orders', updated.id, updated as unknown as Record<string, unknown>);
    if (addToTreasury) {
      const tx: TreasuryTransaction = {
        id: uid('tr'),
        type: `دفعة ${target.orderNumber} (${target.customerName})`,
        direction: 'in',
        amount: applied,
        date: todayISO(),
        time: nowTimeHHMM(),
        by: activeUser.fullName,
        orderNumber: target.orderNumber,
        paymentMethod: meta?.paymentMethod,
        paymentReference: meta?.paymentReference,
        paymentProofUrl: meta?.paymentProofUrl,
      };
      await upsertDoc('treasuryTransactions', tx.id, tx as unknown as Record<string, unknown>);
    }
    await recordActivity(
      'مالية',
      'الحسابات والفواتير',
      `تحصيل دفعة ${applied.toLocaleString('en-US')} ج.م للطلب ${target.orderNumber}`,
      target.customerName,
      true
    );
    toast('تم تسجيل الدفعة وتحديث الرصيد');
  };

  const handleIssueDeliveryOrder = async (orderId: string) => {
    const target = state.orders.find((o) => o.id === orderId);
    if (!target) return;
    const doNum = `DO-${state.nextDoSeq}`;
    const updated: Order = {
      ...target,
      deliveryOrderNumber: doNum,
      deliveryOrderIssuedBy: activeUser.fullName,
      deliveryOrderIssuedAt: nowDateTimeStr(),
      auditLog: [
        ...target.auditLog,
        {
          id: uid('aud'),
          at: nowDateTimeStr(),
          by: activeUser.fullName,
          role: activeUser.role,
          action: `إصدار أمر تسليم رسمي ${doNum}`,
        },
      ],
    };
    await upsertDoc('orders', updated.id, updated as unknown as Record<string, unknown>);
    if (isAdmin) {
      await saveGlobalSettings({ ...globalSettings, nextDoSeq: state.nextDoSeq + 1 });
    }
    await recordActivity('إضافة', 'الحسابات وأمر التسليم', `إصدار أمر تسليم رسمي ${doNum} للطلب ${target.orderNumber}`, target.customerName);
    toast('تم إصدار أمر التسليم بنجاح');
  };

  const handleCloseAccount = async (orderId: string, addRemainingToTreasury: boolean) => {
    if (!canViewFinance) {
      toast('تقفيل الحسابات متاح للمدير العام والمحاسب فقط');
      return;
    }
    const target = state.orders.find((o) => o.id === orderId);
    if (!target || target.isAccountClosed) return;
    const fromStatus = target.status;
    const doNum = target.deliveryOrderNumber || `DO-${state.nextDoSeq}`;
    const bumpSeq = !target.deliveryOrderNumber;
    const rem = target.remaining;

    const updated: Order = {
      ...target,
      deliveryOrderNumber: doNum,
      deliveryOrderIssuedBy: target.deliveryOrderIssuedBy || activeUser.fullName,
      deliveryOrderIssuedAt: target.deliveryOrderIssuedAt || nowDateTimeStr(),
      deposit: target.total,
      remaining: 0,
      status: 'مقفول',
      isAccountClosed: true,
      closedBy: activeUser.fullName,
      closedAt: nowDateTimeStr(),
      auditLog: [
        ...target.auditLog,
        {
          id: uid('aud'),
          at: nowDateTimeStr(),
          by: activeUser.fullName,
          role: activeUser.role,
          action: `تقفيل الحساب بالكامل وإصدار ${doNum}`,
        },
      ],
    };
    await upsertDoc('orders', updated.id, updated as unknown as Record<string, unknown>);
    if (addRemainingToTreasury && rem > 0) {
      const tx: TreasuryTransaction = {
        id: uid('tr'),
        type: `تقفيل فاتورة ${target.orderNumber} (${target.customerName})`,
        direction: 'in',
        amount: rem,
        date: todayISO(),
        time: nowTimeHHMM(),
        by: activeUser.fullName,
        orderNumber: target.orderNumber,
      };
      await upsertDoc('treasuryTransactions', tx.id, tx as unknown as Record<string, unknown>);
    }
    if (bumpSeq && isAdmin) {
      await saveGlobalSettings({ ...globalSettings, nextDoSeq: state.nextDoSeq + 1 });
    }
    await fireStageAlerts(updated, fromStatus, 'مقفول');
    await recordActivity(
      'مالية',
      'الحسابات والفواتير',
      `تقفيل حساب الطلب ${target.orderNumber} (${doNum})`,
      target.customerName,
      true
    );
    toast('تم تقفيل الحساب وترحيل المبلغ للخزنة');
  };

  const handleMoveToCredit = async (orderId: string) => {
    if (!canViewFinance) {
      toast('الترحيل لدفتر الآجل متاح للمدير العام والمحاسب فقط');
      return;
    }
    const target = state.orders.find((o) => o.id === orderId);
    if (!target || target.remaining <= 0) return;
    const entry: CreditLedgerEntry = {
      id: uid('crd'),
      partyType: 'عميل',
      partyName: target.customerName,
      phone: target.customerPhone,
      category: 'طلبات',
      description: `رصيد متبقي من الطلب ${target.orderNumber} (${target.itemTitle})`,
      amount: target.remaining,
      paidAmount: 0,
      remaining: target.remaining,
      status: 'غير مسدد',
      date: todayISO(),
      orderId: target.id,
      orderNumber: target.orderNumber,
      createdBy: activeUser.fullName,
      payments: [],
    };
    await upsertDoc('creditLedger', entry.id, entry as unknown as Record<string, unknown>);
    await recordActivity('مالية', 'دفتر الآجل', `ترحيل متبقي الطلب ${target.orderNumber} لدفتر الآجل`, `${target.customerName} — ${target.remaining.toLocaleString('en-US')} ج.م`, true);
    toast('تم ترحيل المتبقي إلى دفتر الآجل');
  };

  const moveToTrash = async (kind: TrashItem['kind'], label: string, payload: unknown) => {
    const item: TrashItem = {
      id: uid('trash'),
      kind,
      label,
      deletedAt: nowDateTimeStr(),
      deletedBy: activeUser.fullName,
      payload,
    };
    await upsertDoc('trash', item.id, item as unknown as Record<string, unknown>);
    const targetId = (payload as { id: string }).id;
    const map: Record<TrashItem['kind'], string> = {
      order: 'orders',
      customer: 'customers',
      expense: 'expenses',
      inventory: 'inventory',
      credit: 'creditLedger',
      product: 'products',
    };
    if (isAdmin) {
      await removeDoc(map[kind], targetId);
    }
    await recordActivity('حذف', 'سلة المحذوفات', `نقل إلى سلة المحذوفات: ${label}`, undefined, kind === 'expense' || kind === 'credit');
    toast('تم النقل إلى سلة المحذوفات', 'info');
  };

  const handleRestoreTrash = async (item: TrashItem) => {
    const map: Record<TrashItem['kind'], string> = {
      order: 'orders',
      customer: 'customers',
      expense: 'expenses',
      inventory: 'inventory',
      credit: 'creditLedger',
      product: 'products',
    };
    const payload = item.payload as { id: string };
    await upsertDoc(map[item.kind], payload.id, payload as unknown as Record<string, unknown>);
    if (isAdmin) {
      await removeDoc('trash', item.id);
    }
    await recordActivity('تعديل', 'سلة المحذوفات', `استعادة عنصر: ${item.label}`);
    toast('تم استعادة العنصر بنجاح');
  };

  // --- Gate: Show Custom Login Screen until verified & approved ---
  if (!authReady || !cloudProfile || !cloudProfile.approved || !cloudProfile.active) {
    return (
      <LoginScreen
        config={publicConfig}
        authLoading={!authReady}
        signedInEmail={firebaseEmail}
        signedInUid={firebaseUid}
        existingRequest={pendingRegReq}
        errorText={authError}
        onGoogleSignIn={handleGoogleSignIn}
        onPasswordSignIn={handlePasswordSignIn}
        onSignOut={handleSignOut}
        onSubmitRequest={async (req) => {
          await submitRegistrationRequest(req);
          await emitRegistrationAlert(req);
          setPendingRegReq(req);
        }}
      />
    );
  }

  const currentPageMeta = PAGE_META[activePage];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b0f17] text-slate-900 dark:text-[#f1f5f9] flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — Variation 4 Obsidian & Amber */}
      <aside
        className={`fixed lg:sticky top-0 right-0 z-40 h-screen w-[280px] shrink-0 bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-[#1e293b] flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-[76px] px-5 flex items-center justify-between border-b border-slate-200 dark:border-[#1e293b] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/app-logo.jpg"
              alt={publicConfig.companyName}
              className="w-[40px] h-[40px] rounded-[9px] object-cover border border-[#f59e0b]/45 shadow-[0_4px_14px_rgba(245,158,11,0.22)] shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[14px] font-bold text-slate-900 dark:text-[#f1f5f9] truncate leading-tight">
                {publicConfig.companyName}
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-[#10b981] mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-[#10b981] shadow-[0_0_8px_#10b981]" />
                <span>متزامن سحابياً</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 dark:text-[#94a3b8] hover:bg-slate-100 dark:hover:bg-[#162032]"
            aria-label="إغلاق القائمة"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {/* Role-dedicated quick workspace menu */}
          {ROLE_WORKSPACE_META[activeUser.role] && (
            <div className="rounded-[10px] bg-amber-50/70 dark:bg-[#f59e0b]/[0.05] border border-amber-200/80 dark:border-[#f59e0b]/25 p-3 space-y-2">
              <div>
                <div className="text-[11px] font-bold text-amber-800 dark:text-[#f59e0b]">
                  {ROLE_WORKSPACE_META[activeUser.role].menuTitle}
                </div>
                <div className="text-[10px] text-amber-700/80 dark:text-[#94a3b8]">
                  {ROLE_WORKSPACE_META[activeUser.role].subtitle}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ROLE_WORKSPACE_META[activeUser.role].primaryIds
                  .filter((id) => allowedPages.includes(id))
                  .map((id) => (
                    <button
                      key={`role-quick-${id}`}
                      type="button"
                      onClick={() => navigate(id)}
                      className={`px-2.5 py-1 rounded-[6px] text-[11px] font-semibold border cursor-pointer transition-colors ${
                        activePage === id
                          ? 'bg-[#f59e0b] text-slate-950 border-[#f59e0b] font-bold'
                          : 'bg-white dark:bg-[#162032] text-slate-700 dark:text-[#94a3b8] border-slate-200 dark:border-[#1e293b] hover:border-[#f59e0b]/60 hover:text-amber-700 dark:hover:text-[#f59e0b] dark:hover:bg-[#f59e0b]/10'
                      }`}
                    >
                      {PAGE_META[id].short}
                    </button>
                  ))}
              </div>
            </div>
          )}

          {NAV_GROUPS.map((group) => {
            const visibleIds = group.ids.filter((id) => allowedPages.includes(id));
            if (!visibleIds.length) return null;
            return (
              <div key={group.title} className="space-y-0.5">
                <div className="px-2.5 text-[10px] font-mono uppercase tracking-[0.08em] text-slate-400 dark:text-[#64748b] mb-2">
                  {group.title}
                </div>
                {visibleIds.map((id) => {
                  const Icon = NAV_ICONS[id];
                  const active = activePage === id;
                  const badgeCount =
                    id === 'orders'
                      ? counts.openOrders
                      : id === 'accounts'
                      ? counts.pendingAccounts
                      : id === 'alerts'
                      ? counts.unreadAlerts
                      : id === 'control_panel'
                      ? counts.pendingReqs
                      : id === 'credit_ledger'
                      ? counts.openCredit
                      : id === 'trash'
                      ? counts.trash
                      : 0;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => navigate(id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[7px] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-gradient-to-l from-amber-500/15 to-transparent text-amber-800 dark:text-[#f59e0b] border-r-[3px] border-[#f59e0b]'
                          : 'text-slate-700 dark:text-[#94a3b8] border-r-[3px] border-transparent hover:bg-slate-100 dark:hover:bg-[#162032] hover:text-slate-900 dark:hover:text-[#f1f5f9]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{PAGE_META[id].short}</span>
                      </span>
                      {badgeCount > 0 && (
                        <span
                          className={`text-[11px] font-mono font-bold tabular-nums px-1.5 py-0.5 rounded-[4px] ${
                            id === 'alerts' || id === 'control_panel'
                              ? 'bg-amber-100 dark:bg-[#f59e0b]/15 text-amber-800 dark:text-[#f59e0b]'
                              : active
                              ? 'bg-amber-500/20 text-amber-800 dark:text-[#f59e0b]'
                              : 'bg-slate-100 dark:bg-[#162032] text-slate-500 dark:text-[#94a3b8]'
                          }`}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-[#1e293b] shrink-0 space-y-2">
          <div className="px-3 py-2.5 rounded-[8px] bg-slate-50 dark:bg-[#162032] border border-slate-200 dark:border-[#1e293b]">
            <div className="text-xs font-bold text-slate-900 dark:text-[#f1f5f9] truncate">
              {cloudProfile.fullName}
            </div>
            <div className="text-[11px] font-semibold text-amber-700 dark:text-[#f59e0b] truncate">
              {cloudProfile.role}
            </div>
            <div className="text-[10px] font-mono text-slate-500 dark:text-[#94a3b8] truncate mt-0.5" dir="ltr">
              @{cloudProfile.username}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-slate-200 dark:border-[#1e293b] bg-white dark:bg-[#0b0f17] text-xs font-semibold text-slate-600 dark:text-[#94a3b8] hover:border-rose-300 dark:hover:border-[#f43f5e]/50 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-[#f43f5e]/10 dark:hover:text-[#f43f5e] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col v4-canvas no-print">
        <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#111827]/80 backdrop-blur-md border-b border-slate-200 dark:border-[#1e293b] px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-[7px] text-slate-600 dark:text-[#94a3b8] hover:bg-slate-100 dark:hover:bg-[#162032] shrink-0"
              aria-label="فتح القائمة"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-[#f1f5f9] truncate">
              {currentPageMeta.title}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Live Date & Time Indicator */}
            <div
              className="hidden xl:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[7px] border border-slate-200 dark:border-[#1e293b] bg-slate-50 dark:bg-[#0b0f17] font-mono text-[11px] text-slate-600 dark:text-[#94a3b8] tabular-nums whitespace-nowrap"
              dir="ltr"
              title="التاريخ والوقت المباشر"
            >
              <Clock className="w-3.5 h-3.5 text-[#f59e0b]" />
              <span>{liveClock.date}</span>
              <span className="text-slate-400 dark:text-[#64748b]">•</span>
              <span className="font-bold text-slate-900 dark:text-[#f1f5f9]">{liveClock.time}</span>
            </div>

            {/* Live Online Users Indicator + Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOnlinePopoverOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-[7px] border border-slate-200 dark:border-[#1e293b] bg-white dark:bg-[#162032] text-xs font-bold text-slate-700 dark:text-[#f1f5f9] hover:border-[#f59e0b]/50 cursor-pointer whitespace-nowrap"
                title="المتواجدون الآن أونلاين"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-[#10b981] shadow-[0_0_8px_#10b981] animate-pulse" />
                <Users className="w-3.5 h-3.5" />
                <span className="font-mono tabular-nums">{onlineUsers.length}</span>
                <span className="hidden md:inline">أونلاين</span>
              </button>
              {onlinePopoverOpen && (
                <div
                  className="absolute left-0 top-12 w-72 rounded-[10px] bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] shadow-2xl p-3 z-50 space-y-2"
                  dir="rtl"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-2">
                    <span className="text-xs font-extrabold">
                      المتواجدون أونلاين ({onlineUsers.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setOnlinePopoverOpen(false)}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-[#f1f5f9] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1e293b]">
                    {onlineUsers.length === 0 ? (
                      <div className="py-4 text-center text-xs text-slate-400">
                        أنت فقط متصل حالياً
                      </div>
                    ) : (
                      onlineUsers.map((u) => (
                        <div key={u.uid} className="py-2 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="font-bold flex items-center gap-1.5 truncate">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-[#10b981] shrink-0" />
                              <span className="truncate">{u.fullName}</span>
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-[#94a3b8] truncate">
                              {u.role} · في: {PAGE_META[u.currentPage]?.short || u.currentPage}
                            </div>
                          </div>
                          {u.uid !== cloudProfile.uid && (
                            <button
                              type="button"
                              onClick={() => {
                                setOnlinePopoverOpen(false);
                                navigate('alerts');
                              }}
                              className="px-2 py-1 rounded-[5px] bg-amber-50 dark:bg-[#f59e0b]/15 text-amber-700 dark:text-[#f59e0b] text-[10px] font-bold cursor-pointer shrink-0"
                            >
                              مراسلة
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Real-Time Activity Log Feed Button */}
            <button
              type="button"
              onClick={() => {
                setActivityModalOpen(true);
                setUnreadActivityCount(0);
              }}
              aria-label="سجل التغييرات المباشر"
              title="سجل التغييرات والنشاط المباشر"
              className="relative p-2 rounded-[7px] border border-slate-200 dark:border-[#1e293b] bg-white dark:bg-[#162032] text-slate-600 dark:text-[#94a3b8] hover:text-amber-600 dark:hover:text-[#f59e0b] hover:border-[#f59e0b]/50 transition-colors cursor-pointer"
            >
              <History className="w-4 h-4" />
              {unreadActivityCount > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#f59e0b] text-slate-950 text-[10px] font-mono font-black flex items-center justify-center">
                  {unreadActivityCount > 99 ? '99+' : unreadActivityCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate('alerts')}
              aria-label="التنبيهات"
              className="relative p-2 rounded-[7px] border border-slate-200 dark:border-[#1e293b] bg-white dark:bg-[#162032] text-slate-600 dark:text-[#94a3b8] hover:text-amber-600 dark:hover:text-[#f59e0b] hover:border-[#f59e0b]/50 transition-colors cursor-pointer"
            >
              <BellRing className="w-4 h-4" />
              {counts.unreadAlerts > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#f43f5e] text-white text-[10px] font-mono font-bold flex items-center justify-center">
                  {counts.unreadAlerts}
                </span>
              )}
            </button>
            <PWAInstallButton />
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
              }
              aria-label="تبديل المظهر"
              className="p-2 rounded-[7px] border border-slate-200 dark:border-[#1e293b] bg-white dark:bg-[#162032] text-slate-600 dark:text-[#94a3b8] hover:text-amber-600 dark:hover:text-[#f59e0b] hover:border-[#f59e0b]/50 transition-colors cursor-pointer"
            >
              {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {canCreateOrder && (
              <button
                type="button"
                onClick={() => {
                  setEditingOrder(null);
                  setOrderPrefill(null);
                  setOrderFormOpen(true);
                }}
                className={btnPrimary}
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">طلب جديد</span>
              </button>
            )}
          </div>
        </header>

        {publicConfig.adminNoticeEnabled &&
          publicConfig.adminNoticeMessage?.trim() &&
          noticeDismissedText !== publicConfig.adminNoticeMessage.trim() && (
            <div className="mx-4 sm:mx-6 mt-4 rounded-xl border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200 no-print">
              <div className="flex items-center gap-2 min-w-0">
                <Megaphone className="w-4 h-4 text-[#f59e0b] shrink-0" />
                <span className="font-bold leading-relaxed">{publicConfig.adminNoticeMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setNoticeDismissedText((publicConfig.adminNoticeMessage || '').trim())}
                className="p-1 rounded-md hover:bg-[#f59e0b]/20 text-amber-700 dark:text-amber-300 shrink-0 cursor-pointer"
                aria-label="إخفاء الرسالة"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              state={state}
              canViewFinance={canViewFinance}
              canCreateOrder={canCreateOrder}
              onNavigate={navigate}
              onNewOrder={() => {
                setEditingOrder(null);
                setOrderPrefill(null);
                setOrderFormOpen(true);
              }}
              onOpenOrder={(o) => setSelectedOrderId(o.id)}
              onOpenWhatsApp={(o) => setWhatsAppOrder(o)}
              onPrint={(type, order) => triggerPrint({ type, order })}
            />
          )}

          {activePage === 'orders' && (
            <OrdersPage
              orders={state.orders}
              canViewFinance={canViewFinance}
              canCreateOrder={canCreateOrder}
              onNewOrder={() => {
                setEditingOrder(null);
                setOrderPrefill(null);
                setOrderFormOpen(true);
              }}
              onOpenOrder={(o) => setSelectedOrderId(o.id)}
              onChangeStatus={handleChangeOrderStatus}
              onWhatsApp={(o) => setWhatsAppOrder(o)}
              onPrint={(type, order) => triggerPrint({ type, order })}
              onPrintTable={(doc) => triggerPrint(doc)}
            />
          )}

          {activePage === 'whatsapp_hub' && (
            <WhatsAppHubPage
              orders={state.orders}
              canViewFinance={canViewFinance}
              canCreateOrder={canCreateOrder}
              onCreateFromParsed={(prefill) => {
                setEditingOrder(null);
                setOrderPrefill(prefill);
                setOrderFormOpen(true);
              }}
              onOpenWhatsApp={(o) => setWhatsAppOrder(o)}
            />
          )}

          {activePage === 'schedule' && (
            <SchedulePage
              orders={state.orders}
              couriers={state.couriers}
              expenses={canViewFinance ? state.expenses : []}
              treasuryTransactions={canViewFinance ? state.treasury.transactions : []}
              creditLedger={canViewFinance ? state.creditLedger : []}
              attendance={state.attendance}
              canViewFinance={canViewFinance}
              onOpenOrder={(o) => setSelectedOrderId(o.id)}
              onOpenWhatsApp={(o) => setWhatsAppOrder(o)}
            />
          )}

          {activePage === 'accounts' && (
            <AccountsPage
              orders={state.orders}
              activeUser={activeUser}
              onOpenOrder={(o) => setSelectedOrderId(o.id)}
              onIssueDeliveryOrder={handleIssueDeliveryOrder}
              onCloseAccount={handleCloseAccount}
              onMoveToCredit={handleMoveToCredit}
              onPrint={(type, order) => triggerPrint({ type, order })}
            />
          )}

          {activePage === 'alerts' && (
            <AlertsPage
              alerts={alerts}
              staffDirectory={staffDirectory}
              currentUid={cloudProfile.uid}
              currentRole={cloudProfile.role}
              isAdmin={isAdmin}
              onMarkRead={(a) => markAlertRead(a, cloudProfile.uid)}
              onDeleteAlert={async (id) => {
                await removeDoc('alerts', id);
                toast('تم حذف التنبيه', 'info');
              }}
              onSendDirectAlert={async (payload) => {
                await emitDirectAlert({
                  senderUid: cloudProfile.uid,
                  senderName: cloudProfile.fullName,
                  senderRole: cloudProfile.role,
                  ...payload,
                });
              }}
              onOpenOrder={(orderId) => setSelectedOrderId(orderId)}
              onOpenControlPanel={() => navigate('control_panel')}
              onToast={toast}
            />
          )}

          {activePage === 'credit_ledger' && (
            <CreditLedgerPage
              entries={state.creditLedger}
              onAddEntry={async (data) => {
                const entry: CreditLedgerEntry = {
                  id: uid('crd'),
                  ...data,
                  paidAmount: 0,
                  remaining: data.amount,
                  status: 'غير مسدد',
                  createdBy: activeUser.fullName,
                  payments: [],
                };
                await upsertDoc('creditLedger', entry.id, entry as unknown as Record<string, unknown>);
                await recordActivity('مالية', 'دفتر الآجل', `إضافة قيد آجل: ${entry.partyName}`, `${entry.amount.toLocaleString('en-US')} ج.م`, true);
                toast('تم إضافة قيد الآجل سحابياً');
              }}
              onAddPayment={async (entryId, amount, note, addToTreasury, meta) => {
                const target = state.creditLedger.find((e) => e.id === entryId);
                if (!target) return;
                const applied = Math.min(amount, target.remaining);
                if (applied <= 0) return;
                const paid = target.paidAmount + applied;
                const rem = Math.max(0, target.amount - paid);
                const updated: CreditLedgerEntry = {
                  ...target,
                  paidAmount: paid,
                  remaining: rem,
                  status: rem === 0 ? 'مسدد بالكامل' : 'مسدد جزئي',
                  payments: [
                    ...target.payments,
                    {
                      id: uid('pay'),
                      amount: applied,
                      date: todayISO(),
                      by: activeUser.fullName,
                      paymentMethod: meta?.paymentMethod,
                      paymentReference: meta?.paymentReference,
                      paymentProofUrl: meta?.paymentProofUrl,
                      note,
                    },
                  ],
                };
                await upsertDoc('creditLedger', updated.id, updated as unknown as Record<string, unknown>);
                if (addToTreasury) {
                  const tx: TreasuryTransaction = {
                    id: uid('tr'),
                    type: `سداد آجل: ${target.partyName}`,
                    direction: 'in',
                    amount: applied,
                    date: todayISO(),
                    time: nowTimeHHMM(),
                    by: activeUser.fullName,
                    paymentMethod: meta?.paymentMethod,
                    paymentReference: meta?.paymentReference,
                    paymentProofUrl: meta?.paymentProofUrl,
                    notes: note || undefined,
                  };
                  await upsertDoc('treasuryTransactions', tx.id, tx as unknown as Record<string, unknown>);
                }
                await recordActivity('مالية', 'دفتر الآجل', `سداد ${applied.toLocaleString('en-US')} ج.م من ${target.partyName}`, note || undefined, true);
                toast('تم تسجيل دفعة السداد');
              }}
              onDeleteEntry={(entry) => moveToTrash('credit', `${entry.partyName} — ${entry.description}`, entry)}
              onPrintTable={(doc) => triggerPrint(doc)}
            />
          )}

          {activePage === 'shipping' && (
            <ShippingPage
              couriers={state.couriers}
              orders={state.orders}
              canViewFinance={canViewFinance}
              onSaveCourier={async (data, editingId) => {
                const existing = editingId ? state.couriers.find((c) => c.id === editingId) : null;
                const courier = existing
                  ? { ...existing, ...data }
                  : { id: uid('cr'), ...data, settledCod: 0, createdAt: todayISO() };
                await upsertDoc('couriers', courier.id, courier as unknown as Record<string, unknown>);
                toast(editingId ? 'تم تحديث بيانات المندوب' : 'تم إضافة المندوب بنجاح');
              }}
              onToggleCourier={async (courierId) => {
                const c = state.couriers.find((x) => x.id === courierId);
                if (!c) return;
                await upsertDoc('couriers', c.id, { ...c, active: !c.active } as unknown as Record<string, unknown>);
              }}
              onSettleCourierCod={async (courierId, amount) => {
                if (!canViewFinance) {
                  toast('توريد النقدية متاح للمحاسب والمدير فقط', 'error');
                  return;
                }
                const c = state.couriers.find((x) => x.id === courierId);
                if (!c) return;
                await upsertDoc('couriers', c.id, { ...c, settledCod: c.settledCod + amount } as unknown as Record<string, unknown>);
                const tx: TreasuryTransaction = {
                  id: uid('tr'),
                  type: `توريد تحصيل من المندوب ${c.name}`,
                  direction: 'in',
                  amount,
                  date: todayISO(),
                  time: nowTimeHHMM(),
                  by: activeUser.fullName,
                };
                await upsertDoc('treasuryTransactions', tx.id, tx as unknown as Record<string, unknown>);
                toast('تم توريد المبلغ من المندوب إلى الخزنة');
              }}
              onAssignCourier={handleAssignCourier}
              onOpenOrder={(o) => setSelectedOrderId(o.id)}
            />
          )}

          {activePage === 'customers' && (
            <CustomersPage
              customers={state.customers}
              orders={state.orders}
              canViewFinance={canViewFinance}
              onSaveCustomer={async (data, editingId) => {
                const existing = editingId ? state.customers.find((c) => c.id === editingId) : null;
                const c = existing
                  ? { ...existing, ...data }
                  : { id: uid('c'), ...data, createdAt: todayISO() };
                await upsertDoc('customers', c.id, c as unknown as Record<string, unknown>);
                await recordActivity(editingId ? 'تعديل' : 'إضافة', 'العملاء', `${editingId ? 'تعديل' : 'إضافة'} عميل: ${c.name}`);
                toast(editingId ? 'تم تحديث بيانات العميل' : 'تم إضافة العميل بنجاح');
              }}
              onDeleteCustomer={(c) => moveToTrash('customer', c.name, c)}
              onPrintTable={(doc) => triggerPrint(doc)}
            />
          )}

          {activePage === 'inventory' && (
            <InventoryPage
              inventory={state.inventory}
              products={state.products}
              onSaveInventoryItem={async (data) => {
                const item: InventoryItem = {
                  id: uid('inv'),
                  name: data.name,
                  type: data.type,
                  unit: data.unit,
                  initialQty: data.initialQty,
                  usedQty: 0,
                  remaining: data.initialQty,
                  min: data.min,
                  details: data.details,
                  imageUrl: data.imageUrl,
                  updatedAt: todayISO(),
                };
                await upsertDoc('inventory', item.id, item as unknown as Record<string, unknown>);
                await recordActivity('إضافة', 'المخزن', `إضافة خامة للمخزون: ${item.name}`);
                toast('تم إضافة الخامة إلى المخزون');
              }}
              onAdjustStock={async (id, delta) => {
                const item = state.inventory.find((x) => x.id === id);
                if (!item) return;
                const remaining = Math.max(0, item.remaining + delta);
                const usedQty = delta < 0 ? item.usedQty + Math.abs(delta) : item.usedQty;
                await upsertDoc('inventory', item.id, {
                  ...item,
                  remaining,
                  usedQty,
                  updatedAt: todayISO(),
                } as unknown as Record<string, unknown>);
                await recordActivity('تعديل', 'المخزن', `تعديل رصيد الخامة ${item.name} (${delta > 0 ? `+${delta}` : delta})`);
              }}
              onDeleteInventoryItem={(item) => moveToTrash('inventory', item.name, item)}
              onSaveProduct={async (data) => {
                const p: ProductItem = {
                  id: uid('prd'),
                  ...data,
                  createdAt: todayISO(),
                  updatedAt: todayISO(),
                };
                await upsertDoc('products', p.id, p as unknown as Record<string, unknown>);
                await recordActivity('إضافة', 'كتالوج المنتجات', `إضافة منتج جديد: ${p.name}`);
                toast('تم إضافة المنتج إلى الكتالوج');
              }}
              onDeleteProduct={(p) => moveToTrash('product', p.name, p)}
              onPrintTable={(doc) => triggerPrint(doc)}
            />
          )}

          {activePage === 'expenses' && (
            <ExpensesPage
              expenses={state.expenses}
              onAddExpense={async (data) => {
                const exp: Expense = {
                  id: uid('exp'),
                  type: data.type,
                  category: data.category,
                  amount: data.amount,
                  date: data.date,
                  time: nowTimeHHMM(),
                  paymentMethod: data.paymentMethod,
                  notes: data.notes,
                  createdBy: activeUser.fullName,
                  deductedFromTreasury: data.deductFromTreasury,
                };
                await upsertDoc('expenses', exp.id, exp as unknown as Record<string, unknown>);
                if (data.deductFromTreasury) {
                  const tx: TreasuryTransaction = {
                    id: uid('tr'),
                    type: `مصروف: ${data.type}`,
                    direction: 'out',
                    amount: -data.amount,
                    date: data.date,
                    time: nowTimeHHMM(),
                    by: activeUser.fullName,
                  };
                  await upsertDoc('treasuryTransactions', tx.id, tx as unknown as Record<string, unknown>);
                }
                await recordActivity('مالية', 'المصروفات', `تسجيل مصروف: ${data.type}`, `${data.amount.toLocaleString('en-US')} ج.م`, true);
                toast('تم تسجيل المصروف بنجاح');
              }}
              onDeleteExpense={(exp) => moveToTrash('expense', exp.type, exp)}
              onPrintTable={(doc) => triggerPrint(doc)}
            />
          )}

          {activePage === 'treasury' && (
            <TreasuryPage
              treasury={state.treasury}
              onAddTransaction={async (direction, type, amount, notes, meta) => {
                const tx: TreasuryTransaction = {
                  id: uid('tr'),
                  type,
                  direction,
                  amount: direction === 'in' ? amount : -amount,
                  date: todayISO(),
                  time: nowTimeHHMM(),
                  by: activeUser.fullName,
                  paymentMethod: meta?.paymentMethod,
                  paymentReference: meta?.paymentReference,
                  paymentProofUrl: meta?.paymentProofUrl,
                  notes: notes || undefined,
                };
                await upsertDoc('treasuryTransactions', tx.id, tx as unknown as Record<string, unknown>);
                await recordActivity('مالية', 'الخزنة', `${direction === 'in' ? 'إيداع' : 'سحب'}: ${type}`, `${amount.toLocaleString('en-US')} ج.م`, true);
                toast('تم تسجيل الحركة النقدية في الخزنة');
              }}
              onPrintTable={(doc) => triggerPrint(doc)}
            />
          )}

          {activePage === 'reports' && (
            <ReportsPage
              state={state}
              onPrintReport={(periodLabel) => triggerPrint({ type: 'report', periodLabel })}
            />
          )}

          {activePage === 'attendance' && (
            <AttendancePage
              attendance={state.attendance}
              activeUser={activeUser}
              onCheckIn={async () => {
                const nowMs = Date.now();
                const rec = {
                  id: uid('att'),
                  userId: activeUser.id,
                  username: activeUser.username,
                  fullName: activeUser.fullName,
                  role: activeUser.role,
                  date: todayISO(),
                  checkInTime: nowTimeHHMM(),
                  checkInAtMs: nowMs,
                  status: 'حاضر' as const,
                  locationLabel: state.company.address,
                };
                await upsertDoc('attendance', rec.id, rec as unknown as Record<string, unknown>);
                await recordActivity('حضور', 'الحضور والانصراف', `تسجيل حضور: ${activeUser.fullName}`);
                toast('تم تسجيل الحضور بنجاح');
              }}
              onCheckOut={async (recordId) => {
                const rec = state.attendance.find((r) => r.id === recordId);
                if (!rec) return;
                const nowMs = Date.now();
                const workedMinutes = Math.max(1, Math.round((nowMs - rec.checkInAtMs) / 60000));
                await upsertDoc('attendance', rec.id, {
                  ...rec,
                  checkOutTime: nowTimeHHMM(),
                  checkOutAtMs: nowMs,
                  workedMinutes,
                  status: 'انصرف',
                } as unknown as Record<string, unknown>);
                await recordActivity('حضور', 'الحضور والانصراف', `تسجيل انصراف: ${rec.fullName}`, `${Math.floor(workedMinutes / 60)}س ${workedMinutes % 60}د`);
                toast('تم تسجيل الانصراف وحساب ساعات العمل');
              }}
              onPrintTable={(doc) => triggerPrint(doc)}
            />
          )}

          {activePage === 'users' && (
            <UsersPage
              cloudUsers={cloudUsers}
              staffUsers={staffDirectory.map((s) => ({
                id: s.uid,
                username: s.username,
                fullName: s.fullName,
                role: s.role,
                active: s.active,
              }))}
              activeUserId={activeUser.id}
              isAdmin={isAdmin}
              rolePermissions={state.rolePermissions}
              onCreatePasswordUser={handleCreatePasswordUser}
              onUpdateUserRole={async (profile, role, active) => {
                await updateCloudUserRole(profile, role, active);
                await recordActivity(
                  'دور',
                  'المستخدمون',
                  `تعديل دور ${profile.fullName} إلى «${role}» (${active ? 'مفعّل' : 'موقوف'})`
                );
                toast(`تم تحديث دور ${profile.fullName} إلى «${role}»`);
              }}
              onSaveRolePermissions={handleSaveRolePermissions}
            />
          )}

          {activePage === 'control_panel' && isAdmin && (
            <ControlPanelPage
              publicConfig={publicConfig}
              globalSettings={globalSettings}
              cloudUsers={cloudUsers}
              staffDirectory={staffDirectory}
              requests={regRequests}
              invites={userInvites}
              onSavePublicConfig={async (next) => {
                await savePublicLoginConfig(next);
                setPublicConfig(next);
              }}
              onSaveGlobalSettings={async (next) => {
                await saveGlobalSettings(next);
                setGlobalSettings(next);
              }}
              onCreateInvite={async (inv) => {
                await createUserInvite({
                  ...inv,
                  createdBy: cloudProfile.fullName,
                  createdByUid: cloudProfile.uid,
                });
                await recordActivity('إضافة', 'لوحة التحكم', `إضافة دعوة بريد مباشر: ${inv.fullName} (${inv.role})`);
                toast(`تمت إضافة العضو ${inv.fullName} — سيتفعّل تلقائياً عند دخوله بحساب Google`);
              }}
              onRevokeInvite={async (inviteId) => {
                await revokeUserInvite(inviteId);
                await recordActivity('تعديل', 'لوحة التحكم', `إلغاء دعوة: ${inviteId}`);
                toast('تم إلغاء الدعوة', 'info');
              }}
              onDeleteInvite={async (inviteId) => {
                await deleteUserInvite(inviteId);
                await recordActivity('حذف', 'لوحة التحكم', `حذف دعوة: ${inviteId}`);
                toast('تم حذف الدعوة', 'info');
              }}
              onApproveRequest={async (req, role: UserRole, username: string) => {
                await approveRegistrationRequest(req, role, username, cloudProfile.fullName);
                await recordActivity('دور', 'لوحة التحكم', `اعتماد اشتراك ${req.fullName} بدور «${role}»`);
                toast(`تم اعتماد ${req.fullName} بدور «${role}»`);
              }}
              onRejectRequest={async (uidToReject) => {
                await rejectRegistrationRequest(uidToReject, cloudProfile.fullName);
                await recordActivity('دور', 'لوحة التحكم', `رفض طلب اشتراك`);
                toast('تم رفض طلب الاشتراك', 'info');
              }}
              onUpdateUserRole={async (profile, role, active) => {
                await updateCloudUserRole(profile, role, active);
                await recordActivity('دور', 'لوحة التحكم', `تحديث دور ${profile.fullName} إلى «${role}» (${active ? 'مفعّل' : 'موقوف'})`);
                toast('تم تحديث صلاحيات المستخدم');
              }}
              onMigrateLocalData={async () => {
                await migrateLocalStateToCloud(loadLocalState());
                toast('تم رفع البيانات المحلية إلى السحابة بنجاح');
              }}
              onToast={toast}
            />
          )}

          {activePage === 'diagnostics' && (
            <DiagnosticsPage
              state={state}
              logs={diagLogs}
              featureRequests={featureRequests}
              isAdmin={isAdmin}
              activeUserName={cloudProfile.fullName}
              activeUserUid={cloudProfile.uid}
              onApplyRepair={async (nextState, fixedCount, summary, touchedOrderIds) => {
                for (const id of touchedOrderIds) {
                  const ord = nextState.orders.find((o) => o.id === id);
                  if (ord) await upsertDoc('orders', ord.id, ord as unknown as Record<string, unknown>);
                }
                for (const cr of nextState.creditLedger) {
                  await upsertDoc('creditLedger', cr.id, cr as unknown as Record<string, unknown>);
                }
                for (const inv of nextState.inventory) {
                  await upsertDoc('inventory', inv.id, inv as unknown as Record<string, unknown>);
                }
                await saveDiagnosticLog({
                  id: uid('diag'),
                  kind: 'repair',
                  issuesFound: fixedCount,
                  issuesFixed: fixedCount,
                  summary,
                  runBy: cloudProfile.fullName,
                  runByUid: cloudProfile.uid,
                  createdAt: nowDateTimeStr(),
                });
                toast(summary);
              }}
              onAddLog={async (log) => {
                await saveDiagnosticLog(log);
              }}
              onSaveFeatureRequest={async (req) => {
                await saveFeatureRequest(req);
                toast('تم حفظ طلب التطوير');
              }}
              onDeleteFeatureRequest={async (id) => {
                await removeDoc('featureRequests', id);
                toast('تم حذف الطلب', 'info');
              }}
            />
          )}

          {activePage === 'backup' && (
            <SettingsBackupPage
              state={state}
              printerSettings={printerSettings}
              onSaveCompany={async (company) => {
                if (isAdmin) {
                  await saveGlobalSettings({ ...globalSettings, company });
                }
                setState((prev) => ({ ...prev, company }));
                toast('تم حفظ بيانات الشركة');
              }}
              onSaveBudget={async (annualBudget) => {
                if (isAdmin) {
                  await saveGlobalSettings({ ...globalSettings, annualBudget });
                }
                setState((prev) => ({ ...prev, annualBudget }));
                toast('تم حفظ أهداف الميزانية السنوية');
              }}
              onSavePrinterSettings={(next) => {
                const saved = savePrinterSettings(next);
                setPrinterSettings(saved);
                toast('تم حفظ إعدادات الطابعة ومقاس الورق');
              }}
              onImportState={async (next) => {
                setState(next);
                if (isAdmin) {
                  await migrateLocalStateToCloud(next);
                }
              }}
              onResetSampleData={async () => {
                const seed = createSeedState();
                setState(seed);
                if (isAdmin) {
                  await migrateLocalStateToCloud(seed);
                }
                toast('تمت إعادة تحميل البيانات التجريبية ومزامنتها');
              }}
              onClearAllData={() => {
                toast('لحماية البيانات السحابية، يتم الحذف الجماعي من لوحة التحكم أو عبر سلة المحذوفات فقط.', 'info');
              }}
              onToast={toast}
            />
          )}

          {activePage === 'trash' && (
            <TrashPage
              trash={state.trash}
              onRestore={handleRestoreTrash}
              onPermanentDelete={async (id) => {
                if (isAdmin) await removeDoc('trash', id);
                toast('تم الحذف النهائي', 'info');
              }}
              onEmptyTrash={async () => {
                if (isAdmin) {
                  for (const t of state.trash) {
                    await removeDoc('trash', t.id);
                  }
                }
                toast('تم تفريغ سلة المحذوفات', 'info');
              }}
            />
          )}
        </main>
      </div>

      {/* Floating Invoice Alert Popup */}
      <AlertPopupBanner
        alert={popupAlert}
        onOpenOrder={(orderId) => {
          setSelectedOrderId(orderId);
          if (popupAlert) markAlertRead(popupAlert, cloudProfile.uid);
        }}
        onDismiss={() => {
          if (popupAlert) markAlertRead(popupAlert, cloudProfile.uid);
          setPopupAlert(null);
        }}
      />

      {/* Global Modals */}
      <OrderFormModal
        open={orderFormOpen}
        editingOrder={editingOrder}
        prefill={orderPrefill}
        nextOrderSeq={state.nextOrderSeq}
        customers={state.customers}
        couriers={state.couriers}
        products={state.products}
        customOrderFields={globalSettings.customOrderFields || []}
        canViewFinance={canViewFinance}
        onSave={handleSaveOrder}
        onClose={() => setOrderFormOpen(false)}
      />

      <OrderDetailsModal
        order={selectedOrder}
        couriers={state.couriers}
        activeUser={activeUser}
        isAdmin={isAdmin}
        canViewFinance={canViewFinance}
        staffDirectory={staffDirectory}
        onSaveAlertConfig={handleSaveAlertConfig}
        onUpdateOrderImages={handleUpdateOrderImages}
        onIssueSecondHalf={handleIssueSecondHalf}
        onClose={() => setSelectedOrderId(null)}
        onEdit={(order) => {
          setSelectedOrderId(null);
          setEditingOrder(order);
          setOrderPrefill(null);
          setOrderFormOpen(true);
        }}
        onChangeStatus={handleChangeOrderStatus}
        onAssignCourier={handleAssignCourier}
        onAddPayment={handleAddOrderPayment}
        onIssueDeliveryOrder={handleIssueDeliveryOrder}
        onCloseAccount={handleCloseAccount}
        onMoveToCredit={handleMoveToCredit}
        onPrint={(type, order) => triggerPrint({ type, order })}
        onWhatsApp={(order) => setWhatsAppOrder(order)}
        onDelete={(order) => {
          setSelectedOrderId(null);
          moveToTrash('order', `${order.orderNumber} — ${order.customerName}`, order);
        }}
      />

      {/* Required final design image gate before sending an order to printing */}
      <Modal
        open={!!printGate}
        title="صورة التصميم النهائي مطلوبة قبل الإرسال للطباعة"
        subtitle={printGate ? `الطلب: ${printGate.order.orderNumber} — ${printGate.order.itemTitle}` : ''}
        onClose={() => setPrintGate(null)}
        maxWidthClass="max-w-md"
      >
        {printGate && (
          <div className="space-y-4">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              لا يمكن نقل الطلب إلى مرحلة <strong>الطباعة</strong> قبل إرفاق صورة التصميم النهائي المعتمد للتأكد من المطابقة أثناء التنفيذ.
            </p>
            <ImagePickerField
              label="صورة التصميم النهائي المعتمد"
              required
              value={printGate.finalImage}
              onChange={(url) => setPrintGate({ ...printGate, finalImage: url })}
              hint="اضغط «رفع صورة» أو الصق رابط الصورة النهائية"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPrintGate(null)} className={btnSecondary}>
                إلغاء
              </button>
              <button
                type="button"
                disabled={!printGate.finalImage}
                onClick={handleConfirmPrintGate}
                className={btnPrimary}
              >
                حفظ الصورة والإرسال للطباعة
              </button>
            </div>
          </div>
        )}
      </Modal>

      <WhatsAppModal
        order={whatsAppOrder}
        company={state.company}
        onClose={() => setWhatsAppOrder(null)}
        onToast={toast}
      />

      <ActivityFeedModal
        open={activityModalOpen}
        logs={activityLogs}
        canViewFinance={canViewFinance}
        onClose={() => setActivityModalOpen(false)}
        onPrintTable={(doc) => triggerPrint(doc)}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      <PrintSheet doc={printDoc} state={state} printerSettings={printerSettings} hidePrices={!canViewFinance} />
    </div>
  );
}
