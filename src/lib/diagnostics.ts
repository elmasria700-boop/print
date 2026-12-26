import type { AppState, DiagnosticIssue, Order } from '../types';

export function scanSystemHealth(state: AppState): DiagnosticIssue[] {
  const issues: DiagnosticIssue[] = [];

  // 1. Order math anomalies
  state.orders.forEach((o) => {
    const expectedSubtotal = Math.round(o.qty * o.unitPrice * 100) / 100;
    const expectedTotal = Math.max(
      0,
      Math.round((expectedSubtotal - o.discount + o.shippingFee) * 100) / 100
    );
    const expectedRemaining = Math.max(
      0,
      Math.round((expectedTotal - o.deposit) * 100) / 100
    );

    if (
      Math.abs(o.subtotal - expectedSubtotal) > 0.05 ||
      Math.abs(o.total - expectedTotal) > 0.05 ||
      Math.abs(o.remaining - expectedRemaining) > 0.05
    ) {
      issues.push({
        id: `ord-math-${o.id}`,
        severity: 'high',
        area: 'orders',
        title: `عدم تطابق حسابي في الطلب ${o.orderNumber}`,
        detail: `المحفوظ: الإجمالي ${o.total} والمتبقي ${o.remaining} — المحسوب: الإجمالي ${expectedTotal} والمتبقي ${expectedRemaining}.`,
        fixable: true,
      });
    }

    if (o.isAccountClosed && o.remaining > 0) {
      issues.push({
        id: `ord-closed-rem-${o.id}`,
        severity: 'medium',
        area: 'orders',
        title: `طلب مقفول (${o.orderNumber}) وما زال به رصيد متبقٍ`,
        detail: `المبلغ المتبقي المسجل: ${o.remaining} ج.م.`,
        fixable: true,
      });
    }

    if (o.courierId && !state.couriers.some((c) => c.id === o.courierId)) {
      issues.push({
        id: `ord-orphan-courier-${o.id}`,
        severity: 'low',
        area: 'links',
        title: `رابط مندوب مفقود في الطلب ${o.orderNumber}`,
        detail: `المندوب المرتبط غير موجود في القائمة الحالية.`,
        fixable: true,
      });
    }
  });

  // 2. Duplicate order numbers
  const seen = new Map<string, number>();
  state.orders.forEach((o) => {
    seen.set(o.orderNumber, (seen.get(o.orderNumber) || 0) + 1);
  });
  seen.forEach((count, num) => {
    if (count > 1) {
      issues.push({
        id: `dup-ord-${num}`,
        severity: 'high',
        area: 'orders',
        title: `تكرار رقم الطلب ${num} (${count} مرات)`,
        detail: `يمكن إعادة ترقيم النسخ المكررة تلقائياً لمنع التضارب في الفواتير.`,
        fixable: true,
      });
    }
  });

  // 3. Treasury balance mismatch
  const computedBalance = state.treasury.transactions.reduce((sum, tx) => {
    const signed = tx.direction === 'in' ? Math.abs(tx.amount) : -Math.abs(tx.amount);
    return sum + signed;
  }, 0);
  if (Math.abs(state.treasury.balance - computedBalance) > 0.05) {
    issues.push({
      id: 'treasury-balance-mismatch',
      severity: 'high',
      area: 'treasury',
      title: 'فرق في رصيد الخزنة مقارنة بسجل الحركات',
      detail: `الرصيد المسجل: ${state.treasury.balance} ج.م — مجموع الحركات: ${computedBalance} ج.م.`,
      fixable: true,
    });
  }

  // 4. Credit ledger remaining mismatch
  state.creditLedger.forEach((entry) => {
    const paidSum = entry.payments.reduce((s, p) => s + p.amount, 0);
    const expectedRem = Math.max(0, Math.round((entry.amount - paidSum) * 100) / 100);
    if (Math.abs(entry.paidAmount - paidSum) > 0.05 || Math.abs(entry.remaining - expectedRem) > 0.05) {
      issues.push({
        id: `crd-mismatch-${entry.id}`,
        severity: 'medium',
        area: 'credit',
        title: `تضارب في حساب الآجل: ${entry.partyName}`,
        detail: `المدفوع المسجل: ${entry.paidAmount} — مجموع الدفعات الفعلي: ${paidSum}.`,
        fixable: true,
      });
    }
  });

  // 5. Inventory negative values
  state.inventory.forEach((item) => {
    if (item.remaining < 0) {
      issues.push({
        id: `inv-neg-${item.id}`,
        severity: 'low',
        area: 'inventory',
        title: `رصيد سالب في الخامة: ${item.name}`,
        detail: `المتبقي المسجل ${item.remaining} ${item.unit}.`,
        fixable: true,
      });
    }
  });

  return issues;
}

