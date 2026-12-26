import React, { useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Edit3,
  MessageCircle,
  Printer,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react';
import {
  ACCOUNT_CLOSING_ROLES,
  ALL_STATUSES,
  PAYMENT_METHODS,
  STATUS_META,
  USER_ROLES,
  WORKFLOW_STATUSES,
} from '../constants';
import { formatCurrency } from '../lib/format';
import type {
  Courier,
  Order,
  OrderAlertConfig,
  OrderStatus,
  PaymentMethod,
  StaffDirectoryEntry,
  UserAccount,
  UserRole,
} from '../types';
import { ImageLightbox, ImagePickerField } from './ui/ImagePicker';
import { Modal, StatusText, btnPrimary, btnSecondary, inputCls, labelCls } from './ui/Primitives';

export function OrderDetailsModal({
  order,
  couriers,
  activeUser,
  isAdmin = false,
  canViewFinance = true,
  staffDirectory = [],
  onSaveAlertConfig,
  onUpdateOrderImages,
  onIssueSecondHalf,
  onClose,
  onEdit,
  onChangeStatus,
  onAssignCourier,
  onAddPayment,
  onIssueDeliveryOrder,
  onCloseAccount,
  onMoveToCredit,
  onPrint,
  onWhatsApp,
  onDelete,
}: {
  order: Order | null;
  couriers: Courier[];
  activeUser: UserAccount;
  isAdmin?: boolean;
  canViewFinance?: boolean;
  staffDirectory?: StaffDirectoryEntry[];
  onSaveAlertConfig?: (orderId: string, config: OrderAlertConfig | null) => void;
  onUpdateOrderImages?: (orderId: string, patch: { designImageUrl?: string; finalDesignImageUrl?: string; paymentProofUrl?: string }) => void;
  onIssueSecondHalf?: (orderId: string, payload: {
    unitPrice: number;
    discount: number;
    shippingFee: number;
    deposit: number;
    paymentMethod: PaymentMethod;
    paymentReference: string;
    paymentProofUrl: string;
  }) => void;
  onClose: () => void;
  onEdit: (order: Order) => void;
  onChangeStatus: (orderId: string, status: OrderStatus, note?: string) => void;
  onAssignCourier: (orderId: string, courierId: string) => void;
  onAddPayment: (
    orderId: string,
    amount: number,
    addToTreasury: boolean,
    meta?: { paymentMethod?: PaymentMethod; paymentReference?: string; paymentProofUrl?: string }
  ) => void;
  onIssueDeliveryOrder: (orderId: string) => void;
  onCloseAccount: (orderId: string, addRemainingToTreasury: boolean) => void;
  onMoveToCredit: (orderId: string) => void;
  onPrint: (type: 'invoice' | 'delivery_order', order: Order) => void;
  onWhatsApp: (order: Order) => void;
  onDelete: (order: Order) => void;
}) {
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('نقدي');
  const [payRef, setPayRef] = useState('');
  const [payProof, setPayProof] = useState('');
  const [addToTreasury, setAddToTreasury] = useState(true);
  const [note, setNote] = useState('');
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);

  // Second half pricing state
  const [pUnit, setPUnit] = useState('');
  const [pDisc, setPDisc] = useState('');
  const [pShip, setPShip] = useState('');
  const [pDep, setPDep] = useState('');
  const [pMethod, setPMethod] = useState<PaymentMethod>('نقدي');
  const [pRef, setPRef] = useState('');
  const [pProof, setPProof] = useState('');

  const [alertEnabled, setAlertEnabled] = useState<boolean>(!!order?.alertConfig?.enabled);
  const [alertStage, setAlertStage] = useState<OrderStatus | 'ANY'>(order?.alertConfig?.onStage || 'بانتظار الحسابات');
  const [alertRole, setAlertRole] = useState<UserRole | 'ALL'>(order?.alertConfig?.targetRole || 'مدير عام');
  const [alertUser, setAlertUser] = useState<string>(order?.alertConfig?.targetUserId || 'ALL');
  const [alertMsg, setAlertMsg] = useState<string>(
    order?.alertConfig?.message || 'وصلت هذه الفاتورة إلى الخطوة التالية وتحتاج إلى متابعة'
  );

  React.useEffect(() => {
    setAlertEnabled(!!order?.alertConfig?.enabled);
    setAlertStage(order?.alertConfig?.onStage || 'بانتظار الحسابات');
    setAlertRole(order?.alertConfig?.targetRole || 'مدير عام');
    setAlertUser(order?.alertConfig?.targetUserId || 'ALL');
    setAlertMsg(
      order?.alertConfig?.message || 'وصلت هذه الفاتورة إلى الخطوة التالية وتحتاج إلى متابعة'
    );
    if (order) {
      setPUnit(String(order.unitPrice || ''));
      setPDisc(String(order.discount || 0));
      setPShip(String(order.shippingFee || 0));
      setPDep(String(order.deposit || 0));
      setPMethod(order.paymentMethod || 'نقدي');
      setPRef(order.paymentReference || '');
      setPProof(order.paymentProofUrl || '');
      setPayMethod(order.paymentMethod || 'نقدي');
      setPayRef('');
      setPayProof('');
    }
  }, [order?.id, order?.alertConfig]);

  if (!order) return null;

  const canCloseAccount = ACCOUNT_CLOSING_ROLES.includes(activeUser.role);
  const currentStep = STATUS_META[order.status]?.stepIndex ?? -1;
  const nextStatus =
    currentStep >= 0 && currentStep < WORKFLOW_STATUSES.length - 1
      ? WORKFLOW_STATUSES[currentStep + 1]
      : null;

  const handlePay = () => {
    const val = Number(payAmount);
    if (!Number.isFinite(val) || val <= 0) return;
    onAddPayment(order.id, val, addToTreasury, {
      paymentMethod: payMethod,
      paymentReference: payRef.trim() || undefined,
      paymentProofUrl: payProof || undefined,
    });
    setPayAmount('');
    setPayRef('');
    setPayProof('');
  };

  return (
    <Modal
      open={!!order}
      title={`تفاصيل الطلب ${order.orderNumber}`}
      subtitle={`${order.customerName} · ${order.category} · أنشئ بواسطة ${order.createdBy}`}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Status pipeline bar */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">الحالة الحالية:</span>
              <StatusText status={order.status} />
            </div>
            {order.deliveryOrderNumber && (
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                أمر تسليم: {order.deliveryOrderNumber}
              </span>
            )}
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
            {WORKFLOW_STATUSES.map((st, idx) => {
              const reached = currentStep >= idx && order.status !== 'ملغى';
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onChangeStatus(order.id, st, note || undefined)}
                  className={`px-1.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors text-center cursor-pointer truncate ${
                    reached
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-amber-500'
                  }`}
                >
                  {STATUS_META[st].short}
                </button>
              );
            })}
          </div>
          {order.invoiceStage === 'design_draft' && (
            <div className="mt-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-300 font-semibold">
              هذه الفاتورة في مرحلة <strong>النصف الأول (تصميم ومواصفات)</strong> وبانتظار إضافة الأسعار وإصدار الفاتورة من المحاسب أو المدير العام.
            </div>
          )}
        </div>

        {/* Second half pricing & invoice issuance (finance only) */}
        {canViewFinance && order.invoiceStage === 'design_draft' && onIssueSecondHalf && (
          <div className="rounded-xl border-2 border-emerald-400/70 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-3">
            <div className="text-sm font-extrabold text-emerald-800 dark:text-emerald-300">
              النصف الثاني: إضافة الأسعار وإصدار الفاتورة الرسمية
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className={labelCls}>سعر الوحدة (ج.م) *</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  className={`${inputCls} font-mono`}
                  value={pUnit}
                  onChange={(e) => setPUnit(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>الخصم</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  className={`${inputCls} font-mono`}
                  value={pDisc}
                  onChange={(e) => setPDisc(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>رسوم الشحن</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  className={`${inputCls} font-mono`}
                  value={pShip}
                  onChange={(e) => setPShip(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>العربون / المدفوع</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  className={`${inputCls} font-mono`}
                  value={pDep}
                  onChange={(e) => setPDep(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className={labelCls}>طريقة الدفع</label>
                <select
                  className={inputCls}
                  value={pMethod}
                  onChange={(e) => setPMethod(e.target.value as PaymentMethod)}
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>{pm}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>رقم المرجع (إنستا باي / فودافون كاش)</label>
                <input
                  className={`${inputCls} font-mono`}
                  value={pRef}
                  onChange={(e) => setPRef(e.target.value)}
                  placeholder="اختياري..."
                  dir="ltr"
                />
              </div>
            </div>
            {(pMethod === 'إنستا باي' || pMethod === 'فودافون كاش' || pMethod === 'تحويل بنكي' || pProof) && (
              <ImagePickerField
                label="صورة إيصال التحويل"
                value={pProof}
                onChange={setPProof}
                compact
                onPreview={(src, title) => setLightbox({ src, title })}
              />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-200 dark:border-emerald-900/60">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                الإجمالي بعد التسعير:{' '}
                <span className="text-emerald-700 dark:text-emerald-400">
                  {formatCurrency(
                    Math.max(
                      0,
                      order.qty * (Number(pUnit) || 0) - (Number(pDisc) || 0) + (Number(pShip) || 0)
                    )
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onIssueSecondHalf(order.id, {
                    unitPrice: Math.max(0, Number(pUnit) || 0),
                    discount: Math.max(0, Number(pDisc) || 0),
                    shippingFee: Math.max(0, Number(pShip) || 0),
                    deposit: Math.max(0, Number(pDep) || 0),
                    paymentMethod: pMethod,
                    paymentReference: pRef.trim(),
                    paymentProofUrl: pProof,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>اعتماد الأسعار وإصدار الفاتورة</span>
              </button>
            </div>
          </div>
        )}

        {/* Images Section: Design Icon, Final Design (required before print), Payment Proof */}
        <div className={`grid grid-cols-1 ${canViewFinance ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-3.5`}>
          <ImagePickerField
            label="أيقونة / مرجع التصميم"
            value={order.designImageUrl || ''}
            compact
            onChange={(url) => onUpdateOrderImages?.(order.id, { designImageUrl: url })}
            onPreview={(src, title) => setLightbox({ src, title })}
          />
          <ImagePickerField
            label="التصميم النهائي (للطباعة)"
            required={!order.finalDesignImageUrl}
            value={order.finalDesignImageUrl || ''}
            compact
            hint={!order.finalDesignImageUrl ? 'مطلوبة عند نقل الطلب للطباعة' : undefined}
            onChange={(url) => onUpdateOrderImages?.(order.id, { finalDesignImageUrl: url })}
            onPreview={(src, title) => setLightbox({ src, title })}
          />
          {canViewFinance && (
            <ImagePickerField
              label="صورة تحويل (إنستا/كاش)"
              value={order.paymentProofUrl || ''}
              compact
              hint={order.paymentReference ? `مرجع: ${order.paymentReference}` : undefined}
              onChange={(url) => onUpdateOrderImages?.(order.id, { paymentProofUrl: url })}
              onPreview={(src, title) => setLightbox({ src, title })}
            />
          )}
        </div>

        {/* Summary Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <div className="text-xs font-bold text-slate-500">بيانات الصنف والعميل</div>
            <div className="font-bold text-base text-slate-900 dark:text-slate-100">{order.itemTitle}</div>
            <div className="text-xs text-slate-600 dark:text-slate-400">
              {[order.size, order.material, order.finish].filter(Boolean).join(' · ') || '—'}
            </div>
            <div className="text-xs text-slate-700 dark:text-slate-300 pt-1">
              الكمية: <strong className="font-mono">{order.qty}</strong>
              {canViewFinance && (
                <>
                  {' '}· سعر الوحدة: <strong className="tabular-nums">{formatCurrency(order.unitPrice)}</strong>
                </>
              )}
            </div>
            <div className="text-xs text-slate-700 dark:text-slate-300">
              الهاتف: <span className="font-mono">{order.customerPhone}</span>
            </div>
            <div className="text-xs text-slate-700 dark:text-slate-300">
              العنوان: {order.shippingAddress || order.customerAddress || '—'}
            </div>
            <div className="text-xs text-slate-700 dark:text-slate-300">
              موعد التسليم: <strong className="font-mono">{order.deliveryDate}</strong> الساعة{' '}
              <strong className="font-mono">{order.deliveryTime}</strong>
            </div>
            {order.designNotes && (
              <div className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 rounded p-2">
                {order.designNotes}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="text-xs font-bold text-slate-500">
              {canViewFinance ? 'الموقف المالي والتسليم' : 'بيانات التوصيل والتنفيذ'}
            </div>
            {canViewFinance ? (
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2.5">
                  <div className="text-[11px] text-slate-500">الإجمالي</div>
                  <div className="text-sm font-extrabold tabular-nums mt-0.5">{formatCurrency(order.total)}</div>
                </div>
                <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 p-2.5">
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400">المدفوع</div>
                  <div className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                    {formatCurrency(order.deposit)}
                  </div>
                </div>
                <div className="rounded-lg bg-rose-50 dark:bg-rose-950/40 p-2.5">
                  <div className="text-[11px] text-rose-700 dark:text-rose-400">المتبقي</div>
                  <div className="text-sm font-extrabold text-rose-700 dark:text-rose-400 tabular-nums mt-0.5">
                    {formatCurrency(order.remaining)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2.5 text-xs text-slate-600 dark:text-slate-400">
                التفاصيل المالية والأسعار مخفية ومتاحة فقط للإدارة العامة والمحاسب.
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                <Truck className="w-3.5 h-3.5 inline ml-1" />
                المندوب المكلف
              </label>
              <select
                className={inputCls}
                value={order.courierId || ''}
                onChange={(e) => onAssignCourier(order.id, e.target.value)}
              >
                <option value="">— غير محدد / استلام من المقر —</option>
                {couriers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.zone})
                  </option>
                ))}
              </select>
            </div>

            {canViewFinance && order.remaining > 0 && !order.isAccountClosed && (
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={order.remaining}
                    placeholder={`دفعة جديدة (حتى ${order.remaining})`}
                    className={`${inputCls} font-mono`}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                  />
                  <button type="button" onClick={handlePay} className={btnPrimary}>
                    <Wallet className="w-4 h-4" />
                    <span>تحصيل</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    className={`${inputCls} text-xs py-1.5`}
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>{pm}</option>
                    ))}
                  </select>
                  <input
                    className={`${inputCls} text-xs py-1.5 font-mono`}
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="مرجع التحويل (اختياري)"
                    dir="ltr"
                  />
                </div>
                {(payMethod === 'إنستا باي' || payMethod === 'فودافون كاش' || payMethod === 'تحويل بنكي' || payProof) && (
                  <ImagePickerField
                    label="صورة إيصال التحويل"
                    value={payProof}
                    onChange={setPayProof}
                    compact
                    onPreview={(src, title) => setLightbox({ src, title })}
                  />
                )}
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addToTreasury}
                    onChange={(e) => setAddToTreasury(e.target.checked)}
                    className="accent-amber-600"
                  />
                  <span>إضافة المبلغ تلقائياً إلى الخزنة</span>
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Optional status note */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            className={`${inputCls} flex-1 min-w-[200px]`}
            placeholder="ملاحظة اختيارية عند تغيير الحالة..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          {nextStatus && order.status !== 'ملغى' && (
            <button
              type="button"
              onClick={() => {
                onChangeStatus(order.id, nextStatus, note || undefined);
                setNote('');
              }}
              className={btnPrimary}
            >
              ترحيل إلى: {STATUS_META[nextStatus].short}
            </button>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => onEdit(order)} className={btnSecondary}>
              <Edit3 className="w-4 h-4" />
              <span>تعديل</span>
            </button>
            <button type="button" onClick={() => onWhatsApp(order)} className={btnSecondary}>
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>واتساب مصور</span>
            </button>
            <button type="button" onClick={() => onPrint('invoice', order)} className={btnSecondary}>
              <Printer className="w-4 h-4" />
              <span>طباعة فاتورة</span>
            </button>
            {order.deliveryOrderNumber && (
              <button
                type="button"
                onClick={() => onPrint('delivery_order', order)}
                className={btnSecondary}
              >
                <Printer className="w-4 h-4 text-amber-600" />
                <span>طباعة أمر التسليم</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canCloseAccount && order.status !== 'ملغى' && !order.deliveryOrderNumber && (
              <button
                type="button"
                onClick={() => onIssueDeliveryOrder(order.id)}
                className={btnSecondary}
              >
                إصدار أمر تسليم
              </button>
            )}
            {canCloseAccount && order.status !== 'ملغى' && !order.isAccountClosed && (
              <button
                type="button"
                onClick={() => onCloseAccount(order.id, true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>تقفيل الحساب</span>
              </button>
            )}
            {canViewFinance && order.remaining > 0 && !order.isAccountClosed && (
              <button
                type="button"
                onClick={() => onMoveToCredit(order.id)}
                className={btnSecondary}
              >
                ترحيل للآجل
              </button>
            )}
            <button
              type="button"
              onClick={() => onDelete(order)}
              className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
              title="نقل إلى سلة المحذوفات"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Manager-only invoice stage alert configuration */}
        {isAdmin && onSaveAlertConfig && (
          <div className="rounded-xl border border-amber-300/70 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <BellRing className="w-4 h-4" />
                <span>تنبيه المدير الخاص بهذه الفاتورة (للمدير فقط)</span>
              </div>
              <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={alertEnabled}
                  onChange={(e) => setAlertEnabled(e.target.checked)}
                  className="accent-amber-600"
                />
                <span>تفعيل</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                className={`${inputCls} text-xs py-1.5`}
                value={alertStage}
                onChange={(e) => setAlertStage(e.target.value as OrderStatus | 'ANY')}
              >
                <option value="ANY">عند أي خطوة تالية</option>
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>عند الوصول إلى: {st}</option>
                ))}
              </select>
              <select
                className={`${inputCls} text-xs py-1.5`}
                value={alertRole}
                onChange={(e) => setAlertRole(e.target.value as UserRole | 'ALL')}
              >
                <option value="ALL">كل الأدوار</option>
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>دور: {r}</option>
                ))}
              </select>
              <select
                className={`${inputCls} text-xs py-1.5`}
                value={alertUser}
                onChange={(e) => setAlertUser(e.target.value)}
              >
                <option value="ALL">كل مستخدمي الدور</option>
                {staffDirectory.map((s) => (
                  <option key={s.uid} value={s.uid}>مستخدم: {s.fullName}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                className={`${inputCls} flex-1 min-w-[200px] text-xs py-1.5`}
                value={alertMsg}
                onChange={(e) => setAlertMsg(e.target.value)}
                placeholder="رسالة التنبيه التي ستظهر على المتصفح..."
              />
              <button
                type="button"
                onClick={() =>
                  onSaveAlertConfig(
                    order.id,
                    alertEnabled
                      ? {
                          enabled: true,
                          onStage: alertStage,
                          targetRole: alertRole,
                          targetUserId: alertUser,
                          message: alertMsg.trim() || `تنبيه خاص بالطلب ${order.orderNumber}`,
                        }
                      : null
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                حفظ قاعدة التنبيه
              </button>
            </div>
          </div>
        )}

        {/* Audit log */}
        <div className="pt-2">
          <div className="text-xs font-bold text-slate-500 mb-2">سجل الحركات والمتابعة</div>
          <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
            {order.auditLog.map((entry) => (
              <div key={entry.id} className="px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-800 dark:text-slate-200">{entry.action}</span>
                <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {entry.by} ({entry.role}) · <span className="font-mono">{entry.at}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <ImageLightbox
        src={lightbox?.src || null}
        title={lightbox?.title}
        onClose={() => setLightbox(null)}
      />
    </Modal>
  );
}
