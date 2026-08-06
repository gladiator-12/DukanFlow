import React, { useState } from 'react';
import { X, ShieldAlert, Barcode, Package, Check, Camera, Image as ImageIcon } from 'lucide-react';
import { Product, Category, User, Language } from '../types';
import { getTranslation } from '../i18n';

// Sample high quality Unsplash image presets for quick 1-click selection
const PRESET_IMAGES = [
  { label: 'شاحن / إلكترونيات', url: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=400&q=80' },
  { label: 'سماعات', url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=400&q=80' },
  { label: 'زيت / مواد غذائية', url: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80' },
  { label: 'شاي / مشروب داكن', url: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=400&q=80' },
  { label: 'عصير برتقال', url: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=400&q=80' },
  { label: 'غلاف هاتف', url: 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?auto=format&fit=crop&w=400&q=80' },
  { label: 'قهوة', url: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=400&q=80' },
  { label: 'ماء / مشروبات غازية', url: 'https://images.unsplash.com/photo-1527960471264-932f39eb5846?auto=format&fit=crop&w=400&q=80' },
  { label: 'حلوى / بسكويت', url: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=400&q=80' },
];

interface ProductModalProps {
  product?: Product | null;
  categories: Category[];
  user: User;
  language: Language;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  onOpenScanner?: () => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  categories,
  user,
  language,
  onClose,
  onSave,
  onOpenScanner,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [name, setName] = useState(product?.name || '');
  const [categoryId, setCategoryId] = useState(product?.category_id || '');
  const [price, setPrice] = useState(product?.price !== undefined ? String(product.price) : '0');
  const [costPrice, setCostPrice] = useState(product?.cost_price !== undefined ? String(product.cost_price) : '0');
  const [quantity, setQuantity] = useState(product?.quantity !== undefined ? String(product.quantity) : '0');
  const [lowStockThreshold, setLowStockThreshold] = useState(product?.low_stock_threshold !== undefined ? String(product.low_stock_threshold) : '3');
  const [barcode, setBarcode] = useState(product?.barcode || '');
  const [imageUrl, setImageUrl] = useState(product?.image_url || '');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEmployee = user.role === 'employee';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!name.trim()) {
        throw new Error('Product name is required.');
      }

      await onSave({
        name: name.trim(),
        category_id: categoryId || null,
        price: Number(price),
        cost_price: Number(costPrice),
        quantity: Number(quantity),
        low_stock_threshold: Number(lowStockThreshold),
        barcode: barcode.trim() || null,
        image_url: imageUrl.trim() || null,
      });

      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-[2rem] w-full max-w-lg p-6 sm:p-8 shadow-2xl relative my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Package className="w-4 h-4" />
            </div>
            {product ? t('edit_product') : t('add_product')}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Permission Warning for Employee */}
        {isEmployee && (
          <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{t('price_permission_warning')}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Product Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('product_name')} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: شاحن أنكر 20 واط"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-indigo-600 focus:bg-white transition"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('category')}
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 text-xs font-semibold focus:outline-none focus:border-indigo-600 focus:bg-white transition"
            >
              <option value="">-- {t('select_category')} --</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Price & Cost Price (Owner only editable, Employee disabled) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('price')} *
              </label>
              <input
                type="number"
                step="0.01"
                required
                disabled={isEmployee && !!product}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className={`w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 text-xs font-bold focus:outline-none focus:border-indigo-600 focus:bg-white transition ${
                  isEmployee && !!product ? 'opacity-50 cursor-not-allowed bg-slate-100' : ''
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('cost_price')}
              </label>
              <input
                type="number"
                step="0.01"
                disabled={isEmployee && !!product}
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className={`w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 text-xs font-bold focus:outline-none focus:border-indigo-600 focus:bg-white transition ${
                  isEmployee && !!product ? 'opacity-50 cursor-not-allowed bg-slate-100' : ''
                }`}
              />
            </div>
          </div>

          {/* Quantity & Low Stock Limit */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('quantity')}
              </label>
              <input
                type="number"
                min="0"
                disabled={!!product} // Use Restock modal for stock updates on existing products
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className={`w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 text-xs font-bold focus:outline-none focus:border-indigo-600 focus:bg-white transition ${
                  product ? 'opacity-50 bg-slate-100' : ''
                }`}
              />
              {product && (
                <span className="text-[10px] text-slate-400 font-medium mt-0.5 block">
                  لتعديل الكمية استخدم زر (+/-)
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('low_stock_limit')}
              </label>
              <input
                type="number"
                min="0"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 text-xs font-bold focus:outline-none focus:border-indigo-600 focus:bg-white transition"
              />
            </div>
          </div>

          {/* Barcode */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('barcode')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="6111000111223"
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 placeholder-slate-400 text-xs font-mono focus:outline-none focus:border-indigo-600 focus:bg-white transition"
              />
              {onOpenScanner && (
                <button
                  type="button"
                  onClick={onOpenScanner}
                  className="px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl flex items-center justify-center transition"
                  title={t('scan_barcode')}
                >
                  <Camera className="w-4 h-4 text-indigo-600" />
                </button>
              )}
            </div>
          </div>

          {/* Product Image Section */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-indigo-600" />
                <span>{t('product_image')}</span>
              </label>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="text-[11px] font-bold text-rose-600 hover:underline"
                >
                  حذف الصورة
                </button>
              )}
            </div>

            <div className="flex gap-3 items-center">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt="Product preview"
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 bg-white shadow-sm"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=400&q=80';
                  }}
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-slate-400 shrink-0">
                  <ImageIcon className="w-6 h-6" />
                </div>
              )}

              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="flex-1 bg-white border border-slate-200 rounded-xl py-2 px-3 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-indigo-600 transition"
              />
            </div>

            {/* Quick Preset Choice */}
            <div>
              <p className="text-[11px] font-bold text-slate-500 mb-1.5">
                {t('preset_images')}
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                {PRESET_IMAGES.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setImageUrl(preset.url)}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border transition ${
                      imageUrl === preset.url
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Submit */}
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
              {loading ? 'جاري الحفظ...' : t('save')}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
