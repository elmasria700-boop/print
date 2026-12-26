import { DEFAULT_PRINTER_SETTINGS, PAPER_SIZES, PRINTER_SETTINGS_KEY } from '../constants';
import type { PaperOrientation, PaperSize, PrinterSettings } from '../types';

const STYLE_TAG_ID = 'dynamic-print-page-style';
const VALID_SIZES: PaperSize[] = ['A4', 'A5', 'A6', '80mm', '58mm', 'Letter', 'custom'];
const VALID_ORIENTATIONS: PaperOrientation[] = ['portrait', 'landscape'];

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

export function sanitizePrinterSettings(input: unknown): PrinterSettings {
  const obj = (input && typeof input === 'object' ? input : {}) as Partial<PrinterSettings>;
  const paperSize = VALID_SIZES.includes(obj.paperSize as PaperSize)
    ? (obj.paperSize as PaperSize)
    : DEFAULT_PRINTER_SETTINGS.paperSize;
  const orientation = VALID_ORIENTATIONS.includes(obj.orientation as PaperOrientation)
    ? (obj.orientation as PaperOrientation)
    : DEFAULT_PRINTER_SETTINGS.orientation;

  const printerName =
    typeof obj.printerName === 'string' && obj.printerName.trim()
      ? obj.printerName.trim().slice(0, 80)
      : DEFAULT_PRINTER_SETTINGS.printerName;

  const rawMargin = Number(obj.marginMm);
  const marginMm = Number.isFinite(rawMargin)
    ? Math.min(30, Math.max(0, Math.round(rawMargin * 10) / 10))
    : DEFAULT_PRINTER_SETTINGS.marginMm;

  return {
    printerName,
    paperSize,
    customWidthMm: clampInt(obj.customWidthMm, DEFAULT_PRINTER_SETTINGS.customWidthMm, 40, 500),
    customHeightMm: clampInt(obj.customHeightMm, DEFAULT_PRINTER_SETTINGS.customHeightMm, 40, 1000),
    orientation,
    marginMm,
    scalePercent: clampInt(obj.scalePercent, DEFAULT_PRINTER_SETTINGS.scalePercent, 50, 150),
    copies: clampInt(obj.copies, DEFAULT_PRINTER_SETTINGS.copies, 1, 10),
    directPrint: typeof obj.directPrint === 'boolean' ? obj.directPrint : DEFAULT_PRINTER_SETTINGS.directPrint,
    showLogo: typeof obj.showLogo === 'boolean' ? obj.showLogo : DEFAULT_PRINTER_SETTINGS.showLogo,
    showHeader: typeof obj.showHeader === 'boolean' ? obj.showHeader : DEFAULT_PRINTER_SETTINGS.showHeader,
    showFooter: typeof obj.showFooter === 'boolean' ? obj.showFooter : DEFAULT_PRINTER_SETTINGS.showFooter,
    showSignatures: typeof obj.showSignatures === 'boolean' ? obj.showSignatures : DEFAULT_PRINTER_SETTINGS.showSignatures,
    autoThermalOnReceipt:
      typeof obj.autoThermalOnReceipt === 'boolean'
        ? obj.autoThermalOnReceipt
        : DEFAULT_PRINTER_SETTINGS.autoThermalOnReceipt,
  };
}

export function describePaperSize(settings: PrinterSettings) {
  const s = sanitizePrinterSettings(settings);
  const meta = PAPER_SIZES[s.paperSize];
  if (meta.isThermal) {
    return {
      widthMm: meta.widthMm,
      heightMm: meta.heightMm,
      isThermal: true,
      cssSize: `${meta.widthMm}mm auto`,
      label: `${meta.shortLabel} حراري (${meta.widthMm} مم)`,
      shortLabel: meta.shortLabel,
      effectiveOrientation: 'portrait' as PaperOrientation,
    };
  }
  const baseW = s.paperSize === 'custom' ? s.customWidthMm : meta.widthMm;
  const baseH = s.paperSize === 'custom' ? s.customHeightMm : meta.heightMm;
  const widthMm = s.orientation === 'landscape' ? Math.max(baseW, baseH) : Math.min(baseW, baseH);
  const heightMm = s.orientation === 'landscape' ? Math.min(baseW, baseH) : Math.max(baseW, baseH);
  const cssSize = s.paperSize === 'custom' ? `${widthMm}mm ${heightMm}mm` : `${s.paperSize} ${s.orientation}`;
  const oriLabel = s.orientation === 'landscape' ? 'أفقي' : 'عمودي';
  return {
    widthMm,
    heightMm,
    isThermal: false,
    cssSize,
    label:
      s.paperSize === 'custom'
        ? `مخصص ${widthMm}×${heightMm} مم · ${oriLabel}`
        : `${meta.shortLabel} (${widthMm}×${heightMm} مم) · ${oriLabel}`,
    shortLabel: meta.shortLabel,
    effectiveOrientation: s.orientation,
  };
}

export function buildDynamicPrintCss(settings: PrinterSettings): string {
  const s = sanitizePrinterSettings(settings);
  const desc = describePaperSize(s);
  const margin = desc.isThermal ? Math.min(s.marginMm, 4) : s.marginMm;
  const scale = s.scalePercent / 100;
  const widthRule = desc.isThermal
    ? `width: ${desc.widthMm}mm !important; max-width: 100% !important; margin: 0 auto !important;`
    : `width: 100% !important; max-width: none !important; margin: 0 !important;`;
  const zoomRule = s.scalePercent === 100 ? '' : `zoom: ${scale};`;

  return `
@media print {
  @page {
    size: ${desc.cssSize};
    margin: ${margin}mm;
  }
  #print-root {
    ${widthRule}
    ${zoomRule}
  }
  .print-sheet-page {
    box-sizing: border-box;
    width: 100%;
    page-break-after: always;
    break-after: page;
  }
  .print-sheet-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
}`.trim();
}

export function loadPrinterSettings(): PrinterSettings {
  try {
    const raw = window.localStorage.getItem(PRINTER_SETTINGS_KEY);
    return raw ? sanitizePrinterSettings(JSON.parse(raw)) : { ...DEFAULT_PRINTER_SETTINGS };
  } catch {
    return { ...DEFAULT_PRINTER_SETTINGS };
  }
}

export function savePrinterSettings(settings: PrinterSettings): PrinterSettings {
  const clean = sanitizePrinterSettings(settings);
  try {
    window.localStorage.setItem(PRINTER_SETTINGS_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
  applyPrintPageStyle(clean);
  return clean;
}

export function applyPrintPageStyle(settings: PrinterSettings): void {
  if (typeof document === 'undefined' || !document.head) return;
  let tag = document.getElementById(STYLE_TAG_ID) as HTMLStyleElement | null;
  if (!tag) {
    tag = document.createElement('style');
    tag.id = STYLE_TAG_ID;
    document.head.appendChild(tag);
  }
  tag.textContent = buildDynamicPrintCss(settings);
}

export function getEffectivePrintSettings(
  settings: PrinterSettings,
  docType: 'invoice' | 'delivery_order' | 'report' | 'table'
): PrinterSettings {
  const clean = sanitizePrinterSettings(settings);
  if (
    clean.autoThermalOnReceipt &&
    (docType === 'invoice' || docType === 'delivery_order') &&
    !describePaperSize(clean).isThermal
  ) {
    return { ...clean, paperSize: '80mm', orientation: 'portrait', marginMm: Math.min(clean.marginMm, 2) };
  }
  return clean;
}
