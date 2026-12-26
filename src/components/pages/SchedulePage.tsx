import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  MessageCircle,
  PackageCheck,
  Receipt,
  Vault,
} from 'lucide-react';
import { formatCurrency, formatDateAr, todayISO } from '../../lib/format';
import type {
  AttendanceRecord,
  Courier,
  CreditLedgerEntry,
  Expense,
  Order,
  TreasuryTransaction,
} from '../../types';
import { EmptyState, StatusText, btnSecondary } from '../ui/Primitives';

type ViewMode = 'day' | 'week' | 'month';
type EventKind = 'all' | 'orders' | 'attendance' | 'finance';

interface ScheduleEvent {
  id: string;
  date: string;
  time: string;
  kind: 'order' | 'expense' | 'treasury' | 'credit' | 'attendance';
  title: string;
  subtitle: string;
  amount?: number;
  order?: Order;
}

const WEEKDAYS_AR = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function toISO(dt: Date): string {
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function addDays(iso: string, delta: number): string {
  const dt = parseISO(iso);
  dt.setDate(dt.getDate() + delta);
  return toISO(dt);
}

function addMonths(iso: string, delta: number): string {
  const dt = parseISO(iso);
  dt.setDate(1);
  dt.setMonth(dt.getMonth() + delta);
  return toISO(dt);
}

// Convert JS getDay() (Sun=0..Sat=6) to Saturday-start index (Sat=0..Fri=6)
function satIndex(dt: Date): number {
  return (dt.getDay() + 1) % 7;
}

export function SchedulePage({
  orders,
  couriers,
  expenses = [],
  treasuryTransactions = [],
  creditLedger = [],
  attendance = [],
  canViewFinance = true,
  onOpenOrder,
  onOpenWhatsApp,
}: {
  orders: Order[];
  couriers: Courier[];
  expenses?: Expense[];
  treasuryTransactions?: TreasuryTransaction[];
  creditLedger?: CreditLedgerEntry[];
  attendance?: AttendanceRecord[];
  canViewFinance?: boolean;
  onOpenOrder: (order: Order) => void;
  onOpenWhatsApp: (order: Order) => void;
}) {
  const today = todayISO();
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [kindFilter, setKindFilter] = useState<EventKind>('all');

  const allEvents = useMemo<ScheduleEvent[]>(() => {
    const list: ScheduleEvent[] = [];

    orders
      .filter((o) => o.status !== 'ملغى')
      .forEach((o) => {
        const courier = couriers.find((c) => c.id === o.courierId);
        list.push({
          id: `ord-${o.id}`,
          date: o.deliveryDate || o.createdAt,
          time: o.deliveryTime || o.createdTime || '',
          kind: 'order',
          title: `${o.orderNumber} — ${o.itemTitle}`,
          subtitle: `${o.customerName} · ${o.shippingMethod}${courier ? ` (${courier.name})` : ''}`,
          amount: canViewFinance ? o.remaining : undefined,
          order: o,
        });
      });

    attendance.forEach((att) => {
      list.push({
        id: `att-${att.id}`,
        date: att.date,
        time: att.checkInTime || '',
        kind: 'attendance',
        title: `حضور: ${att.fullName}`,
        subtitle: `${att.role} · ${att.status}${att.checkOutTime ? ` (انصراف ${att.checkOutTime})` : ''}`,
      });
    });

    if (canViewFinance) {
      expenses.forEach((exp) => {
        list.push({
          id: `exp-${exp.id}`,
          date: exp.date,
          time: exp.time || '',
          kind: 'expense',
          title: `مصروف: ${exp.type}`,
          subtitle: `${exp.category} · ${exp.paymentMethod || 'نقدي'}`,
          amount: -Math.abs(exp.amount),
        });
      });

      treasuryTransactions.forEach((tx) => {
        list.push({
          id: `tr-${tx.id}`,
          date: tx.date,
          time: tx.time || '',
          kind: 'treasury',
          title: `${tx.direction === 'in' ? 'وارد خزنة' : 'منصرف خزنة'}: ${tx.type}`,
          subtitle: `${tx.by}${tx.paymentMethod ? ` · ${tx.paymentMethod}` : ''}`,
          amount: tx.direction === 'in' ? Math.abs(tx.amount) : -Math.abs(tx.amount),
        });
      });

      creditLedger.forEach((cr) => {
        list.push({
          id: `crd-${cr.id}`,
          date: cr.date,
          time: '',
          kind: 'credit',
          title: `آجل (${cr.partyType}): ${cr.partyName}`,
          subtitle: `${cr.description} · ${cr.status}`,
          amount: cr.remaining,
        });
      });
    }

    return list.filter((ev) => {
      if (kindFilter === 'orders') return ev.kind === 'order';
      if (kindFilter === 'attendance') return ev.kind === 'attendance';
      if (kindFilter === 'finance')
        return ev.kind === 'expense' || ev.kind === 'treasury' || ev.kind === 'credit';
      return true;
    });
  }, [orders, couriers, expenses, treasuryTransactions, creditLedger, attendance, canViewFinance, kindFilter]);

  const byDate = useMemo(() => {
    const map = new Map<string, ScheduleEvent[]>();
    allEvents.forEach((ev) => {
      if (!ev.date) return;
      if (!map.has(ev.date)) map.set(ev.date, []);
      map.get(ev.date)!.push(ev);
    });
    map.forEach((arr) => arr.sort((a, b) => a.time.localeCompare(b.time)));
    return map;
  }, [allEvents]);

  const selDt = parseISO(selectedDate);
  const currentMonth = selDt.getMonth();
  const currentYear = selDt.getFullYear();

  const shift = (dir: -1 | 1) => {
    if (viewMode === 'day') setSelectedDate(addDays(selectedDate, dir));
    else if (viewMode === 'week') setSelectedDate(addDays(selectedDate, dir * 7));
    else setSelectedDate(addMonths(selectedDate, dir));
  };

  const monthCells = useMemo(() => {
    const first = new Date(currentYear, currentMonth, 1);
    const startOffset = satIndex(first);
    const start = new Date(currentYear, currentMonth, 1 - startOffset);
    const cells: { iso: string; day: number; inMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      cells.push({
        iso: toISO(dt),
        day: dt.getDate(),
        inMonth: dt.getMonth() === currentMonth,
      });
    }
    return cells;
  }, [currentYear, currentMonth]);

  const weekDays = useMemo(() => {
    const offset = satIndex(selDt);
    const startIso = addDays(selectedDate, -offset);
    return Array.from({ length: 7 }, (_, i) => addDays(startIso, i));
  }, [selectedDate]);

  const monthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
  const monthEvents = allEvents.filter((e) => e.date.startsWith(monthPrefix));
  const selectedDayEvents = byDate.get(selectedDate) || [];

  const periodLabel =
    viewMode === 'day'
      ? formatDateAr(selectedDate)
      : viewMode === 'week'
      ? `أسبوع ${formatDateAr(weekDays[0])} — ${formatDateAr(weekDays[6])}`
      : `${MONTHS_AR[currentMonth]} ${currentYear}`;

  const renderEventRow = (ev: ScheduleEvent) => {
    const icon =
      ev.kind === 'order' ? (
        <PackageCheck className="w-4 h-4 text-amber-600 shrink-0" />
      ) : ev.kind === 'attendance' ? (
        <Clock className="w-4 h-4 text-sky-600 shrink-0" />
      ) : ev.kind === 'expense' ? (
        <Receipt className="w-4 h-4 text-rose-600 shrink-0" />
      ) : ev.kind === 'treasury' ? (
        <Vault className="w-4 h-4 text-emerald-600 shrink-0" />
      ) : (
        <CreditCard className="w-4 h-4 text-indigo-600 shrink-0" />
      );

    return (
      <div
        key={ev.id}
        className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
      >
        <div
          className={`flex items-start gap-2.5 flex-1 min-w-[200px] ${ev.order ? 'cursor-pointer' : ''}`}
          onClick={() => ev.order && onOpenOrder(ev.order)}
        >
          {icon}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {ev.time && (
                <span className="font-mono text-xs font-bold text-slate-500">{ev.time}</span>
              )}
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {ev.title}
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5 truncate">{ev.subtitle}</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {ev.order && <StatusText status={ev.order.status} />}
          {canViewFinance && typeof ev.amount === 'number' && (
            <span
              className={`text-xs font-bold tabular-nums ${
                ev.kind === 'order'
                  ? ev.amount > 0
                    ? 'text-rose-600'
                    : 'text-emerald-600'
                  : ev.amount < 0
                  ? 'text-rose-600'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {ev.kind === 'order'
                ? ev.amount > 0
                  ? `متبقي: ${formatCurrency(ev.amount)}`
                  : 'خالص'
                : formatCurrency(ev.amount)}
            </span>
          )}
          {ev.order && (
            <button
              type="button"
              onClick={() => onOpenWhatsApp(ev.order!)}
              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer"
              title="تذكير واتساب"
            >
              <MessageCircle className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            الجدول والتقويم الشامل (اليوم · الأسبوع · الشهر)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {monthEvents.length} حدث مجدول في {MONTHS_AR[currentMonth]} {currentYear}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            {[
              { id: 'day' as const, label: 'اليوم' },
              { id: 'week' as const, label: 'الأسبوع' },
              { id: 'month' as const, label: 'الشهر' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setViewMode(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  viewMode === t.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSelectedDate(today)}
            className={btnSecondary}
          >
            اليوم
          </button>
        </div>
      </div>

      {/* Controls & filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shift(-1)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            title="السابق"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 px-2 text-sm font-extrabold text-slate-900 dark:text-slate-100">
            <CalendarDays className="w-4 h-4 text-amber-600" />
            <span>{periodLabel}</span>
          </div>
          <button
            type="button"
            onClick={() => shift(1)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            title="التالي"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all' as const, label: 'الكل' },
            { id: 'orders' as const, label: 'الطلبات' },
            { id: 'attendance' as const, label: 'الحضور' },
            ...(canViewFinance ? [{ id: 'finance' as const, label: 'المالية والخزنة' }] : []),
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setKindFilter(f.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer border ${
                kindFilter === f.id
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Month Calendar Grid */}
      {viewMode === 'month' && (
        <div className="space-y-4">
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="grid grid-cols-7 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-center text-[11px] font-bold text-slate-500 py-2">
              {WEEKDAYS_AR.map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-x-reverse divide-y divide-slate-100 dark:divide-slate-800">
              {monthCells.map((cell) => {
                const items = byDate.get(cell.iso) || [];
                const isToday = cell.iso === today;
                const isSel = cell.iso === selectedDate;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDate(cell.iso)}
                    className={`min-h-[78px] p-1.5 text-right flex flex-col gap-1 transition-colors cursor-pointer ${
                      !cell.inMonth ? 'bg-slate-50/60 dark:bg-slate-950/50 opacity-45' : ''
                    } ${isSel ? 'ring-2 ring-inset ring-amber-500 bg-amber-50/50 dark:bg-amber-950/20' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs font-mono font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                          isToday ? 'bg-amber-600 text-white' : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {cell.day}
                      </span>
                      {items.length > 0 && (
                        <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                          {items.length}
                        </span>
                      )}
                    </div>
                    <div className="space-y-0.5 w-full overflow-hidden">
                      {items.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`text-[10px] px-1 py-0.5 rounded truncate font-semibold ${
                            ev.kind === 'order'
                              ? 'bg-amber-100/80 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200'
                              : ev.kind === 'attendance'
                              ? 'bg-sky-100/80 dark:bg-sky-900/40 text-sky-900 dark:text-sky-200'
                              : ev.kind === 'expense'
                              ? 'bg-rose-100/80 dark:bg-rose-900/40 text-rose-900 dark:text-rose-200'
                              : 'bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-200'
                          }`}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {items.length > 2 && (
                        <div className="text-[10px] text-slate-400 px-1">+{items.length - 2} أخرى</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="text-sm font-bold">
                تفاصيل يوم {formatDateAr(selectedDate)}{' '}
                <span className="font-mono text-xs text-slate-500">({selectedDate})</span>
              </div>
              <span className="text-xs text-slate-500">{selectedDayEvents.length} حدث</span>
            </div>
            {selectedDayEvents.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                لا توجد أحداث مجدولة في هذا اليوم.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {selectedDayEvents.map(renderEventRow)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Week View */}
      {viewMode === 'week' && (
        <div className="space-y-3">
          {weekDays.map((iso, idx) => {
            const list = byDate.get(iso) || [];
            const isToday = iso === today;
            return (
              <div
                key={iso}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">{WEEKDAYS_AR[idx]}</span>
                    <span className="text-xs text-slate-500 font-mono">{iso}</span>
                    {isToday && <span className="text-xs font-bold text-amber-600">· اليوم</span>}
                  </div>
                  <span className="text-xs text-slate-500">{list.length} حدث</span>
                </div>
                {list.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-slate-400">لا توجد مواعيد في هذا اليوم</div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {list.map(renderEventRow)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Day View */}
      {viewMode === 'day' && (
        selectedDayEvents.length === 0 ? (
          <EmptyState
            title="لا توجد أحداث في هذا اليوم"
            description="غيّر التاريخ أو الفلتر لاستعراض بقية الأيام."
          />
        ) : (
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {selectedDayEvents.map(renderEventRow)}
          </div>
        )
      )}
    </div>
  );
}