export function repairSystemHealth(state: AppState): {
  nextState: AppState;
  fixedCount: number;
  summary: string;
  touchedOrders: Order[];
} {
  let fixedCount = 0;
  const touchedOrders: Order[] = [];
  const usedOrderNumbers = new Set<string>();
  let nextSeq = state.nextOrderSeq;

  const fixedOrders = state.orders.map((o) => {
    let changed = false;
    let copy = { ...o };

    // Fix duplicate order numbers
    if (usedOrderNumbers.has(copy.orderNumber)) {
      const prefix = copy.orderNumber.split('-')[0] || 'ORD';
      copy.orderNumber = `${prefix}-${nextSeq++}`;
      changed = true;
      fixedCount++;
    }
    usedOrderNumbers.add(copy.orderNumber);

    // Fix math
    const expectedSubtotal = Math.round(copy.qty * copy.unitPrice * 100) / 100;
    const expectedTotal = Math.max(
      0,
      Math.round((expectedSubtotal - copy.discount + copy.shippingFee) * 100) / 100
    );
    const expectedRemaining = copy.isAccountClosed
      ? 0
      : Math.max(0, Math.round((expectedTotal - copy.deposit) * 100) / 100);

    if (
      Math.abs(copy.subtotal - expectedSubtotal) > 0.05 ||
      Math.abs(copy.total - expectedTotal) > 0.05 ||
      Math.abs(copy.remaining - expectedRemaining) > 0.05
    ) {
      copy.subtotal = expectedSubtotal;
      copy.total = expectedTotal;
      copy.remaining = expectedRemaining;
      if (copy.isAccountClosed) copy.deposit = expectedTotal;
      changed = true;
      fixedCount++;
    }

    // Fix orphan courier
    if (copy.courierId && !state.couriers.some((c) => c.id === copy.courierId)) {
      copy.courierId = undefined;
      changed = true;
      fixedCount++;
    }

    if (changed) touchedOrders.push(copy);
    return copy;
  });

  // Fix treasury balance
  const computedBalance = state.treasury.transactions.reduce((sum, tx) => {
    return sum + (tx.direction === 'in' ? Math.abs(tx.amount) : -Math.abs(tx.amount));
  }, 0);
  let nextTreasury = state.treasury;
  if (Math.abs(state.treasury.balance - computedBalance) > 0.05) {
    nextTreasury = { ...state.treasury, balance: Math.round(computedBalance * 100) / 100 };
    fixedCount++;
  }

  // Fix credit ledger
  const fixedCredit = state.creditLedger.map((entry) => {
    const paidSum = entry.payments.reduce((s, p) => s + p.amount, 0);
    const expectedRem = Math.max(0, Math.round((entry.amount - paidSum) * 100) / 100);
    if (Math.abs(entry.paidAmount - paidSum) > 0.05 || Math.abs(entry.remaining - expectedRem) > 0.05) {
      fixedCount++;
      return {
        ...entry,
        paidAmount: paidSum,
        remaining: expectedRem,
        status:
          expectedRem === 0
            ? ('مسدد بالكامل' as const)
            : paidSum > 0
            ? ('مسدد جزئي' as const)
            : ('غير مسدد' as const),
      };
    }
    return entry;
  });

  // Fix negative inventory
  const fixedInventory = state.inventory.map((item) => {
    if (item.remaining < 0) {
      fixedCount++;
      return { ...item, remaining: 0 };
    }
    return item;
  });

  const nextState: AppState = {
    ...state,
    orders: fixedOrders,
    treasury: nextTreasury,
    creditLedger: fixedCredit,
    inventory: fixedInventory,
    nextOrderSeq: nextSeq,
  };

  const summary =
    fixedCount > 0
      ? `تم إصلاح ${fixedCount} ملاحظة بنجاح ومزامنة الحسابات والأرصدة.`
      : 'النظام سليم تماماً — لم يتم العثور على أي أخطاء تحتاج إلى إصلاح.';

  return { nextState, fixedCount, summary, touchedOrders };
}
