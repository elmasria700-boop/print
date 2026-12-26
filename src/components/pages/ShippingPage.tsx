import React, { useState } from 'react';
import { Plus, Truck, Wallet } from 'lucide-react';
import { SHIPPING_ZONES } from '../../constants';
import { formatCurrency } from '../../lib/format';
import type { Courier, Order } from '../../types';
import {
  Modal,
  StatCard,
  StatusText,
  btnPrimary,
  btnSecondary,
  inputCls,
  labelCls,
} from '../ui/Primitives';

export function ShippingPage({
  couriers,
  orders,
  canViewFinance = true,
  onSaveCourier,
  onToggleCourier,
  onSettleCourierCod,
  onAssignCourier,
  onOpenOrder,
}: {
  couriers: Courier[];
  orders: Order[];
  canViewFinance?: boolean;
  onSaveCourier: (data: Omit<Courier, 'id' | 'createdAt' | 'settledCod'>, editingId: string | null) => void;
  onToggleCourier: (courierId: string) => void;
  onSettleCourierCod: (courierId: string, amount: number) => void;
  onAssignCourier: (orderId: string, courierId: string) => void;
  onOpenOrder: (order: Order) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Courier | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [zone, setZone] = useState(SHIPPING_ZONES[0].name);
  const [vehicle, setVehicle] = useState<Courier['vehicle']>('موتوسيكل');
  const [notes, setNotes] = useState('');
  const [settleModal, setSettleModal] = useState<Courier | null>(null);
  const [settleAmount, setSettleAmount] = useState('');

  const shippingOrders = orders.filter(
    (o) => o.status !== 'ملغى' && o.shippingMethod !== 'استلام من المقر'
  );
  const readyCount = shippingOrders.filter((o) => o.status === 'جاهز للشحن').length;
  const outCount = shippingOrders.filter((o) => o.status === 'مع المندوب').length;
  const totalSettled = couriers.reduce((s, c) => s + c.settledCod, 0);

  const openNew = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setZone(SHIPPING_ZONES[0].name);
    setVehicle('موتوسيكل');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (c: Courier) => {
    setEditing(c);
    setName(c.name);
    setPhone(c.phone);
    setZone(c.zone);
    setVehicle(c.vehicle);
    setNotes(c.notes || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveCourier(
      { name: name.trim(), phone: phone.trim(), zone: zone.trim(), vehicle, active: editing ? editing.active : true, notes: notes.trim() },
      editing ? editing.id : null
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            الشحن والمندوبين
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            إدارة شركات الشحن والمندوبين وتصفية مبالغ التحصيل عند الاستلام
          </p>
        </div>
        <button type="button" onClick={openNew} className={btnPrimary}>
          <Plus className="w-4 h-4" />
          <span>إضافة مندوب / شركة شحن</span>
        </button>
      </div>

      <div className={`grid grid-cols-2 ${canViewFinance ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-3`}>
        <StatCard label="إجمالي الشحنات" value={String(shippingOrders.length)} />
        <StatCard label="جاهز للشحن" value={String(readyCount)} tone="amber" />
        <StatCard label="مع المندوب حالياً" value={String(outCount)} tone="sky" />
        {canViewFinance && (
          <StatCard label="تحصيلات مسواة بالخزنة" value={formatCurrency(totalSettled)} tone="emerald" />
        )}
      </div>

      {/* Couriers list */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {couriers.map((c) => {
          const assigned = shippingOrders.filter((o) => o.courierId === c.id && o.status !== 'مقفول');
          const pendingCod = assigned.reduce((s, o) => s + o.remaining, 0);
          return (
            <div
              key={c.id}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-amber-600 shrink-0" />
                    <h3 className="font-bold text-slate-900 dark:text-slate-100">{c.name}</h3>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 font-mono">{c.phone}</div>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    c.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                  }`}
                >
                  {c.active ? 'نشط' : 'موقوف'}
                </span>
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-400">
                {c.zone} · {c.vehicle}
              </div>

              <div className={`grid ${canViewFinance ? 'grid-cols-2' : 'grid-cols-1'} gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs`}>
                <div>
                  <span className="text-slate-500 block">طلبات مفتوحة</span>
                  <strong className="text-sm tabular-nums">{assigned.length}</strong>
                </div>
                {canViewFinance && (
                  <div>
                    <span className="text-slate-500 block">تحصيل متوقع</span>
                    <strong className="text-sm text-rose-600 dark:text-rose-400 tabular-nums">
                      {formatCurrency(pendingCod)}
                    </strong>
                  </div>
                )}
              </div>

              {canViewFinance && (
                <div className="text-[11px] text-slate-500">
                  إجمالي ما تم توريده سابقاً: <strong className="tabular-nums">{formatCurrency(c.settledCod)}</strong>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {canViewFinance && (
                  <button
                    type="button"
                    onClick={() => {
                      setSettleModal(c);
                      setSettleAmount(pendingCod > 0 ? String(pendingCod) : '');
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>توريد نقدية</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(c)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  تعديل
                </button>
                <button
                  type="button"
                  onClick={() => onToggleCourier(c.id)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {c.active ? 'إيقاف' : 'تفعيل'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Shipping Orders Table */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 text-sm font-bold">
          الشحنات المطلوب توصيلها ({shippingOrders.length})
        </div>
        <table className="w-full text-sm min-w-[740px]">
          <thead className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-2.5 px-4 text-right font-semibold">الطلب</th>
              <th className="py-2.5 px-4 text-right font-semibold">العميل والعنوان</th>
              <th className="py-2.5 px-4 text-right font-semibold">الحالة</th>
              <th className="py-2.5 px-4 text-right font-semibold">المندوب</th>
              {canViewFinance && (
                <th className="py-2.5 px-4 text-left font-semibold">رسوم الشحن / المتبقي</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {shippingOrders.map((order) => (
              <tr key={order.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => onOpenOrder(order)}
                    className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    {order.orderNumber}
                  </button>
                  <div className="text-[11px] text-slate-500">{order.shippingMethod}</div>
                </td>
                <td className="py-3 px-4">
                  <div className="font-semibold">{order.customerName}</div>
                  <div className="text-xs text-slate-500">{order.shippingAddress || order.customerAddress}</div>
                </td>
                <td className="py-3 px-4"><StatusText status={order.status} /></td>
                <td className="py-3 px-4">
                  <select
                    className={`${inputCls} py-1.5 text-xs`}
                    value={order.courierId || ''}
                    onChange={(e) => onAssignCourier(order.id, e.target.value)}
                  >
                    <option value="">— اختر مندوباً —</option>
                    {couriers.filter((c) => c.active).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </td>
                {canViewFinance && (
                  <td className="py-3 px-4 text-left tabular-nums text-xs">
                    <div>الشحن: <strong>{formatCurrency(order.shippingFee)}</strong></div>
                    <div className={order.remaining > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600'}>
                      {order.remaining > 0 ? `تحصيل: ${formatCurrency(order.remaining)}` : 'خالص'}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Courier Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'تعديل بيانات المندوب' : 'إضافة مندوب / شركة شحن'}
        onClose={() => setModalOpen(false)}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className={labelCls}>الاسم *</label>
            <input required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>رقم الهاتف</label>
            <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" />
          </div>
          <div>
            <label className={labelCls}>نطاق العمل</label>
            <input className={inputCls} value={zone} onChange={(e) => setZone(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>الوسيلة</label>
            <select
              className={inputCls}
              value={vehicle}
              onChange={(e) => setVehicle(e.target.value as Courier['vehicle'])}
            >
              <option value="موتوسيكل">موتوسيكل</option>
              <option value="سيارة">سيارة</option>
              <option value="دراجة">دراجة</option>
              <option value="شركة شحن">شركة شحن</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>ملاحظات</label>
            <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ</button>
          </div>
        </form>
      </Modal>

      {/* Settle COD Modal */}
      <Modal
        open={!!settleModal}
        title={`توريد نقدية من ${settleModal?.name || ''}`}
        subtitle="سيتم تسجيل المبلغ كإيراد وارد داخل الخزنة المحلية"
        onClose={() => setSettleModal(null)}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4">
          <div>
            <label className={labelCls}>المبلغ المورد (ج.م)</label>
            <input
              type="number"
              min={1}
              className={`${inputCls} font-mono`}
              value={settleAmount}
              onChange={(e) => setSettleAmount(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSettleModal(null)} className={btnSecondary}>إلغاء</button>
            <button
              type="button"
              onClick={() => {
                const val = Number(settleAmount);
                if (settleModal && val > 0) {
                  onSettleCourierCod(settleModal.id, val);
                  setSettleModal(null);
                }
              }}
              className={btnPrimary}
            >
              تأكيد التوريد للخزنة
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
