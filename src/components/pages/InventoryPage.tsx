import React, { useState } from 'react';
import { AlertTriangle, FileSpreadsheet, FileText, Minus, Plus, Trash2 } from 'lucide-react';
import { ORDER_CATEGORIES } from '../../constants';
import { exportInventoryToExcel } from '../../lib/export';
import { formatCurrency } from '../../lib/format';
import type { InventoryItem, OrderCategory, PrintDocument, ProductItem } from '../../types';
import { Modal, btnPrimary, btnSecondary, inputCls, labelCls } from '../ui/Primitives';
import { ImageLightbox, ImagePickerField } from '../ui/ImagePicker';

export function InventoryPage({
  inventory,
  products,
  onSaveInventoryItem,
  onAdjustStock,
  onDeleteInventoryItem,
  onSaveProduct,
  onDeleteProduct,
  onPrintTable,
}: {
  inventory: InventoryItem[];
  products: ProductItem[];
  onSaveInventoryItem: (data: {
    name: string;
    type: string;
    unit: string;
    initialQty: number;
    min: number;
    details: string;
    imageUrl?: string;
  }) => void;
  onAdjustStock: (id: string, delta: number) => void;
  onDeleteInventoryItem: (item: InventoryItem) => void;
  onSaveProduct: (data: {
    name: string;
    category: OrderCategory;
    unitPrice: number;
    sizes: string[];
    defaultMaterial: string;
    defaultFinish: string;
    notes: string;
    imageUrl?: string;
  }) => void;
  onDeleteProduct: (p: ProductItem) => void;
  onPrintTable: (doc: PrintDocument) => void;
}) {
  const [tab, setTab] = useState<'materials' | 'catalog'>('materials');
  const [invModal, setInvModal] = useState(false);
  const [prodModal, setProdModal] = useState(false);
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);

  // Inv form
  const [invName, setInvName] = useState('');
  const [invType, setInvType] = useState('ورق طباعة');
  const [invUnit, setInvUnit] = useState('رزمة');
  const [invQty, setInvQty] = useState('10');
  const [invMin, setInvMin] = useState('5');
  const [invDetails, setInvDetails] = useState('');
  const [invImage, setInvImage] = useState('');

  // Prod form
  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState<OrderCategory>('كروت');
  const [pPrice, setPPrice] = useState('');
  const [pSizes, setPSizes] = useState('');
  const [pMat, setPMat] = useState('');
  const [pFinish, setPFinish] = useState('');
  const [pNotes, setPNotes] = useState('');
  const [pImage, setPImage] = useState('');

  const submitInv = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invName.trim()) return;
    onSaveInventoryItem({
      name: invName.trim(),
      type: invType.trim(),
      unit: invUnit.trim(),
      initialQty: Math.max(0, Number(invQty) || 0),
      min: Math.max(0, Number(invMin) || 0),
      details: invDetails.trim(),
      imageUrl: invImage || undefined,
    });
    setInvModal(false);
    setInvName('');
    setInvDetails('');
    setInvImage('');
  };

  const submitProd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    onSaveProduct({
      name: pName.trim(),
      category: pCat,
      unitPrice: Math.max(0, Number(pPrice) || 0),
      sizes: pSizes.split(',').map((s) => s.trim()).filter(Boolean),
      defaultMaterial: pMat.trim(),
      defaultFinish: pFinish.trim(),
      notes: pNotes.trim(),
      imageUrl: pImage || undefined,
    });
    setProdModal(false);
    setPName('');
    setPPrice('');
    setPSizes('');
    setPMat('');
    setPFinish('');
    setPNotes('');
    setPImage('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-[#f1f5f9]">
            المخزون والمنتجات
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94a3b8] mt-0.5">
            متابعة أرصدة الخامات والأحبار + كتالوج المنتجات والأسعار الجاهزة
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#162032] border border-transparent dark:border-[#1e293b]">
            <button
              type="button"
              onClick={() => setTab('materials')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                tab === 'materials'
                  ? 'bg-white dark:bg-[#0b0f17] text-slate-900 dark:text-[#f59e0b] shadow-sm'
                  : 'text-slate-600 dark:text-[#94a3b8]'
              }`}
            >
              الخامات ({inventory.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('catalog')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                tab === 'catalog'
                  ? 'bg-white dark:bg-[#0b0f17] text-slate-900 dark:text-[#f59e0b] shadow-sm'
                  : 'text-slate-600 dark:text-[#94a3b8]'
              }`}
            >
              كتالوج المنتجات ({products.length})
            </button>
          </div>
          <button type="button" onClick={() => exportInventoryToExcel(inventory, products)} className={btnSecondary}>
            <FileSpreadsheet className="w-4 h-4 text-[#10b981]" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={() =>
              tab === 'materials'
                ? onPrintTable({
                    type: 'table',
                    title: 'تقرير المخزون والخامات',
                    subtitle: `${inventory.length} صنف`,
                    headers: ['الخامة', 'النوع', 'الوحدة', 'الابتدائي', 'المستخدم', 'المتبقي', 'حد الطلب'],
                    rows: inventory.map((i) => [
                      i.name,
                      i.type,
                      i.unit,
                      String(i.initialQty),
                      String(i.usedQty),
                      String(i.remaining),
                      String(i.min),
                    ]),
                  })
                : onPrintTable({
                    type: 'table',
                    title: 'كتالوج المنتجات',
                    subtitle: `${products.length} منتج`,
                    headers: ['المنتج', 'القسم', 'سعر الوحدة', 'المقاسات', 'الخامة الافتراضية'],
                    rows: products.map((p) => [
                      p.name,
                      p.category,
                      formatCurrency(p.unitPrice),
                      p.sizes.join(' / '),
                      p.defaultMaterial,
                    ]),
                  })
            }
            className={btnSecondary}
          >
            <FileText className="w-4 h-4 text-[#f59e0b]" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={() => (tab === 'materials' ? setInvModal(true) : setProdModal(true))}
            className={btnPrimary}
          >
            <Plus className="w-4 h-4" />
            <span>{tab === 'materials' ? 'إضافة خامة' : 'إضافة منتج'}</span>
          </button>
        </div>
      </div>

      {tab === 'materials' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {inventory.map((item) => {
            const low = item.remaining <= item.min;
            return (
              <div
                key={item.id}
                className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        onClick={() => setLightbox({ src: item.imageUrl!, title: item.name })}
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 cursor-zoom-in"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500">{item.type} · تحديث {item.updatedAt}</div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5 truncate">{item.name}</h3>
                      {item.details && <p className="text-xs text-slate-500 mt-0.5">{item.details}</p>}
                    </div>
                  </div>
                  {low && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400 shrink-0">
                      <AlertTriangle className="w-3.5 h-3.5" /> منخفض
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    المتبقي:{' '}
                    <strong className={`text-base tabular-nums ${low ? 'text-rose-600' : 'text-emerald-700 dark:text-emerald-400'}`}>
                      {item.remaining} {item.unit}
                    </strong>{' '}
                    <span className="text-slate-400">(الحد الأدنى: {item.min})</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onAdjustStock(item.id, -1)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      title="صرف 1"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustStock(item.id, 1)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      title="إضافة 1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustStock(item.id, 5)}
                      className="px-2 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      +5
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteInventoryItem(item)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <div
              key={p.id}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3"
            >
              <div>
                {p.imageUrl && (
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    onClick={() => setLightbox({ src: p.imageUrl!, title: p.name })}
                    className="w-full h-32 rounded-lg object-cover border border-slate-200 dark:border-slate-700 mb-3 cursor-zoom-in"
                  />
                )}
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{p.category}</span>
                  <strong className="text-sm text-amber-700 dark:text-amber-400 tabular-nums">
                    {formatCurrency(p.unitPrice)}
                  </strong>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">{p.name}</h3>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  {[p.defaultMaterial, p.defaultFinish].filter(Boolean).join(' · ')}
                </div>
                {p.sizes.length > 0 && (
                  <div className="text-[11px] text-slate-500 mt-1.5">المقاسات: {p.sizes.join('، ')}</div>
                )}
              </div>
              <div className="flex justify-end border-t border-slate-100 dark:border-slate-800 pt-2">
                <button
                  type="button"
                  onClick={() => onDeleteProduct(p)}
                  className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  حذف من الكتالوج
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Material Modal */}
      <Modal open={invModal} title="إضافة خامة جديدة" onClose={() => setInvModal(false)} maxWidthClass="max-w-md">
        <form onSubmit={submitInv} className="space-y-3">
          <div>
            <label className={labelCls}>اسم الخامة *</label>
            <input required className={inputCls} value={invName} onChange={(e) => setInvName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>النوع</label>
              <input className={inputCls} value={invType} onChange={(e) => setInvType(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>الوحدة</label>
              <input className={inputCls} value={invUnit} onChange={(e) => setInvUnit(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>الكمية الحالية</label>
              <input type="number" min={0} className={`${inputCls} font-mono`} value={invQty} onChange={(e) => setInvQty(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>الحد الأدنى للتنبيه</label>
              <input type="number" min={0} className={`${inputCls} font-mono`} value={invMin} onChange={(e) => setInvMin(e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelCls}>التفاصيل والمورد</label>
            <input className={inputCls} value={invDetails} onChange={(e) => setInvDetails(e.target.value)} />
          </div>
          <ImagePickerField
            label="صورة الخامة / المنتج"
            value={invImage}
            onChange={setInvImage}
            compact
            onPreview={(src, title) => setLightbox({ src, title })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setInvModal(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ الخامة</button>
          </div>
        </form>
      </Modal>

      {/* Add Product Modal */}
      <Modal open={prodModal} title="إضافة منتج إلى الكتالوج" onClose={() => setProdModal(false)} maxWidthClass="max-w-md">
        <form onSubmit={submitProd} className="space-y-3">
          <div>
            <label className={labelCls}>اسم المنتج *</label>
            <input required className={inputCls} value={pName} onChange={(e) => setPName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>القسم</label>
              <select className={inputCls} value={pCat} onChange={(e) => setPCat(e.target.value as OrderCategory)}>
                {ORDER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>سعر الوحدة (ج.م) *</label>
              <input required type="number" min={0} step="any" className={`${inputCls} font-mono`} value={pPrice} onChange={(e) => setPPrice(e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelCls}>المقاسات (مفصولة بفاصلة)</label>
            <input className={inputCls} value={pSizes} onChange={(e) => setPSizes(e.target.value)} placeholder="15×20 سم, 17×24 سم" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>الخامة الافتراضية</label>
              <input className={inputCls} value={pMat} onChange={(e) => setPMat(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>التشطيب الافتراضي</label>
              <input className={inputCls} value={pFinish} onChange={(e) => setPFinish(e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelCls}>ملاحظات</label>
            <input className={inputCls} value={pNotes} onChange={(e) => setPNotes(e.target.value)} />
          </div>
          <ImagePickerField
            label="صورة المنتج"
            value={pImage}
            onChange={setPImage}
            compact
            onPreview={(src, title) => setLightbox({ src, title })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setProdModal(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ المنتج</button>
          </div>
        </form>
      </Modal>
      <ImageLightbox
        src={lightbox?.src || null}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
