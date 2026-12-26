import React, { useMemo, useState } from 'react';
import { Edit3, FileSpreadsheet, FileText, MessageCircle, Plus, Search, Trash2 } from 'lucide-react';
import { exportCustomersToExcel } from '../../lib/export';
import { buildWhatsAppLink, formatCurrency } from '../../lib/format';
import type { Customer, Order, PrintDocument } from '../../types';
import { EmptyState, Modal, btnPrimary, btnSecondary, inputCls, labelCls } from '../ui/Primitives';
import { ImageLightbox, ImagePickerField } from '../ui/ImagePicker';

export function CustomersPage({
  customers,
  orders,
  canViewFinance = true,
  onSaveCustomer,
  onDeleteCustomer,
  onPrintTable,
}: {
  customers: Customer[];
  orders: Order[];
  canViewFinance?: boolean;
  onSaveCustomer: (data: { name: string; phone: string; address: string; notes: string; imageUrl?: string }, editingId: string | null) => void;
  onDeleteCustomer: (customer: Customer) => void;
  onPrintTable: (doc: PrintDocument) => void;
}) {
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [lightbox, setLightbox] = useState<{ src: string; title: string } | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
    );
  }, [customers, query]);

  const openNew = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setAddress('');
    setNotes('');
    setImageUrl('');
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setName(c.name);
    setPhone(c.phone);
    setAddress(c.address);
    setNotes(c.notes || '');
    setImageUrl(c.imageUrl || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveCustomer(
      { name: name.trim(), phone: phone.trim(), address: address.trim(), notes: notes.trim(), imageUrl: imageUrl || undefined },
      editing ? editing.id : null
    );
    setModalOpen(false);
  };

  const handleExportExcel = () => {
    exportCustomersToExcel(filtered, orders, canViewFinance);
  };

  const handleExportPdf = () => {
    const headers = ['العميل', 'الهاتف', 'العنوان', 'الطلبات'];
    if (canViewFinance) headers.push('إجمالي التعامل', 'المتبقي');
    onPrintTable({
      type: 'table',
      title: 'قائمة العملاء',
      subtitle: `${filtered.length} عميل`,
      headers,
      rows: filtered.map((c) => {
        const cOrders = orders.filter((o) => o.customerId === c.id && o.status !== 'ملغى');
        const row = [c.name, c.phone, c.address, String(cOrders.length)];
        if (canViewFinance) {
          row.push(
            formatCurrency(cOrders.reduce((s, o) => s + o.total, 0)),
            formatCurrency(cOrders.reduce((s, o) => s + o.remaining, 0))
          );
        }
        return row;
      }),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-[#f1f5f9]">قائمة العملاء</h2>
          <p className="text-xs text-slate-500 dark:text-[#94a3b8] mt-0.5">{customers.length} عميل مسجل</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleExportExcel} className={btnSecondary}>
            <FileSpreadsheet className="w-4 h-4 text-[#10b981]" />
            <span>Excel</span>
          </button>
          <button type="button" onClick={handleExportPdf} className={btnSecondary}>
            <FileText className="w-4 h-4 text-[#f59e0b]" />
            <span>PDF</span>
          </button>
          <button type="button" onClick={openNew} className={btnPrimary}>
            <Plus className="w-4 h-4" />
            <span>عميل جديد</span>
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          className={`${inputCls} pr-9`}
          placeholder="بحث باسم العميل أو الهاتف أو العنوان..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="لا يوجد عملاء مطابقون"
          description="أضف عميلاً جديداً أو غيّر نص البحث."
          actionLabel="إضافة عميل"
          onAction={openNew}
        />
      ) : (
        <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-[#1e293b] overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead className="bg-slate-50 dark:bg-[#111827] text-xs text-slate-500 dark:text-[#94a3b8] border-b border-slate-200 dark:border-[#1e293b]">
              <tr>
                <th className="py-3 px-4 text-right font-semibold">العميل</th>
                <th className="py-3 px-4 text-right font-semibold">الهاتف</th>
                <th className="py-3 px-4 text-right font-semibold">العنوان</th>
                <th className="py-3 px-4 text-center font-semibold">الطلبات</th>
                {canViewFinance && (
                  <>
                    <th className="py-3 px-4 text-left font-semibold">إجمالي التعامل</th>
                    <th className="py-3 px-4 text-left font-semibold">المتبقي</th>
                  </>
                )}
                <th className="py-3 px-4 text-center font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((c) => {
                const cOrders = orders.filter(
                  (o) =>
                    (o.customerId === c.id || o.customerPhone === c.phone) &&
                    o.status !== 'ملغى'
                );
                const spend = cOrders.reduce((s, o) => s + o.total, 0);
                const rem = cOrders.reduce((s, o) => s + o.remaining, 0);
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        {c.imageUrl && (
                          <img
                            src={c.imageUrl}
                            alt={c.name}
                            onClick={() => setLightbox({ src: c.imageUrl!, title: c.name })}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0 cursor-zoom-in"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-slate-100">{c.name}</div>
                          {c.notes && <div className="text-[11px] text-slate-500 truncate max-w-[200px]">{c.notes}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">{c.phone}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{c.address || '—'}</td>
                    <td className="py-3 px-4 text-center font-mono font-bold">{cOrders.length}</td>
                    {canViewFinance && (
                      <>
                        <td className="py-3 px-4 text-left font-bold tabular-nums">{formatCurrency(spend)}</td>
                        <td className={`py-3 px-4 text-left font-bold tabular-nums ${rem > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {rem > 0 ? formatCurrency(rem) : '0 ج.م'}
                        </td>
                      </>
                    )}
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-1">
                        {c.phone && (
                          <a
                            href={buildWhatsAppLink(c.phone, `مرحباً أ/ ${c.name}، نتواصل معكم من المصرية للطباعة والتصميم.`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                            title="تواصل واتساب"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          title="تعديل"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomer(c)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}
        onClose={() => setModalOpen(false)}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className={labelCls}>اسم العميل *</label>
            <input required className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>رقم الهاتف *</label>
            <input required className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" />
          </div>
          <div>
            <label className={labelCls}>العنوان</label>
            <input className={inputCls} value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>ملاحظات</label>
            <textarea rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <ImagePickerField
            label="صورة العميل / منتج العميل"
            value={imageUrl}
            onChange={setImageUrl}
            compact
            onPreview={(src, title) => setLightbox({ src, title })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>إلغاء</button>
            <button type="submit" className={btnPrimary}>حفظ</button>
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
