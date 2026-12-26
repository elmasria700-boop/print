import * as XLSX from 'xlsx';
import type {
  ActivityLogEntry,
  AttendanceRecord,
  CreditLedgerEntry,
  Customer,
  Expense,
  InventoryItem,
  Order,
  ProductItem,
  TreasuryTransaction,
} from '../types';
import { todayISO } from './format';

function buildRtlWorksheet(rows: Record<string, string | number>[]) {
  const safeRows = rows.length ? rows : [{ ملاحظة: 'لا توجد بيانات' }];
  const ws = XLSX.utils.json_to_sheet(safeRows);
  // Set Right-To-Left view for Arabic spreadsheets
  ws['!views'] = [{ RTL: true }];
  // Auto-size columns reasonably
  const keys = Object.keys(safeRows[0] || {});
  ws['!cols'] = keys.map((key) => {
    const maxLen = Math.max(
      key.length,
      ...safeRows.map((r) => String(r[key] ?? '').length)
    );
    return { wch: Math.min(48, Math.max(12, maxLen + 4)) };
  });
  return ws;
}

export function exportToExcel(
  fileName: string,
  sheetName: string,
  rows: Record<string, string | number>[]
): void {
  const wb = XLSX.utils.book_new();
  const ws = buildRtlWorksheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  const cleanName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  XLSX.writeFile(wb, cleanName);
}

export function exportMultiSheetExcel(
  fileName: string,
  sheets: { name: string; rows: Record<string, string | number>[] }[]
): void {
  const wb = XLSX.utils.book_new();
  sheets.forEach((s) => {
    XLSX.utils.book_append_sheet(wb, buildRtlWorksheet(s.rows), s.name.slice(0, 31));
  });
  const cleanName = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  XLSX.writeFile(wb, cleanName);
}

export function exportOrdersToExcel(orders: Order[], canViewFinance: boolean): void {
  const rows = orders.map((o) => {
    const base: Record<string, string | number> = {
      'رقم الطلب': o.orderNumber,
      القسم: o.category,
      العميل: o.customerName,
      الهاتف: o.customerPhone,
      الصنف: o.itemTitle,
      الخامة: o.material,
      المقاس: o.size,
      الكمية: o.qty,
    };
    if (canViewFinance) {
      base['سعر الوحدة'] = o.unitPrice;
      base['الخصم'] = o.discount;
      base['الشحن'] = o.shippingFee;
      base['الإجمالي'] = o.total;
      base['المدفوع'] = o.deposit;
      base['المتبقي'] = o.remaining;
      base['طريقة الدفع'] = o.paymentMethod || '';
      base['المرجع'] = o.paymentReference || '';
    }
    base['الحالة'] = o.status;
    base['مرحلة الفاتورة'] = o.invoiceStage === 'design_draft' ? 'نصف فاتورة - بانتظار التسعير' : 'فاتورة رسمية';
    base['موعد التسليم'] = `${o.deliveryDate} ${o.deliveryTime}`;
    base['تاريخ الإنشاء'] = `${o.createdAt} ${o.createdTime}`;
    base['أنشئ بواسطة'] = o.createdBy;
    base['أمر التسليم'] = o.deliveryOrderNumber || '';
    return base;
  });
  exportToExcel(`almasrya-orders-${todayISO()}.xlsx`, 'الطلبات', rows);
}

export function exportCustomersToExcel(customers: Customer[], orders: Order[], canViewFinance: boolean): void {
  const rows = customers.map((c) => {
    const cOrders = orders.filter((o) => o.customerId === c.id || o.customerName === c.name);
    const base: Record<string, string | number> = {
      'اسم العميل': c.name,
      الهاتف: c.phone,
      العنوان: c.address,
      'عدد الطلبات': cOrders.length,
    };
    if (canViewFinance) {
      base['إجمالي المشتريات'] = cOrders.reduce((s, o) => s + o.total, 0);
      base['المتبقي عليه'] = cOrders.reduce((s, o) => s + o.remaining, 0);
    }
    base['ملاحظات'] = c.notes || '';
    base['تاريخ التسجيل'] = c.createdAt;
    return base;
  });
  exportToExcel(`almasrya-customers-${todayISO()}.xlsx`, 'العملاء', rows);
}

