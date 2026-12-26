import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { formatCurrency, todayISO } from './format';
import type { AppState, PrintDocument } from '../types';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildSafeFilename(doc: PrintDocument): string {
  const date = todayISO();
  const sanitize = (s: string) =>
    s
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '_')
      .replace(/\s+/g, '_')
      .slice(0, 60);

  if (doc.type === 'invoice') return sanitize(`فاتورة_${doc.order.orderNumber}_${date}.pdf`);
  if (doc.type === 'delivery_order') return sanitize(`امر_تسليم_${doc.order.deliveryOrderNumber || doc.order.orderNumber}_${date}.pdf`);
  if (doc.type === 'report') return sanitize(`تقرير_مالي_${date}.pdf`);
  return sanitize(`${doc.title}_${date}.pdf`);
}

function buildHeaderHtml(companyName: string, subtitle: string, docTitle: string, docMeta: string, logoDataUrl: string | null): string {
  const logoHtml = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="logo" style="width:52px;height:52px;border-radius:10px;object-fit:cover;border:1px solid #d97706;flex-shrink:0;" />`
    : `<div style="width:48px;height:48px;border-radius:10px;background:#0f172a;color:#f59e0b;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;flex-shrink:0;">م</div>`;

  return `
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;border-bottom:2.5px solid #0f172a;padding-bottom:14px;margin-bottom:18px;">
      <div style="display:flex;align-items:center;gap:12px;">
        ${logoHtml}
        <div>
          <div style="font-size:20px;font-weight:900;color:#0f172a;line-height:1.2;">${escapeHtml(companyName)}</div>
          <div style="font-size:11px;color:#475569;margin-top:3px;">${escapeHtml(subtitle)}</div>
        </div>
      </div>
      <div style="text-align:left;">
        <div style="font-size:16px;font-weight:800;color:#b45309;">${escapeHtml(docTitle)}</div>
        <div style="font-size:11px;color:#475569;margin-top:3px;">${escapeHtml(docMeta)}</div>
      </div>
    </div>
  `;
}

function buildDocumentHtml(
  doc: PrintDocument,
  state: AppState,
  hidePrices: boolean,
  logoDataUrl: string | null
): { html: string; widthPx: number; orientation: 'p' | 'l' } {
  const company = state.company;
  const companyMeta = `${company.address || ''} · هاتف: ${company.phone || ''}`;

  if (doc.type === 'table') {
    const isWide = doc.headers.length >= 6;
    const widthPx = isWide ? 1060 : 794;
    const headersHtml = doc.headers
      .map(
        (h) =>
          `<th style="border:1px solid #cbd5e1;background:#0f172a;color:#f8fafc;padding:9px 10px;text-align:right;font-size:11px;font-weight:700;white-space:nowrap;">${escapeHtml(h)}</th>`
      )
      .join('');

    const rowsHtml =
      doc.rows.length === 0
        ? `<tr><td colspan="${doc.headers.length}" style="border:1px solid #cbd5e1;padding:24px;text-align:center;color:#64748b;font-size:12px;">لا توجد بيانات للعرض</td></tr>`
        : doc.rows
            .map(
              (row, idx) =>
                `<tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">${row
                  .map(
                    (cell) =>
                      `<td style="border:1px solid #cbd5e1;padding:7px 10px;font-size:11px;color:#0f172a;text-align:right;vertical-align:top;">${escapeHtml(cell)}</td>`
                  )
                  .join('')}</tr>`
            )
            .join('');

    const html = `
      ${buildHeaderHtml(company.name, companyMeta, doc.title, doc.subtitle || `تاريخ الإصدار: ${todayISO()}`, logoDataUrl)}
      <table style="width:100%;border-collapse:collapse;direction:rtl;">
        <thead><tr>${headersHtml}</tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div style="margin-top:14px;display:flex;justify-content:space-between;font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:8px;">
        <span>إجمالي السجلات: ${doc.rows.length}</span>
        <span>${escapeHtml(company.invoiceFooter || '')}</span>
      </div>
    `;
    return { html, widthPx, orientation: isWide ? 'l' : 'p' };
  }

  if (doc.type === 'report') {
    if (hidePrices) {
      return {
        widthPx: 794,
        orientation: 'p',
        html: `${buildHeaderHtml(company.name, companyMeta, 'التقرير المالي', doc.periodLabel, logoDataUrl)}<div style="padding:36px;text-align:center;border:1px solid #cbd5e1;border-radius:10px;font-size:14px;color:#334155;">البيانات والتقارير المالية متاحة للمدير العام والمحاسب فقط.</div>`,
      };
    }

    const activeOrders = state.orders.filter((o) => o.status !== 'ملغى');
    const totalRev = activeOrders.reduce((s, o) => s + o.total, 0);
    const totalCollected = activeOrders.reduce((s, o) => s + o.deposit, 0);
    const totalRem = activeOrders.reduce((s, o) => s + o.remaining, 0);
    const totalExp = state.expenses.reduce((s, e) => s + e.amount, 0);
    const netProfit = totalRev - totalExp;

    const kpiBox = (label: string, value: string, color: string) => `
      <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;background:#f8fafc;">
        <div style="font-size:11px;color:#64748b;">${label}</div>
        <div style="font-size:16px;font-weight:900;color:${color};margin-top:4px;">${value}</div>
      </div>
    `;

    const ordersRows = activeOrders
      .slice(0, 60)
      .map(
        (o, idx) => `
        <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
          <td style="border:1px solid #cbd5e1;padding:6px 8px;font-size:10px;font-weight:700;">${escapeHtml(o.orderNumber)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;font-size:10px;">${escapeHtml(o.customerName)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;font-size:10px;">${escapeHtml(o.category)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;font-size:10px;">${escapeHtml(o.status)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;font-size:10px;">${escapeHtml(formatCurrency(o.total))}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;font-size:10px;color:#047857;">${escapeHtml(formatCurrency(o.deposit))}</td>
          <td style="border:1px solid #cbd5e1;padding:6px 8px;font-size:10px;color:${o.remaining > 0 ? '#be123c' : '#047857'};">${escapeHtml(formatCurrency(o.remaining))}</td>
        </tr>
      `
      )
      .join('');

    const html = `
      ${buildHeaderHtml(company.name, companyMeta, 'التقرير المالي الشامل', doc.periodLabel, logoDataUrl)}
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px;">
        ${kpiBox('إجمالي المبيعات', formatCurrency(totalRev), '#0f172a')}
        ${kpiBox('المحصّل', formatCurrency(totalCollected), '#047857')}
        ${kpiBox('المتبقي لدى العملاء', formatCurrency(totalRem), '#be123c')}
        ${kpiBox('صافي الربح (بعد المصروفات)', formatCurrency(netProfit), netProfit >= 0 ? '#047857' : '#be123c')}
      </div>
      <div style="font-size:12px;font-weight:800;margin-bottom:8px;color:#0f172a;">تفصيل الطلبات النشطة (${activeOrders.length}) — إجمالي المصروفات: ${formatCurrency(totalExp)}</div>
      <table style="width:100%;border-collapse:collapse;direction:rtl;">
        <thead>
          <tr>
            <th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:7px 8px;font-size:10px;text-align:right;">رقم الطلب</th>
            <th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:7px 8px;font-size:10px;text-align:right;">العميل</th>
            <th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:7px 8px;font-size:10px;text-align:right;">القسم</th>
            <th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:7px 8px;font-size:10px;text-align:right;">الحالة</th>
            <th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:7px 8px;font-size:10px;text-align:right;">الإجمالي</th>
            <th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:7px 8px;font-size:10px;text-align:right;">المدفوع</th>
            <th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:7px 8px;font-size:10px;text-align:right;">المتبقي</th>
          </tr>
        </thead>
        <tbody>${ordersRows}</tbody>
      </table>
      <div style="margin-top:14px;font-size:10px;color:#64748b;text-align:center;border-top:1px solid #e2e8f0;padding-top:8px;">
        تاريخ الإصدار: ${todayISO()} · ${escapeHtml(company.invoiceFooter || '')}
      </div>
    `;
    return { html, widthPx: 1060, orientation: 'l' };
  }

  // Invoice or Delivery Order
  const order = doc.order;
  const isDO = doc.type === 'delivery_order';
  const docTitle = isDO ? 'أمر تسليم رسمي' : 'فاتورة طلب رسمية';
  const docNum = isDO ? order.deliveryOrderNumber || order.orderNumber : order.orderNumber;
  const courier = order.courierId ? state.couriers.find((c) => c.id === order.courierId) : null;
  const thumb = order.finalDesignImageUrl || order.designImageUrl || '';
  const thumbHtml =
    thumb && thumb.startsWith('data:image/')
      ? `<img src="${thumb}" alt="design" style="width:52px;height:52px;border-radius:6px;object-fit:cover;border:1px solid #cbd5e1;flex-shrink:0;" />`
      : '';

  const priceHeaders = !hidePrices
    ? `<th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:9px;font-size:11px;">سعر الوحدة</th><th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:9px;font-size:11px;">الإجمالي</th>`
    : '';
  const priceCells = !hidePrices
    ? `<td style="border:1px solid #cbd5e1;padding:10px;text-align:center;font-size:11px;">${escapeHtml(formatCurrency(order.unitPrice))}</td><td style="border:1px solid #cbd5e1;padding:10px;text-align:center;font-size:11px;font-weight:800;">${escapeHtml(formatCurrency(order.subtotal))}</td>`
    : '';

  const totalsHtml = !hidePrices
    ? `
      <div style="display:flex;justify-content:flex-end;margin:16px 0 22px;">
        <div style="width:280px;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;font-size:11px;">
          <div style="display:flex;justify-content:space-between;padding:8px 12px;border-bottom:1px solid #e2e8f0;"><span>المجموع الفرعي</span><strong>${escapeHtml(formatCurrency(order.subtotal))}</strong></div>
          ${order.discount > 0 ? `<div style="display:flex;justify-content:space-between;padding:8px 12px;border-bottom:1px solid #e2e8f0;"><span>الخصم</span><strong>-${escapeHtml(formatCurrency(order.discount))}</strong></div>` : ''}
          <div style="display:flex;justify-content:space-between;padding:8px 12px;border-bottom:1px solid #e2e8f0;"><span>الشحن والتوصيل</span><strong>${escapeHtml(formatCurrency(order.shippingFee))}</strong></div>
          <div style="display:flex;justify-content:space-between;padding:9px 12px;background:#f1f5f9;font-size:13px;font-weight:900;"><span>الإجمالي النهائي</span><span>${escapeHtml(formatCurrency(order.total))}</span></div>
          <div style="display:flex;justify-content:space-between;padding:8px 12px;border-top:1px solid #e2e8f0;color:#047857;font-weight:700;"><span>المدفوع / العربون</span><span>${escapeHtml(formatCurrency(order.deposit))}</span></div>
          <div style="display:flex;justify-content:space-between;padding:8px 12px;border-top:1px solid #e2e8f0;font-weight:900;color:${order.remaining > 0 ? '#be123c' : '#047857'};"><span>المتبقي</span><span>${order.remaining > 0 ? escapeHtml(formatCurrency(order.remaining)) : 'خالص ومقفول'}</span></div>
        </div>
      </div>
    `
    : '';

  const html = `
    ${buildHeaderHtml(company.name, companyMeta, docTitle, `${docNum} · ${order.createdAt} ${order.createdTime}`, logoDataUrl)}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px;font-size:11px;">
      <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;line-height:1.8;">
        <div style="font-weight:800;border-bottom:1px solid #e2e8f0;padding-bottom:4px;margin-bottom:6px;color:#0f172a;">بيانات العميل</div>
        <div><strong>الاسم:</strong> ${escapeHtml(order.customerName)}</div>
        <div><strong>الهاتف:</strong> ${escapeHtml(order.customerPhone)}</div>
        <div><strong>العنوان:</strong> ${escapeHtml(order.shippingAddress || order.customerAddress || '—')}</div>
      </div>
      <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;line-height:1.8;">
        <div style="font-weight:800;border-bottom:1px solid #e2e8f0;padding-bottom:4px;margin-bottom:6px;color:#0f172a;">تفاصيل الطلب والتسليم</div>
        <div><strong>رقم الطلب:</strong> ${escapeHtml(order.orderNumber)}</div>
        <div><strong>طريقة التسليم:</strong> ${escapeHtml(order.shippingMethod)}${courier ? ` (${escapeHtml(courier.name)})` : ''}</div>
        <div><strong>موعد التسليم:</strong> ${escapeHtml(order.deliveryDate)} الساعة ${escapeHtml(order.deliveryTime)}</div>
        <div><strong>الحالة:</strong> ${escapeHtml(order.status)}</div>
      </div>
    </div>
    <table style="width:100%;border-collapse:collapse;margin-bottom:14px;direction:rtl;">
      <thead>
        <tr>
          <th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:9px;text-align:right;font-size:11px;">الصنف والمواصفات</th>
          <th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:9px;font-size:11px;">المقاس</th>
          <th style="border:1px solid #cbd5e1;background:#0f172a;color:#fff;padding:9px;font-size:11px;">الكمية</th>
          ${priceHeaders}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="border:1px solid #cbd5e1;padding:10px;font-size:11px;">
            <div style="display:flex;align-items:center;gap:10px;">
              ${thumbHtml}
              <div>
                <div style="font-weight:800;">${escapeHtml(order.itemTitle)}</div>
                <div style="font-size:10px;color:#475569;margin-top:3px;">${escapeHtml([order.material, order.finish, order.pressName ? `مطبعة: ${order.pressName}` : ''].filter(Boolean).join(' · '))}</div>
              </div>
            </div>
          </td>
          <td style="border:1px solid #cbd5e1;padding:10px;text-align:center;font-size:11px;">${escapeHtml(order.size || '—')}</td>
          <td style="border:1px solid #cbd5e1;padding:10px;text-align:center;font-size:11px;font-weight:700;">${escapeHtml(order.qty)}</td>
          ${priceCells}
        </tr>
      </tbody>
    </table>
    ${totalsHtml}
    ${
      order.designNotes || order.deliveryNotes
        ? `<div style="border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:10px 12px;font-size:11px;margin-bottom:20px;">
            ${order.designNotes ? `<div><strong>ملاحظات التصميم:</strong> ${escapeHtml(order.designNotes)}</div>` : ''}
            ${order.deliveryNotes ? `<div style="margin-top:4px;"><strong>ملاحظات التسليم:</strong> ${escapeHtml(order.deliveryNotes)}</div>` : ''}
          </div>`
        : ''
    }
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;text-align:center;font-size:11px;margin-top:42px;">
      <div style="border-top:1px solid #94a3b8;padding-top:8px;font-weight:700;">توقيع المستلم / العميل</div>
      <div style="border-top:1px solid #94a3b8;padding-top:8px;font-weight:700;">المندوب / التسليم</div>
      <div style="border-top:1px solid #94a3b8;padding-top:8px;font-weight:700;">الحسابات / الإدارة</div>
    </div>
    <div style="margin-top:26px;font-size:10px;color:#64748b;text-align:center;border-top:1px solid #e2e8f0;padding-top:8px;">
      ${escapeHtml(company.invoiceFooter || '')}
    </div>
  `;
  return { html, widthPx: 794, orientation: 'p' };
}

let cachedLogoDataUrl: string | null | undefined;
async function getLogoDataUrl(): Promise<string | null> {
  if (cachedLogoDataUrl !== undefined) return cachedLogoDataUrl;
  try {
    const res = await fetch('/app-logo.jpg');
    if (!res.ok) throw new Error('logo fetch failed');
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('read failed'));
      reader.readAsDataURL(blob);
    });
    cachedLogoDataUrl = dataUrl;
    return dataUrl;
  } catch {
    cachedLogoDataUrl = null;
    return null;
  }
}

export async function downloadDocumentAsPdf(
  doc: PrintDocument,
  state: AppState,
  hidePrices: boolean
): Promise<void> {
  const logoDataUrl = await getLogoDataUrl();
  const { html, widthPx, orientation } = buildDocumentHtml(doc, state, hidePrices, logoDataUrl);

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.width = `${widthPx}px`;
  host.style.background = '#ffffff';
  host.style.color = '#0f172a';
  host.style.fontFamily = "'Cairo', sans-serif";
  host.style.direction = 'rtl';
  host.style.padding = '28px 32px';
  host.style.boxSizing = 'border-box';
  host.style.zIndex = '-1';
  host.innerHTML = html;
  document.body.appendChild(host);

  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    await new Promise((r) => setTimeout(r, 80));

    const dataUrl = await toPng(host, {
      cacheBust: false,
      pixelRatio: 2,
      backgroundColor: '#ffffff',
      width: widthPx,
      height: host.scrollHeight,
    });

    const img = new Image();
    img.src = dataUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('تعذر تحميل صورة الصفحة للتحويل إلى PDF'));
    });

    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const margin = 6;
    const contentW = pageW - margin * 2;
    const contentH = pageH - margin * 2;
    const renderedH = (img.height * contentW) / img.width;

    let remainingH = renderedH;
    let positionY = margin;
    pdf.addImage(dataUrl, 'PNG', margin, positionY, contentW, renderedH, undefined, 'FAST');
    remainingH -= contentH;

    while (remainingH > 1) {
      positionY = margin - (renderedH - remainingH);
      pdf.addPage();
      pdf.addImage(dataUrl, 'PNG', margin, positionY, contentW, renderedH, undefined, 'FAST');
      remainingH -= contentH;
    }

    pdf.save(buildSafeFilename(doc));
  } finally {
    document.body.removeChild(host);
  }
}
