import React, { useState } from 'react';
import { Tags, Plus, Trash2, ShieldAlert } from 'lucide-react';
import { Category, User, Language } from '../types';
import { getTranslation } from '../i18n';

interface CategoriesModalProps {
  categories: Category[];
  user: User;
  language: Language;
  onAddCategory: (name: string) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

export const CategoriesModal: React.FC<CategoriesModalProps> = ({
  categories,
  user,
  language,
  onAddCategory,
  onDeleteCategory,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [newCatName, setNewCatName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOwner = user.role === 'owner';

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setError(null);
    setLoading(true);

    try {
      await onAddCategory(newCatName.trim());
      setNewCatName('');
    } catch (err: any) {
      setError(err.message || 'Failed to add category');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
            <Tags className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">{t('categories')}</h2>
            <p className="text-xs text-slate-500 font-medium">تصنيف المنتجات يسهل عمليات البحث والجرد الفعال</p>
          </div>
        </div>
      </div>

      {!isOwner && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 text-xs font-semibold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
          <span>إضافة أو حذف الفئات متاح فقط لصاحب المحل.</span>
        </div>
      )}

      {/* Add Form (Owner Only) */}
      {isOwner && (
        <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">{t('add_category')}</h3>
          
          {error && (
            <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleAdd} className="flex gap-2.5">
            <input
              type="text"
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="مثال: مستحضرات التجميل"
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-indigo-600 focus:bg-white transition"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة</span>
            </button>
          </form>
        </div>
      )}

      {/* Categories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="p-5 bg-white rounded-[1.5rem] border border-slate-200 shadow-sm flex items-center justify-between hover:border-indigo-200 transition-colors"
          >
            <div>
              <div className="text-sm font-bold text-slate-900">{cat.name}</div>
              <div className="text-xs text-slate-500 font-medium mt-0.5">
                {cat.product_count || 0} منتجات مسجلة
              </div>
            </div>

            {isOwner && (
              <button
                onClick={() => {
                  if (window.confirm('هل أنت أصلًا متأكد من حذف هذه الفئة؟')) {
                    onDeleteCategory(cat.id);
                  }
                }}
                className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition"
                title={t('delete')}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>

    </div>
  );
};
