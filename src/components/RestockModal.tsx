import React, { useState } from 'react';
import { X, ArrowRightLeft, ShoppingCart, PlusCircle, Sliders, Archive, Check } from 'lucide-react';
import { Product, MovementType, Language } from '../types';
import { getTranslation } from '../i18n';

interface RestockModalProps {
  products: Product[];
  initialProduct?: Product | null;
  language: Language;
  onClose: () => void;
  onSave: (data: { product_id: string; quantity_change: number; type: MovementType; note: string }) => Promise<void>;
}

export const RestockModal: React.FC<RestockModalProps> = ({
  products,
  initialProduct,
  language,
  onClose,
  onSave,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [selectedProductId, setSelectedProductId] = useState(initialProduct?.id || (products[0]?.id || ''));
  const [movementType, setMovementType] = useState<MovementType>('sale');
  const [quantity, setQuantity] = useState('1');
  const [note, setNote] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!selectedProductId) {
        throw new Error('Please select a product.');
      }

      const qtyNum = Number(quantity);
      if (isNaN(qtyNum) || qtyNum <= 0) {
        throw new Error('Quantity must be greater than zero.');
      }

      // Calculate signed quantity change based on type
      let quantityChange = qtyNum;
      if (movementType === 'sale' || movementType === 'archive') {
        quantityChange = -qtyNum;
      }

      await onSave({
        product_id: selectedProductId,
        quantity_change: quantityChange,
        type: movementType,
        note: note.trim(),
      });

      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to record movement');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-[2rem] w-full max-w-md p-6 sm:p-8 shadow-2xl relative">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
            {t('record_movement')}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Select Product */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              المنتج المعني
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-slate-900 text-xs font-semibold focus:outline-none focus:border-indigo-600 focus:bg-white transition"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (المتوفر: {p.quantity})
                </option>
              ))}
            </select>
          </div>

          {/* Movement Type Buttons */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              {t('movement_type')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              
              <button
                type="button"
                onClick={() => setMovementType('sale')}
                className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 transition ${
                  movementType === 'sale'
                    ? 'bg-rose-50 text-rose-700 border-rose-300 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <ShoppingCart className="w-4 h-4 text-rose-600" />
                <span>{t('sale')}</span>
              </button>

              <button
                type="button"
                onClick={() => setMovementType('restock')}
                className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 transition ${
                  movementType === 'restock'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <PlusCircle className="w-4 h-4 text-emerald-600" />
                <span>{t('restock')}</span>
              </button>

              <button
                type="button"
                onClick={() => setMovementType('adjustment')}
                className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 transition ${
                  movementType === 'adjustment'
                    ? 'bg-amber-50 text-amber-800 border-amber-300 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Sliders className="w-4 h-4 text-amber-600" />
                <span>{t('adjustment')}</span>
              </button>

              <button
                type="button"
                onClick={() => setMovementType('archive')}
                className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 transition ${
                  movementType === 'archive'
                    ? 'bg-slate-200 text-slate-900 border-slate-300 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Archive className="w-4 h-4 text-slate-500" />
                <span>{t('archive_movement')}</span>
              </button>

            </div>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              الكمية المطلوبة
            </label>
            <input
              type="number"
              min="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 text-xs font-bold focus:outline-none focus:border-indigo-600 focus:bg-white transition"
            />
            {selectedProduct && (
              <span className="text-[11px] text-slate-500 font-medium mt-1 block">
                الكمية الحالية فـالمخزن: <strong className="text-indigo-600">{selectedProduct.quantity}</strong>
              </span>
            )}
          </div>

          {/* Note / Reason */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('note')}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('note_placeholder')}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-indigo-600 focus:bg-white transition"
            />
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition"
            >
              <Check className="w-4 h-4" />
              {loading ? 'جاري التسجيل...' : 'تسجيل الحركة'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
