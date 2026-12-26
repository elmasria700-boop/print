import { CATEGORY_PREFIX } from '../constants';
import type { Order, OrderCategory, WhatsAppTemplateId } from '../types';

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatCurrency(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  return `${num.toLocaleString('en-US', { maximumFractionDigits: 2 })} ج.م`;
}

export function formatNumber(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  return num.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function nowTimeHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function nowDateTimeStr(): string {
  return `${todayISO()} ${nowTimeHHMM()}`;
}

export function formatDateAr(dateStr?: string): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function generateOrderNumber(category: OrderCategory, seq: number): string {
  const prefix = CATEGORY_PREFIX[category] || 'ORD';
  return `${prefix}-${seq}`;
}

export function normalizeEgyptPhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('20') && digits.length >= 12) return digits;
  if (digits.startsWith('01') && digits.length === 11) return `2${digits}`;
  if (digits.startsWith('1') && digits.length === 10) return `20${digits}`;
  return digits;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const normalized = normalizeEgyptPhone(phone);
  const encoded = encodeURIComponent(message);
  return normalized
    ? `https://wa.me/${normalized}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function buildWhatsAppMessage(
  order: Order,
  template: WhatsAppTemplateId,
  companyName: string,
  companyPhone: string
): string {
  const lines: string[] = [];
  lines.push(`*${companyName}*`);
  lines.push(`مرحباً أ/ ${order.customerName}،`);

  switch (template) {
    case 'received':
      lines.push(`تم استلام طلبكم بنجاح وبدء تسجيله في النظام.`);
      break;
    case 'design_ready':
      lines.push(`تصميم طلبكم جاهز الآن للمراجعة والاعتماد قبل الطباعة.`);
      break;
    case 'in_print':
      lines.push(`طلبكم حالياً في مرحلة الطباعة والتنفيذ وسيكون جاهزاً في الموعد المحدد.`);
      break;
    case 'out_for_delivery':
      lines.push(`طلبكم خرج الآن مع المندوب وهو في طريقه إليكم.`);
      break;
    case 'payment_reminder':
      lines.push(`نذكّر سيادتكم بلطف بالرصيد المتبقي من قيمة الطلب لإتمام التسليم.`);
      break;
    case 'closed_delivery':
      lines.push(`تم إصدار أمر التسليم الرسمي وإغلاق حساب الطلب بنجاح. شكراً لتعاملكم معنا!`);
      break;
  }

  lines.push('------------------------');
  lines.push(`رقم الطلب: ${order.orderNumber}`);
  lines.push(`الصنف: ${order.itemTitle} (${order.qty} قطعة)`);
  if (order.size) lines.push(`المقاس: ${order.size}`);
  if (order.deliveryOrderNumber) lines.push(`أمر التسليم: ${order.deliveryOrderNumber}`);
  lines.push(`موعد التسليم: ${order.deliveryDate} الساعة ${order.deliveryTime}`);
  lines.push(`الإجمالي: ${formatCurrency(order.total)}`);
  lines.push(`المدفوع/العربون: ${formatCurrency(order.deposit)}`);
  lines.push(
    order.remaining > 0
      ? `المتبقي: ${formatCurrency(order.remaining)}`
      : `الحالة المالية: خالص ومقفول`
  );
  lines.push('------------------------');
  if (companyPhone) lines.push(`للتواصل: ${companyPhone}`);

  return lines.join('\n');
}

export function exportToCsv(filename: string, rows: Record<string, string | number | boolean | undefined>[]): void {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: unknown) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvBody = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface ParsedWhatsAppOrder {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  itemTitle: string;
  category: OrderCategory;
  size: string;
  material: string;
  qty: number;
  unitPrice: number;
  deposit: number;
  deliveryDate: string;
  notes: string;
}

export function parseWhatsAppOrderText(rawText: string): ParsedWhatsAppOrder {
  const text = rawText.trim();
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Phone detection (Egyptian mobile numbers)
  const phoneMatch = text.match(/(?:\+?2)?(01[0125]\d{8})/);
  const customerPhone = phoneMatch ? phoneMatch[1] : '';

  // Category detection
  let category: OrderCategory = 'كروت';
  if (/بنر|فلكس|رول\s*اب|ستاند/i.test(text)) category = 'بنر';
  else if (/استيكر|ديجيتال|لاصق|فينيل/i.test(text)) category = 'ديجيتال';
  else if (/مج|درع|ميدالي|تذكاري|هدي/i.test(text)) category = 'تذكارية';
  else if (/كروت\s*شخصي|فلاير|بروشور|منيو|فواتير|دفتر/i.test(text)) category = 'مطبوعات';

  // Helper to extract labeled value
  const grab = (patterns: RegExp[]): string => {
    for (const line of lines) {
      for (const p of patterns) {
        const m = line.match(p);
        if (m && m[1]) return m[1].trim();
      }
    }
    return '';
  };

  const customerName = grab([
    /^(?:الاسم|العميل|اسم العميل)\s*[:\-–]\s*(.+)/,
    /^(?:أ\/|أستاذ|م\/|د\/)\s*(.+)/,
  ]);

  const customerAddress = grab([
    /^(?:العنوان|المنطقة|المكان|التوصيل لـ?|التوصيل)\s*[:\-–]\s*(.+)/,
  ]);

  const itemTitle =
    grab([/^(?:الطلب|الصنف|المنتج|النوع|المطلوب)\s*[:\-–]\s*(.+)/]) ||
    lines.find((l) => !/(01[0125]\d{8})/.test(l) && l.length > 4 && !/^(الاسم|العنوان|المقاس|الكمية|العربون|السعر)/.test(l)) ||
    'طلب طباعة جديد';

  const size =
    grab([/^(?:المقاس|الحجم|الأبعاد)\s*[:\-–]\s*(.+)/]) ||
    (text.match(/(\d+(?:\.\d+)?\s*[×xX*]\s*\d+(?:\.\d+)?\s*(?:سم|متر|م|مم)?)/)?.[1] ?? '');

  const material = grab([/^(?:الخامة|الورق|النوع الخامة|ماتريال)\s*[:\-–]\s*(.+)/]);

  const qtyRaw =
    grab([/^(?:الكمية|العدد)\s*[:\-–]\s*(\d+)/]) ||
    text.match(/(?:عدد|كمية|الكمية)\s*[:\-–]?\s*(\d+)/)?.[1] ||
    '1';
  const qty = Math.max(1, parseInt(qtyRaw, 10) || 1);

  const priceRaw = grab([/^(?:السعر|سعر القطعة|سعر الوحدة)\s*[:\-–]\s*(\d+(?:\.\d+)?)/]);
  const unitPrice = Math.max(0, parseFloat(priceRaw) || 0);

  const depositRaw =
    grab([/^(?:العربون|المدفوع|دفعة|مقدم)\s*[:\-–]\s*(\d+(?:\.\d+)?)/]) ||
    text.match(/(?:عربون|مدفوع|حولت|حول)\s*[:\-–]?\s*(\d+(?:\.\d+)?)/)?.[1] ||
    '0';
  const deposit = Math.max(0, parseFloat(depositRaw) || 0);

  const dateMatch = text.match(/(\d{4}-\d{2}-\d{2})/);
  const deliveryDate = dateMatch ? dateMatch[1] : todayISO();

  const notes = grab([/^(?:ملاحظات|ملاحظة|تفاصيل إضافية)\s*[:\-–]\s*(.+)/]) || text;

  return {
    customerName,
    customerPhone,
    customerAddress,
    itemTitle: itemTitle.slice(0, 80),
    category,
    size,
    material,
    qty,
    unitPrice,
    deposit,
    deliveryDate,
    notes,
  };
}
