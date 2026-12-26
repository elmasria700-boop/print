import React, { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import type { TrashItem } from '../../types';
import { ConfirmModal, EmptyState, btnSecondary } from '../ui/Primitives';

const KIND_LABELS: Record<TrashItem['kind'], string> = {
  order: 'طلب',
  customer: 'عميل',
  expense: 'مصروف',
  inventory: 'خامة',
  credit: 'قيد آجل',
  product: 'منتج',
};

export function TrashPage({
  trash,
  onRestore,
  onPermanentDelete,
  onEmptyTrash,
}: {
  trash: TrashItem[];
  onRestore: (item: TrashItem) => void;
  onPermanentDelete: (id: string) => void;
  onEmptyTrash: () => void;
}) {
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            سلة المحذوفات
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            يمكنك استعادة العناصر المحذوفة أو حذفها نهائياً ({trash.length} عنصر)
          </p>
        </div>
        {trash.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmEmpty(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>تفريغ السلة</span>
          </button>
        )}
      </div>

      {trash.length === 0 ? (
        <EmptyState
          title="سلة المحذوفات فارغة"
          description="أي طلب أو عميل أو مصروف يتم حذفه سينتقل إلى هنا مؤقتاً قبل الحذف النهائي."
        />
      ) : (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {trash.map((item) => (
            <div
              key={item.id}
              className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{item.label}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {KIND_LABELS[item.kind]} · حُذف بواسطة {item.deletedBy} ·{' '}
                  <span className="font-mono">{item.deletedAt}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRestore(item)}
                  className={btnSecondary}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>استعادة</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPermanentDelete(item.id)}
                  className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  title="حذف نهائي"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={confirmEmpty}
        title="تفريغ سلة المحذوفات"
        message="هل أنت متأكد من حذف جميع العناصر في السلة نهائياً؟ لا يمكن التراجع عن هذا الإجراء."
        confirmLabel="حذف نهائي"
        danger
        onConfirm={onEmptyTrash}
        onClose={() => setConfirmEmpty(false)}
      />
    </div>
  );
}
