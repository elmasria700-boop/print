import React, { useEffect, useState } from 'react';
import {
  ORDER_CATEGORIES,
  ORDER_CHANNELS,
  PAYMENT_METHODS,
  SHIPPING_ZONES,
} from '../constants';
import { formatCurrency, generateOrderNumber, nowTimeHHMM, todayISO } from '../lib/format';
import type {
  Courier,
  CustomOrderField,
  Customer,
  Order,
  OrderCategory,
  OrderChannel,
  PaymentMethod,
  ProductItem,
  ShippingMethod,
} from '../types';
import { CostCalculatorPanel } from './CostCalculatorPanel';
import { ImagePickerField } from './ui/ImagePicker';
import { Modal, btnPrimary, btnSecondary, inputCls, labelCls } from './ui/Primitives';

export interface OrderDraft {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  category: OrderCategory;
  orderChannel: OrderChannel;
  itemTitle: string;
  material: string;
  finish: string;
  size: string;
  qty: number;
  unitPrice: number;
  discount: number;
  deposit: number;
  shippingMethod: ShippingMethod;
  shippingZone: string;
  shippingFee: number;
  shippingAddress: string;
  courierId: string;
  paymentMethod: PaymentMethod;
  deliveryDate: string;
  deliveryTime: string;
  designNotes: string;
  pressName: string;
  designImageUrl: string;
  finalDesignImageUrl: string;
  paymentProofUrl: string;
  paymentReference: string;
  saveAsDesignDraft: boolean;
  customFields: Record<string, string>;
}

