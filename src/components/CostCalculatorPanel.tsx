import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, ChevronDown, ChevronUp, Droplets, Layers, Sparkles } from 'lucide-react';
import { formatCurrency } from '../lib/format';
import { inputCls, labelCls } from './ui/Primitives';

interface ParsedSize {
  widthCm: number;
  heightCm: number;
  label: string;
}

const SHEET_PRESETS = [
  { id: '70x100', label: 'فرخ 70×100 سم', w: 70, h: 100, defaultPrice: 12 },
  { id: '66x88', label: 'فرخ 66×88 سم', w: 66, h: 88, defaultPrice: 10.5 },
  { id: '50x70', label: 'نصف فرخ 50×70 سم', w: 50, h: 70, defaultPrice: 6.5 },
  { id: '35x50', label: 'ربع فرخ 35×50 سم', w: 35, h: 50, defaultPrice: 3.5 },
  { id: '33x48', label: 'ديجيتال SRA3 (33×48 سم)', w: 33, h: 48, defaultPrice: 3 },
  { id: 'roll', label: 'رول / بانر وفينيل (بالمتر المربع)', w: 0, h: 0, defaultPrice: 65 },
] as const;

const FINISHING_OPTIONS = [
  { id: 'lam_matte', label: 'سلوفان مط', unit: 'فرخ', defaultRate: 3.5, match: /مط|matte/i },
  { id: 'lam_gloss', label: 'سلوفان لامع', unit: 'فرخ', defaultRate: 3, match: /لامع|gloss/i },
  { id: 'spot_uv', label: 'سبوت UV', unit: 'فرخ', defaultRate: 4.5, match: /uv|سبوت/i },
  { id: 'foil', label: 'بصمة / فويل ذهبي', unit: 'ألف قطعة', defaultRate: 180, match: /بصم|فويل|ذهب|ليزر/i },
  { id: 'diecut', label: 'تكسير / ريجة', unit: 'فرخ', defaultRate: 2.2, match: /ريج|تكسير|فورم/i },
  { id: 'bind', label: 'تجميع / تدبيس / بشر', unit: 'قطعة', defaultRate: 1.5, match: /تدبيس|بشر|سلك|تجليد|غلاف/i },
  { id: 'cut', label: 'قص وتجهيز نهائي', unit: 'ثابت', defaultRate: 60, match: /قص|تجهيز/i },
] as const;

function parseSizeToCm(raw: string): ParsedSize | null {
  const s = (raw || '').trim().toUpperCase().replace(/[×xX*]/g, 'x');
  if (!s) return null;

  const isoMap: Record<string, [number, number]> = {
    A0: [84.1, 118.9],
    A1: [59.4, 84.1],
    A2: [42, 59.4],
    A3: [29.7, 42],
    A4: [21, 29.7],
    A5: [14.8, 21],
    A6: [10.5, 14.8],
    A7: [7.4, 10.5],
    DL: [9.9, 21],
    B5: [17.6, 25],
    SRA3: [32, 45],
  };
  for (const key of Object.keys(isoMap)) {
    if (s.includes(key)) {
      const [w, h] = isoMap[key];
      return { widthCm: w, heightCm: h, label: `${w}×${h} سم (${key})` };
    }
  }

  const m = s.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)/);
  if (m) {
    let w = parseFloat(m[1]);
    let h = parseFloat(m[2]);
    if (w > 0 && h > 0) {
      const isMeter = /متر|METER|M\b/.test(s) && w <= 20 && h <= 20;
      if (isMeter) {
        w *= 100;
        h *= 100;
      }
      return { widthCm: w, heightCm: h, label: `${w}×${h} سم` };
    }
  }
  return null;
}

