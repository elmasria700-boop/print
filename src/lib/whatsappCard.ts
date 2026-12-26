import { WHATSAPP_TEMPLATES } from '../constants';
import type { CompanySettings, Order, WhatsAppTemplateId } from '../types';
import { formatCurrency } from './format';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderWhatsAppCardDataUrl(
  order: Order,
  template: WhatsAppTemplateId,
  company: CompanySettings
): string {
  const canvas = document.createElement('canvas');
  const W = 960;
  const H = 1120;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const tpl = WHATSAPP_TEMPLATES.find((t) => t.id === template) || WHATSAPP_TEMPLATES[0];

  // Background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, W, H);

  // Outer card
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, 40, 40, W - 80, H - 80, 28);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e2e8f0';
  ctx.stroke();

  // Header band
  ctx.save();
  drawRoundedRect(ctx, 40, 40, W - 80, 230, 28);
  ctx.clip();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(40, 40, W - 80, 230);
  // Subtle amber accent bar along bottom of header
  ctx.fillStyle = '#d97706';
  ctx.fillRect(40, 260, W - 80, 10);
  ctx.restore();

  // Header text (RTL)
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';

  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 22px Cairo, Tajawal, sans-serif';
  ctx.fillText(company.tagline || 'إشعار رسمي لمتابعة الطلب', W - 90, 82);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px Cairo, Tajawal, sans-serif';
  ctx.fillText(company.name, W - 90, 122);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 22px Tajawal, sans-serif';
  ctx.fillText(company.address, W - 90, 195);

  // Order Number Box (left side of header)
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  drawRoundedRect(ctx, 88, 96, 230, 104, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251,191,36,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '600 18px Cairo, sans-serif';
  ctx.fillText('رقم الطلب', 203, 114);
  ctx.direction = 'ltr';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px "IBM Plex Mono", monospace';
  ctx.fillText(order.orderNumber, 203, 148);

  // Template Banner
  ctx.direction = 'rtl';
  ctx.fillStyle = tpl.color;
  drawRoundedRect(ctx, 88, 310, W - 176, 78, 16);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px Cairo, sans-serif';
  ctx.fillText(tpl.label, W / 2, 332);

  // Order details section
  ctx.textAlign = 'right';
  const rows: [string, string][] = [
    ['اسم العميل', order.customerName],
    ['رقم الهاتف', order.customerPhone],
    ['الصنف المطلوب', order.itemTitle],
    ['المقاس والخامة', [order.size, order.material].filter(Boolean).join(' · ') || '—'],
    ['الكمية', `${order.qty} قطعة`],
    ['طريقة التسليم', order.shippingMethod],
    [
      order.deliveryOrderNumber ? 'أمر التسليم' : 'موعد التسليم',
      order.deliveryOrderNumber
        ? `${order.deliveryOrderNumber}  |  ${order.closedAt || `${order.deliveryDate} ${order.deliveryTime}`}`
        : `${order.deliveryDate} الساعة ${order.deliveryTime}`,
    ],
  ];

  let y = 426;
  rows.forEach(([label, value], i) => {
    if (i % 2 === 0) {
      ctx.fillStyle = '#f8fafc';
      drawRoundedRect(ctx, 88, y - 10, W - 176, 56, 10);
      ctx.fill();
    }
    ctx.fillStyle = '#64748b';
    ctx.font = '600 22px Cairo, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(label, W - 114, y + 4);

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 23px Tajawal, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(value.slice(0, 40), 114, y + 4);
    y += 60;
  });

  // Financial Summary Box
  y += 22;
  ctx.fillStyle = '#f1f5f9';
  drawRoundedRect(ctx, 88, y, W - 176, 148, 20);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cols = [
    { label: 'الإجمالي', value: formatCurrency(order.total), color: '#0f172a' },
    { label: 'المدفوع / العربون', value: formatCurrency(order.deposit), color: '#059669' },
    {
      label: order.remaining > 0 ? 'المتبقي للدفع' : 'الحالة المالية',
      value: order.remaining > 0 ? formatCurrency(order.remaining) : 'خالص ومقفول',
      color: order.remaining > 0 ? '#dc2626' : '#059669',
    },
  ];

  const colW = (W - 176) / 3;
  cols.forEach((col, i) => {
    const cx = W - 88 - colW * i - colW / 2;
    if (i > 0) {
      ctx.beginPath();
      ctx.moveTo(W - 88 - colW * i, y + 26);
      ctx.lineTo(W - 88 - colW * i, y + 122);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#475569';
    ctx.font = '600 20px Cairo, sans-serif';
    ctx.fillText(col.label, cx, y + 34);

    ctx.fillStyle = col.color;
    ctx.font = '800 28px Cairo, sans-serif';
    ctx.fillText(col.value, cx, y + 80);
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = '500 20px Tajawal, sans-serif';
  ctx.fillText(
    company.invoiceFooter || 'شكراً لاختياركم المصرية للطباعة والتصميم — نسعد بخدمتكم دائماً',
    W / 2,
    1006
  );

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 22px "IBM Plex Mono", monospace';
  ctx.direction = 'ltr';
  ctx.fillText(`WhatsApp / Tel: ${company.phone}`, W / 2, 1044);

  return canvas.toDataURL('image/png');
}