export function exportInventoryToExcel(inventory: InventoryItem[], products: ProductItem[]): void {
  exportMultiSheetExcel(`almasrya-inventory-${todayISO()}.xlsx`, [
    {
      name: 'الخامات والمخزون',
      rows: inventory.map((i) => ({
        الخامة: i.name,
        النوع: i.type,
        الوحدة: i.unit,
        'الرصيد الابتدائي': i.initialQty,
        المستخدم: i.usedQty,
        المتبقي: i.remaining,
        'حد الطلب': i.min,
        التفاصيل: i.details || '',
        'آخر تحديث': i.updatedAt,
      })),
    },
    {
      name: 'كتالوج المنتجات',
      rows: products.map((p) => ({
        المنتج: p.name,
        القسم: p.category,
        'سعر الوحدة': p.unitPrice,
        المقاسات: p.sizes.join(' / '),
        'الخامة الافتراضية': p.defaultMaterial,
        'التشطيب الافتراضي': p.defaultFinish,
        ملاحظات: p.notes || '',
      })),
    },
  ]);
}

export function exportExpensesToExcel(expenses: Expense[]): void {
  exportToExcel(
    `almasrya-expenses-${todayISO()}.xlsx`,
    'المصروفات',
    expenses.map((e) => ({
      الوصف: e.type,
      التصنيف: e.category,
      المبلغ: e.amount,
      'طريقة الدفع': e.paymentMethod || 'نقدي',
      التاريخ: e.date,
      الوقت: e.time,
      'مخصوم من الخزنة': e.deductedFromTreasury ? 'نعم' : 'لا',
      بواسطة: e.createdBy,
      ملاحظات: e.notes || '',
    }))
  );
}

export function exportTreasuryToExcel(transactions: TreasuryTransaction[]): void {
  exportToExcel(
    `almasrya-treasury-${todayISO()}.xlsx`,
    'الخزنة',
    transactions.map((t) => ({
      البيان: t.type,
      النوع: t.direction === 'in' ? 'وارد' : 'منصرف',
      المبلغ: Math.abs(t.amount),
      'طريقة الدفع': t.paymentMethod || 'نقدي',
      المرجع: t.paymentReference || '',
      'رقم الطلب': t.orderNumber || '',
      التاريخ: t.date,
      الوقت: t.time,
      بواسطة: t.by,
      ملاحظات: t.notes || '',
    }))
  );
}

export function exportCreditLedgerToExcel(entries: CreditLedgerEntry[]): void {
  exportToExcel(
    `almasrya-credit-ledger-${todayISO()}.xlsx`,
    'الآجل والمناديب',
    entries.map((c) => ({
      الجهة: c.partyName,
      النوع: c.partyType,
      التصنيف: c.category,
      الوصف: c.description,
      الهاتف: c.phone || '',
      'المبلغ الإجمالي': c.amount,
      المسدد: c.paidAmount,
      المتبقي: c.remaining,
      الحالة: c.status,
      التاريخ: c.date,
      'رقم الطلب': c.orderNumber || '',
      بواسطة: c.createdBy,
    }))
  );
}

export function exportAttendanceToExcel(attendance: AttendanceRecord[]): void {
  exportToExcel(
    `almasrya-attendance-${todayISO()}.xlsx`,
    'الحضور والانصراف',
    attendance.map((a) => ({
      الموظف: a.fullName,
      'اسم المستخدم': a.username,
      الدور: a.role,
      التاريخ: a.date,
      الحضور: a.checkInTime,
      الانصراف: a.checkOutTime || '',
      'الدقائق المسجلة': a.workedMinutes || 0,
      الحالة: a.status,
      الموقع: a.locationLabel,
    }))
  );
}

export function exportActivityLogsToExcel(logs: ActivityLogEntry[]): void {
  exportToExcel(
    `almasrya-activity-log-${todayISO()}.xlsx`,
    'سجل النشاط الفوري',
    logs.map((l) => ({
      التاريخ: l.date,
      الساعة: l.time,
      المستخدم: l.actorName,
      الدور: l.actorRole,
      العملية: l.action,
      القسم: l.module,
      الوصف: l.summary,
      التفاصيل: l.details || '',
    }))
  );
}