export function CostCalculatorPanel({
  sizeStr,
  qty,
  material,
  finish,
  category,
  canViewFinance,
  onApplyUnitPrice,
}: {
  sizeStr: string;
  qty: number;
  material: string;
  finish: string;
  category: string;
  canViewFinance: boolean;
  onApplyUnitPrice: (unitPrice: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [sheetId, setSheetId] = useState<string>(() =>
    /بانر|فينيل|فلكس|لوحات|استاند/.test(category) ? 'roll' : '70x100'
  );
  const [manualW, setManualW] = useState<number>(17);
  const [manualH, setManualH] = useState<number>(24);
  const [wastePct, setWastePct] = useState<number>(8);
  const [paperPrice, setPaperPrice] = useState<number>(12);
  const [printMode, setPrintMode] = useState<'digital' | 'offset' | 'large'>(() =>
    /بانر|فينيل|فلكس|لوحات/.test(category) ? 'large' : qty >= 500 ? 'offset' : 'digital'
  );
  const [sides, setSides] = useState<1 | 2>(2);
  const [colorMode, setColorMode] = useState<'cmyk' | 'mono'>('cmyk');
  const [inkCoveragePct, setInkCoveragePct] = useState<number>(35);
  const [plateAcidPrice, setPlateAcidPrice] = useState<number>(140); // plate + developer acid per color
  const [inkPerLiterPrice, setInkPerLiterPrice] = useState<number>(480);
  const [digitalClickPrice, setDigitalClickPrice] = useState<number>(2.5);
  const [marginPct, setMarginPct] = useState<number>(35);

  const [selectedFinishes, setSelectedFinishes] = useState<Record<string, boolean>>({});
  const [finishRates, setFinishRates] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    FINISHING_OPTIONS.forEach((f) => {
      init[f.id] = f.defaultRate;
    });
    return init;
  });

  // Auto-sync parsed size when sizeStr changes
  useEffect(() => {
    const parsed = parseSizeToCm(sizeStr);
    if (parsed) {
      setManualW(parsed.widthCm);
      setManualH(parsed.heightCm);
    }
  }, [sizeStr]);

  // Auto-pick preset by category
  useEffect(() => {
    if (/بانر|فينيل|فلكس|لوحات/.test(category)) {
      setSheetId('roll');
      setPrintMode('large');
      setPaperPrice(65);
    } else if (/كروت/.test(category) && !sizeStr) {
      setManualW(9);
      setManualH(5.5);
    }
  }, [category, sizeStr]);

  // Auto-detect finishing toggles from text
  useEffect(() => {
    if (!finish.trim()) return;
    setSelectedFinishes((prev) => {
      const next = { ...prev };
      FINISHING_OPTIONS.forEach((opt) => {
        if (opt.match.test(finish)) next[opt.id] = true;
      });
      return next;
    });
  }, [finish]);

  const calc = useMemo(() => {
    const safeQty = Math.max(1, Number(qty) || 1);
    const w = Math.max(1, Number(manualW) || 1);
    const h = Math.max(1, Number(manualH) || 1);
    const preset = SHEET_PRESETS.find((s) => s.id === sheetId) || SHEET_PRESETS[0];
    const isRoll = preset.id === 'roll';
    const pieceAreaSqM = (w * h) / 10_000;
    const totalAreaSqM = pieceAreaSqM * safeQty * (1 + Math.max(0, wastePct) / 100);

    // Imposition calculation (subtract 2cm gripper/trim margins)
    let perSheet = 1;
    let netSheets = safeQty;
    let totalSheets = safeQty;
    let orientationLabel = 'مباشر';

    if (!isRoll) {
      const usableW = Math.max(1, preset.w - 2);
      const usableH = Math.max(1, preset.h - 2);
      const fitNormal = Math.floor(usableW / w) * Math.floor(usableH / h);
      const fitRotated = Math.floor(usableW / h) * Math.floor(usableH / w);
      perSheet = Math.max(1, Math.max(fitNormal, fitRotated));
      orientationLabel = fitRotated > fitNormal ? 'بالعرض (موفّر أكثر)' : 'بالطول';
      netSheets = Math.ceil(safeQty / perSheet);
      const wasteSheets = Math.ceil(netSheets * (Math.max(0, wastePct) / 100));
      totalSheets = netSheets + wasteSheets;
    }

    // 1. Paper / Material Cost
    const paperCost = isRoll ? totalAreaSqM * paperPrice : totalSheets * paperPrice;

    // 2. Ink, Acids & Plates Consumption + Cost
    const colorFactor = colorMode === 'cmyk' ? 1 : 0.35;
    // Approx 0.009 L (9 ml) ink per m² at 100% coverage for offset/large format, scaled by coverage %
    const inkLiters =
      totalAreaSqM * sides * (Math.max(5, Math.min(100, inkCoveragePct)) / 100) * 0.009 * colorFactor;
    const inkMl = Math.round(inkLiters * 1000 * 10) / 10;

    // Offset plates + developer acid estimation (1 L developer acid per ~10 plates)
    const platesCount = printMode === 'offset' ? (colorMode === 'cmyk' ? 4 : 1) * sides : 0;
    const acidLiters = printMode === 'offset' ? Math.max(0.25, Math.round((platesCount * 0.12 + totalSheets / 4000) * 100) / 100) : 0;

    let inkAndAcidCost = 0;
    if (printMode === 'offset') {
      inkAndAcidCost = platesCount * plateAcidPrice + inkLiters * inkPerLiterPrice + acidLiters * 85;
    } else if (printMode === 'digital') {
      const clickBase = colorMode === 'cmyk' ? digitalClickPrice : digitalClickPrice * 0.4;
      inkAndAcidCost = totalSheets * sides * clickBase;
    } else {
      inkAndAcidCost = inkLiters * inkPerLiterPrice + totalAreaSqM * 18;
    }

    // 3. Finishing Cost
    let finishingCost = 0;
    const finishBreakdown: { label: string; cost: number }[] = [];
    FINISHING_OPTIONS.forEach((opt) => {
      if (!selectedFinishes[opt.id]) return;
      const rate = Math.max(0, Number(finishRates[opt.id]) || 0);
      let cost = 0;
      if (opt.unit === 'فرخ') cost = (isRoll ? totalAreaSqM : totalSheets) * rate;
      else if (opt.unit === 'ألف قطعة') cost = (safeQty / 1000) * rate;
      else if (opt.unit === 'قطعة') cost = safeQty * rate;
      else cost = rate;
      finishingCost += cost;
      finishBreakdown.push({ label: opt.label, cost });
    });

    const totalCost = Math.round((paperCost + inkAndAcidCost + finishingCost) * 100) / 100;
    const unitCost = Math.round((totalCost / safeQty) * 100) / 100;
    const suggestedUnitPrice =
      Math.round(unitCost * (1 + Math.max(0, marginPct) / 100) * 100) / 100;
    const suggestedTotal = Math.round(suggestedUnitPrice * safeQty * 100) / 100;
    const estimatedProfit = Math.round((suggestedTotal - totalCost) * 100) / 100;

    return {
      isRoll,
      perSheet,
      orientationLabel,
      netSheets,
      totalSheets,
      totalAreaSqM: Math.round(totalAreaSqM * 100) / 100,
      inkMl,
      platesCount,
      acidLiters,
      paperCost: Math.round(paperCost * 100) / 100,
      inkAndAcidCost: Math.round(inkAndAcidCost * 100) / 100,
      finishingCost: Math.round(finishingCost * 100) / 100,
      finishBreakdown,
      totalCost,
      unitCost,
      suggestedUnitPrice,
      suggestedTotal,
      estimatedProfit,
    };
  }, [
    sheetId,
    manualW,
    manualH,
    qty,
    wastePct,
    paperPrice,
    printMode,
    sides,
    colorMode,
    inkCoveragePct,
    plateAcidPrice,
    inkPerLiterPrice,
    digitalClickPrice,
    marginPct,
    selectedFinishes,
    finishRates,
  ]);

  const toggleFinish = (id: string) => {
    setSelectedFinishes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="rounded-xl border border-amber-300/70 dark:border-[#f59e0b]/35 bg-amber-50/40 dark:bg-[#f59e0b]/[0.05] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-right cursor-pointer hover:bg-amber-100/50 dark:hover:bg-[#f59e0b]/10 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#f59e0b]/20 text-amber-800 dark:text-[#f59e0b] flex items-center justify-center shrink-0">
            <Calculator className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 dark:text-[#f1f5f9]">
              حاسبة التكاليف الذكية (الورق + الأحماض والأحبار + التشطيبات)
            </div>
            <div className="text-[11px] text-slate-600 dark:text-[#94a3b8] truncate">
              {calc.isRoll
                ? `${calc.totalAreaSqM} م² · حبر ${calc.inkMl} مل`
                : `${calc.totalSheets} فرخ (${calc.perSheet} قطعة/فرخ) · حبر ${calc.inkMl} مل`}
              {canViewFinance ? ` · التكلفة المتوقعة: ${formatCurrency(calc.totalCost)}` : ''}
            </div>
          </div>
        </div>
        <span className="text-amber-700 dark:text-[#f59e0b] shrink-0">
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-2 border-t border-amber-200/70 dark:border-[#f59e0b]/20 space-y-4">
          {/* Row 1: Size, Sheet, Print Mode */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>مقاس الفرخ / الخامة</label>
              <select
                className={inputCls}
                value={sheetId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSheetId(id);
                  const found = SHEET_PRESETS.find((s) => s.id === id);
                  if (found) setPaperPrice(found.defaultPrice);
                }}
              >
                {SHEET_PRESETS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>العرض (سم)</label>
              <input
                type="number"
                min={1}
                step="any"
                className={`${inputCls} font-mono`}
                value={manualW}
                onChange={(e) => setManualW(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
            <div>
              <label className={labelCls}>الارتفاع (سم)</label>
              <input
                type="number"
                min={1}
                step="any"
                className={`${inputCls} font-mono`}
                value={manualH}
                onChange={(e) => setManualH(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
            <div>
              <label className={labelCls}>نسبة الهالك (%)</label>
              <input
                type="number"
                min={0}
                max={60}
                className={`${inputCls} font-mono`}
                value={wastePct}
                onChange={(e) => setWastePct(Math.max(0, Math.min(60, Number(e.target.value) || 0)))}
              />
            </div>
          </div>

          {/* Row 2: Print Mode, Sides, Colors, Coverage */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>نوع الطباعة</label>
              <select
                className={inputCls}
                value={printMode}
                onChange={(e) => setPrintMode(e.target.value as 'digital' | 'offset' | 'large')}
              >
                <option value="digital">ديجيتال / ليزر</option>
                <option value="offset">أوفست (زنكات وأحماض)</option>
                <option value="large">لارج فورمات (بانر/فينيل)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>الأوجه</label>
              <select
                className={inputCls}
                value={sides}
                onChange={(e) => setSides(Number(e.target.value) === 1 ? 1 : 2)}
              >
                <option value={1}>وجه واحد</option>
                <option value={2}>وجهين</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>الألوان</label>
              <select
                className={inputCls}
                value={colorMode}
                onChange={(e) => setColorMode(e.target.value as 'cmyk' | 'mono')}
              >
                <option value="cmyk">ألوان كاملة (CMYK)</option>
                <option value="mono">لون واحد / أبيض وأسود</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>كثافة التغطية ({inkCoveragePct}%)</label>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={inkCoveragePct}
                onChange={(e) => setInkCoveragePct(Number(e.target.value))}
                className="w-full accent-[#f59e0b] mt-2"
              />
            </div>
          </div>

          {/* Pricing Inputs — Finance Roles ONLY */}
          {canViewFinance && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div>
                <label className={labelCls}>
                  {calc.isRoll ? 'سعر المتر المربع (ج.م)' : 'سعر الفرخ (ج.م)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  className={`${inputCls} font-mono`}
                  value={paperPrice}
                  onChange={(e) => setPaperPrice(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              {printMode === 'offset' ? (
                <>
                  <div>
                    <label className={labelCls}>زنك + حمض / لون (ج.م)</label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      className={`${inputCls} font-mono`}
                      value={plateAcidPrice}
                      onChange={(e) => setPlateAcidPrice(Math.max(0, Number(e.target.value) || 0))}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>سعر لتر الحبر (ج.م)</label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      className={`${inputCls} font-mono`}
                      value={inkPerLiterPrice}
                      onChange={(e) => setInkPerLiterPrice(Math.max(0, Number(e.target.value) || 0))}
                    />
                  </div>
                </>
              ) : printMode === 'digital' ? (
                <div>
                  <label className={labelCls}>تكلفة الطبع / وجه (ج.م)</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    className={`${inputCls} font-mono`}
                    value={digitalClickPrice}
                    onChange={(e) => setDigitalClickPrice(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
              ) : (
                <div>
                  <label className={labelCls}>سعر لتر الحبر (ج.م)</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    className={`${inputCls} font-mono`}
                    value={inkPerLiterPrice}
                    onChange={(e) => setInkPerLiterPrice(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
              )}
              <div>
                <label className={labelCls}>هامش الربح المستهدف (%)</label>
                <input
                  type="number"
                  min={0}
                  max={300}
                  className={`${inputCls} font-mono`}
                  value={marginPct}
                  onChange={(e) => setMarginPct(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
            </div>
          )}

          {/* Finishing options */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold text-slate-700 dark:text-[#94a3b8] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#f59e0b]" />
              <span>التشطيبات والتقفيل {material ? `(${material})` : ''}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {FINISHING_OPTIONS.map((opt) => {
                const checked = !!selectedFinishes[opt.id];
                return (
                  <div
                    key={opt.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                      checked
                        ? 'bg-white dark:bg-[#162032] border-[#f59e0b]/60'
                        : 'bg-white/60 dark:bg-[#0b0f17]/60 border-slate-200 dark:border-[#1e293b]'
                    }`}
                  >
                    <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFinish(opt.id)}
                        className="accent-[#f59e0b]"
                      />
                      <span className="truncate font-semibold text-slate-800 dark:text-[#f1f5f9]">
                        {opt.label}
                      </span>
                    </label>
                    {canViewFinance && checked && (
                      <input
                        type="number"
                        min={0}
                        step="any"
                        className="w-16 px-1.5 py-1 rounded border border-slate-300 dark:border-[#1e293b] bg-white dark:bg-[#0b0f17] font-mono text-[11px] text-center"
                        value={finishRates[opt.id] ?? opt.defaultRate}
                        onChange={(e) =>
                          setFinishRates((prev) => ({
                            ...prev,
                            [opt.id]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        title={`سعر لكل ${opt.unit}`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Consumption Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] p-2.5">
              <div className="text-[10px] text-slate-500 dark:text-[#94a3b8]">الورق / الخامة</div>
              <div className="font-mono font-bold text-slate-900 dark:text-[#f1f5f9] mt-0.5">
                {calc.isRoll ? `${calc.totalAreaSqM} م²` : `${calc.totalSheets} فرخ`}
              </div>
              <div className="text-[10px] text-slate-400">
                {calc.isRoll ? 'شامل الهالك' : `${calc.perSheet} قطعة/فرخ · ${calc.orientationLabel}`}
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] p-2.5">
              <div className="text-[10px] text-slate-500 dark:text-[#94a3b8] flex items-center gap-1">
                <Droplets className="w-3 h-3 text-sky-500" />
                <span>الأحبار والأحماض</span>
              </div>
              <div className="font-mono font-bold text-slate-900 dark:text-[#f1f5f9] mt-0.5">
                {calc.inkMl} مل حبر
              </div>
              <div className="text-[10px] text-slate-400">
                {printMode === 'offset'
                  ? `${calc.platesCount} زنك · ${calc.acidLiters} لتر حمض`
                  : `${sides === 2 ? 'وجهين' : 'وجه واحد'} · ${colorMode === 'cmyk' ? 'ألوان' : 'لون واحد'}`}
              </div>
            </div>

            {canViewFinance && (
              <>
                <div className="rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] p-2.5">
                  <div className="text-[10px] text-slate-500 dark:text-[#94a3b8]">إجمالي التكلفة</div>
                  <div className="font-mono font-black text-rose-600 dark:text-[#f43f5e] mt-0.5">
                    {formatCurrency(calc.totalCost)}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    ورق {calc.paperCost} + حبر/حمض {calc.inkAndAcidCost} + تشطيب {calc.finishingCost}
                  </div>
                </div>
                <div className="rounded-lg bg-emerald-50 dark:bg-[#10b981]/10 border border-emerald-200 dark:border-[#10b981]/30 p-2.5">
                  <div className="text-[10px] text-emerald-700 dark:text-[#10b981]">السعر المقترح للوحدة</div>
                  <div className="font-mono font-black text-emerald-700 dark:text-[#10b981] mt-0.5">
                    {formatCurrency(calc.suggestedUnitPrice)}
                  </div>
                  <div className="text-[10px] text-emerald-700/80 dark:text-[#10b981]/80">
                    الربح: {formatCurrency(calc.estimatedProfit)}
                  </div>
                </div>
              </>
            )}
          </div>

          {canViewFinance && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="text-[11px] text-slate-600 dark:text-[#94a3b8]">
                إجمالي البيع المقترح للكمية ({qty}):{' '}
                <strong className="font-mono text-slate-900 dark:text-[#f1f5f9]">
                  {formatCurrency(calc.suggestedTotal)}
                </strong>
              </div>
              <button
                type="button"
                onClick={() => onApplyUnitPrice(calc.suggestedUnitPrice)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f59e0b] hover:bg-[#d97706] text-slate-950 text-xs font-bold cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>تطبيق السعر المقترح على الطلب</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