export function OrderFormModal({
  open,
  editingOrder,
  prefill,
  nextOrderSeq,
  customers,
  couriers,
  products,
  customOrderFields = [],
  canViewFinance = true,
  onSave,
  onClose,
}: {
  open: boolean;
  editingOrder: Order | null;
  prefill?: Partial<OrderDraft> | null;
  nextOrderSeq: number;
  customers: Customer[];
  couriers: Courier[];
  products: ProductItem[];
  customOrderFields?: CustomOrderField[];
  canViewFinance?: boolean;
  onSave: (draft: OrderDraft, editingId: string | null) => void;
  onClose: () => void;
}) {
  const makeInitial = (): OrderDraft => {
    if (editingOrder) {
      return {
        customerName: editingOrder.customerName,
        customerPhone: editingOrder.customerPhone,
        customerAddress: editingOrder.customerAddress,
        category: editingOrder.category,
        orderChannel: editingOrder.orderChannel || 'من المقر',
        itemTitle: editingOrder.itemTitle,
        material: editingOrder.material,
        finish: editingOrder.finish,
        size: editingOrder.size,
        qty: editingOrder.qty,
        unitPrice: editingOrder.unitPrice,
        discount: editingOrder.discount,
        deposit: editingOrder.deposit,
        shippingMethod: editingOrder.shippingMethod,
        shippingZone: editingOrder.shippingZone || SHIPPING_ZONES[0].name,
        shippingFee: editingOrder.shippingFee,
        shippingAddress: editingOrder.shippingAddress || editingOrder.customerAddress,
        courierId: editingOrder.courierId || '',
        paymentMethod: editingOrder.paymentMethod || 'نقدي',
        deliveryDate: editingOrder.deliveryDate,
        deliveryTime: editingOrder.deliveryTime,
        designNotes: editingOrder.designNotes || '',
        pressName: editingOrder.pressName || '',
        designImageUrl: editingOrder.designImageUrl || '',
        finalDesignImageUrl: editingOrder.finalDesignImageUrl || '',
        paymentProofUrl: editingOrder.paymentProofUrl || '',
        paymentReference: editingOrder.paymentReference || '',
        saveAsDesignDraft: editingOrder.invoiceStage === 'design_draft',
        customFields: editingOrder.customFields || {},
      };
    }
    return {
      customerName: prefill?.customerName || '',
      customerPhone: prefill?.customerPhone || '',
      customerAddress: prefill?.customerAddress || '',
      category: prefill?.category || 'كروت',
      orderChannel: prefill?.orderChannel || 'من المقر',
      itemTitle: prefill?.itemTitle || '',
      material: prefill?.material || '',
      finish: prefill?.finish || '',
      size: prefill?.size || '',
      qty: prefill?.qty || 1,
      unitPrice: prefill?.unitPrice || 0,
      discount: prefill?.discount || 0,
      deposit: prefill?.deposit || 0,
      shippingMethod: prefill?.shippingMethod || 'استلام من المقر',
      shippingZone: prefill?.shippingZone || SHIPPING_ZONES[0].name,
      shippingFee: prefill?.shippingFee || 0,
      shippingAddress: prefill?.shippingAddress || prefill?.customerAddress || '',
      courierId: prefill?.courierId || '',
      paymentMethod: prefill?.paymentMethod || 'نقدي',
      deliveryDate: prefill?.deliveryDate || todayISO(),
      deliveryTime: prefill?.deliveryTime || nowTimeHHMM(),
      designNotes: prefill?.designNotes || '',
      pressName: prefill?.pressName || '',
      designImageUrl: prefill?.designImageUrl || '',
      finalDesignImageUrl: prefill?.finalDesignImageUrl || '',
      paymentProofUrl: prefill?.paymentProofUrl || '',
      paymentReference: prefill?.paymentReference || '',
      saveAsDesignDraft: !canViewFinance,
      customFields: prefill?.customFields || {},
    };
  };

  const [form, setForm] = useState<OrderDraft>(makeInitial);

  useEffect(() => {
    if (open) setForm(makeInitial());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingOrder?.id, prefill]);

  const subtotal = Math.round(form.qty * form.unitPrice * 100) / 100;
  const total = Math.max(0, Math.round((subtotal - form.discount + form.shippingFee) * 100) / 100);
  const remaining = Math.max(0, Math.round((total - form.deposit) * 100) / 100);

  const applyProduct = (productId: string) => {
    const p = products.find((x) => x.id === productId);
    if (!p) return;
    setForm((prev) => ({
      ...prev,
      category: p.category,
      itemTitle: p.name,
      unitPrice: p.unitPrice,
      material: p.defaultMaterial,
      finish: p.defaultFinish,
      size: p.sizes[0] || prev.size,
      designImageUrl: prev.designImageUrl || p.imageUrl || '',
    }));
  };

  const applyCustomer = (customerId: string) => {
    const c = customers.find((x) => x.id === customerId);
    if (!c) return;
    setForm((prev) => ({
      ...prev,
      customerName: c.name,
      customerPhone: c.phone,
      customerAddress: c.address,
      shippingAddress: prev.shippingAddress || c.address,
    }));
  };

  const handleShippingMethod = (method: ShippingMethod) => {
    if (method === 'استلام من المقر') {
      setForm((prev) => ({ ...prev, shippingMethod: method, shippingFee: 0, courierId: '' }));
    } else {
      const z = SHIPPING_ZONES.find((x) => x.name === form.shippingZone) || SHIPPING_ZONES[0];
      setForm((prev) => ({
        ...prev,
        shippingMethod: method,
        shippingZone: z.name,
        shippingFee: prev.shippingFee > 0 ? prev.shippingFee : z.defaultFee,
      }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.itemTitle.trim()) return;
    onSave(form, editingOrder ? editingOrder.id : null);
    onClose();
  };

  return (
    <Modal
      open={open}
      title={editingOrder ? `تعديل الطلب ${editingOrder.orderNumber}` : 'تسجيل طلب جديد'}
      subtitle={
        editingOrder
          ? 'تحديث بيانات الطلب والأسعار والتسليم'
          : `الرقم التسلسلي المقترح: ${generateOrderNumber(form.category, nextOrderSeq)}`
      }
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {!editingOrder && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div>
              <label className={labelCls}>اختيار عميل مسجل (اختياري)</label>
              <select
                className={inputCls}
                defaultValue=""
                onChange={(e) => applyCustomer(e.target.value)}
              >
                <option value="">— عميل جديد —</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>تعبئة سريعة من كتالوج المنتجات</label>
              <select
                className={inputCls}
                defaultValue=""
                onChange={(e) => applyProduct(e.target.value)}
              >
                <option value="">— اختر منتجاً جاهزاً —</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {canViewFinance ? `${p.name} — ${formatCurrency(p.unitPrice)}` : p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>اسم العميل *</label>
            <input
              required
              className={inputCls}
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              placeholder="مثال: أحمد سمير"
            />
          </div>
          <div>
            <label className={labelCls}>رقم الهاتف *</label>
            <input
              required
              className={inputCls}
              value={form.customerPhone}
              onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
              placeholder="01012345678"
              dir="ltr"
            />
          </div>
          <div>
            <label className={labelCls}>قناة استلام الطلب</label>
            <select
              className={inputCls}
              value={form.orderChannel}
              onChange={(e) => setForm({ ...form, orderChannel: e.target.value as OrderChannel })}
            >
              {ORDER_CHANNELS.map((ch) => (
                <option key={ch} value={ch}>{ch}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>القسم</label>
            <select
              className={inputCls}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as OrderCategory })}
            >
              {ORDER_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>اسم الصنف / الطلب *</label>
            <input
              required
              className={inputCls}
              value={form.itemTitle}
              onChange={(e) => setForm({ ...form, itemTitle: e.target.value })}
              placeholder="مثال: كارت فرح ليزر مذهب"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className={labelCls}>المقاس</label>
            <input
              className={inputCls}
              value={form.size}
              onChange={(e) => setForm({ ...form, size: e.target.value })}
              placeholder="17×24 سم"
            />
          </div>
          <div>
            <label className={labelCls}>الخامة</label>
            <input
              className={inputCls}
              value={form.material}
              onChange={(e) => setForm({ ...form, material: e.target.value })}
              placeholder="كوشيه 350 جم"
            />
          </div>
          <div>
            <label className={labelCls}>التشطيب / التقفيل</label>
            <input
              className={inputCls}
              value={form.finish}
              onChange={(e) => setForm({ ...form, finish: e.target.value })}
              placeholder="سلوفان مط"
            />
          </div>
          <div>
            <label className={labelCls}>المطبعة الخارجية (اختياري)</label>
            <input
              className={inputCls}
              value={form.pressName}
              onChange={(e) => setForm({ ...form, pressName: e.target.value })}
              placeholder="مطبعة النيل"
            />
          </div>
        </div>

        <CostCalculatorPanel
          sizeStr={form.size}
          qty={form.qty}
          material={form.material}
          finish={form.finish}
          category={form.category}
          canViewFinance={canViewFinance}
          onApplyUnitPrice={(unitPrice) => setForm((prev) => ({ ...prev, unitPrice }))}
        />

        <div className={`grid ${canViewFinance ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-1 sm:grid-cols-2'} gap-3`}>
          <div>
            <label className={labelCls}>الكمية</label>
            <input
              type="number"
              min={1}
              step="any"
              className={`${inputCls} font-mono`}
              value={form.qty}
              onChange={(e) => setForm({ ...form, qty: Math.max(1, Number(e.target.value) || 1) })}
            />
          </div>
          {canViewFinance ? (
            <>
              <div>
                <label className={labelCls}>سعر الوحدة (ج.م)</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  className={`${inputCls} font-mono`}
                  value={form.unitPrice}
                  onChange={(e) => setForm({ ...form, unitPrice: Math.max(0, Number(e.target.value) || 0) })}
                />
              </div>
              <div>
                <label className={labelCls}>الخصم (ج.م)</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  className={`${inputCls} font-mono`}
                  value={form.discount}
                  onChange={(e) => setForm({ ...form, discount: Math.max(0, Number(e.target.value) || 0) })}
                />
              </div>
              <div>
                <label className={labelCls}>العربون / المدفوع</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  className={`${inputCls} font-mono`}
                  value={form.deposit}
                  onChange={(e) => setForm({ ...form, deposit: Math.max(0, Number(e.target.value) || 0) })}
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className={labelCls}>طريقة الدفع</label>
                <select
                  className={inputCls}
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as PaymentMethod })}
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>{pm}</option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <div className="flex items-end">
              <div className="w-full rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                أنت تقوم الآن بإعداد <strong>النصف الأول من الفاتورة</strong> (المواصفات والتصميم). عند الحفظ يصل إشعار للمحاسب/المدير لإضافة الأسعار وإصدار الفاتورة.
              </div>
            </div>
          )}
        </div>

        {canViewFinance && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                إثبات الدفع / التحويل ({form.paymentMethod})
              </div>
              <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.saveAsDesignDraft}
                  onChange={(e) => setForm({ ...form, saveAsDesignDraft: e.target.checked })}
                  className="accent-amber-600"
                />
                <span>حفظ كمسودة نصف فاتورة (بانتظار التسعير)</span>
              </label>
            </div>
            {(form.paymentMethod === 'إنستا باي' ||
              form.paymentMethod === 'فودافون كاش' ||
              form.paymentMethod === 'تحويل بنكي' ||
              form.paymentProofUrl) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>رقم عملية التحويل / المرجع</label>
                  <input
                    className={`${inputCls} font-mono text-xs`}
                    value={form.paymentReference}
                    onChange={(e) => setForm({ ...form, paymentReference: e.target.value })}
                    placeholder="مثال: IP-893204 أو رقم المحفظة"
                    dir="ltr"
                  />
                </div>
                <ImagePickerField
                  label="صورة إيصال التحويل (إنستا باي / فودافون كاش)"
                  value={form.paymentProofUrl}
                  onChange={(url) => setForm({ ...form, paymentProofUrl: url })}
                  hint="تُحفظ مضغوطة داخل الفاتورة للمراجعة المالية"
                />
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
          <div>
            <label className={labelCls}>طريقة التسليم</label>
            <select
              className={inputCls}
              value={form.shippingMethod}
              onChange={(e) => handleShippingMethod(e.target.value as ShippingMethod)}
            >
              <option value="استلام من المقر">استلام من المقر</option>
              <option value="توصيل داخلي">توصيل داخلي</option>
              <option value="شحن محافظات">شحن محافظات</option>
            </select>
          </div>

          {form.shippingMethod !== 'استلام من المقر' && (
            <>
              <div>
                <label className={labelCls}>منطقة الشحن</label>
                <select
                  className={inputCls}
                  value={form.shippingZone}
                  onChange={(e) => {
                    const zone = SHIPPING_ZONES.find((z) => z.name === e.target.value);
                    setForm({
                      ...form,
                      shippingZone: e.target.value,
                      shippingFee: zone ? zone.defaultFee : form.shippingFee,
                    });
                  }}
                >
                  {SHIPPING_ZONES.map((z) => (
                    <option key={z.name} value={z.name}>
                      {canViewFinance ? `${z.name} (${z.defaultFee} ج.م)` : z.name}
                    </option>
                  ))}
                </select>
              </div>
              {canViewFinance && (
                <div>
                  <label className={labelCls}>رسوم الشحن (ج.م)</label>
                  <input
                    type="number"
                    min={0}
                    className={`${inputCls} font-mono`}
                    value={form.shippingFee}
                    onChange={(e) => setForm({ ...form, shippingFee: Math.max(0, Number(e.target.value) || 0) })}
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className={labelCls}>عنوان التوصيل</label>
                <input
                  className={inputCls}
                  value={form.shippingAddress}
                  onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })}
                  placeholder="المدينة - الشارع - علامة مميزة"
                />
              </div>
              <div>
                <label className={labelCls}>المندوب المكلف</label>
                <select
                  className={inputCls}
                  value={form.courierId}
                  onChange={(e) => setForm({ ...form, courierId: e.target.value })}
                >
                  <option value="">— غير محدد —</option>
                  {couriers.filter((c) => c.active).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>تاريخ التسليم</label>
            <input
              type="date"
              className={inputCls}
              value={form.deliveryDate}
              onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>وقت التسليم</label>
            <input
              type="time"
              className={inputCls}
              value={form.deliveryTime}
              onChange={(e) => setForm({ ...form, deliveryTime: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>عنوان العميل (ملف العميل)</label>
            <input
              className={inputCls}
              value={form.customerAddress}
              onChange={(e) => setForm({ ...form, customerAddress: e.target.value })}
              placeholder="المنصورة - ..."
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>ملاحظات التصميم والتنفيذ</label>
          <textarea
            rows={2}
            className={inputCls}
            value={form.designNotes}
            onChange={(e) => setForm({ ...form, designNotes: e.target.value })}
            placeholder="أي ملاحظات خاصة بالألوان أو الخطوط أو التغليف..."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-xl border border-sky-200 dark:border-sky-900/50 bg-sky-50/40 dark:bg-sky-950/20">
          <ImagePickerField
            label="صورة / أيقونة التصميم المرجعية"
            value={form.designImageUrl}
            onChange={(url) => setForm({ ...form, designImageUrl: url })}
            hint="تظهر على الفاتورة وفي قائمة الطلبات لتسهيل تمييز الطلب"
          />
          <ImagePickerField
            label="صورة التصميم النهائي (تُطلب عند الإرسال للطباعة)"
            value={form.finalDesignImageUrl}
            onChange={(url) => setForm({ ...form, finalDesignImageUrl: url })}
            hint="إلزامية قبل نقل الطلب إلى مرحلة الطباعة"
          />
        </div>

        {customOrderFields.length > 0 && (
          <div className="p-3 rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 space-y-2.5">
            <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
              حقول إضافية مخصصة
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {customOrderFields.map((field) => {
                const value = form.customFields[field.id] || '';
                const setVal = (v: string) =>
                  setForm((prev) => ({
                    ...prev,
                    customFields: { ...prev.customFields, [field.id]: v },
                  }));
                return (
                  <div key={field.id}>
                    <label className={labelCls}>
                      {field.label} {field.required ? '*' : ''}
                    </label>
                    {field.type === 'select' ? (
                      <select
                        required={field.required}
                        className={inputCls}
                        value={value}
                        onChange={(e) => setVal(e.target.value)}
                      >
                        <option value="">— اختر —</option>
                        {(field.options || []).map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                        required={field.required}
                        className={inputCls}
                        value={value}
                        onChange={(e) => setVal(e.target.value)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-900 text-white px-4 py-3">
          {canViewFinance ? (
            <div className="flex flex-wrap items-center gap-5 text-xs">
              <div>
                <span className="text-slate-400">المجموع الفرعي: </span>
                <strong className="tabular-nums">{formatCurrency(subtotal)}</strong>
              </div>
              <div>
                <span className="text-slate-400">الإجمالي النهائي: </span>
                <strong className="text-amber-400 text-sm tabular-nums">{formatCurrency(total)}</strong>
              </div>
              <div>
                <span className="text-slate-400">المتبقي: </span>
                <strong className={`tabular-nums ${remaining > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {formatCurrency(remaining)}
                </strong>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-300">
              الكمية: <strong className="tabular-nums text-white">{form.qty}</strong> · بدون إظهار بيانات مالية
            </div>
          )}

          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className={btnSecondary}>
              إلغاء
            </button>
            <button type="submit" className={btnPrimary}>
              {editingOrder ? 'حفظ التعديلات' : 'حفظ الطلب'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
