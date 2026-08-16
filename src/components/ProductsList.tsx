import React, { useState } from 'react';
import { Search, Plus, Edit2, Trash2, ArrowUpRight, Barcode, Download, AlertTriangle, ShieldAlert, Filter, RefreshCw, CheckCircle2, Package } from 'lucide-react';
import { Product, Category, User, Language, BusinessType } from '../types';
import { getTranslation } from '../i18n';

interface ProductsListProps {
  products: Product[];
  categories: Category[];
  user: User;
  language: Language;
  businessType?: BusinessType | null;
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onRestockProduct: (product: Product) => void;
  onExportCSV: () => void;
  onOpenScanner: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: string;
  onCategoryChange: (catId: string) => void;
}

export const ProductsList: React.FC<ProductsListProps> = ({
  products,
  categories,
  user,
  language,
  businessType = 'retail',
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onRestockProduct,
  onExportCSV,
  onOpenScanner,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const typeMeta: Record<BusinessType, { title: string; subtitle: string; accent: string; pill: string }> = {
    cafe: {
      title: language === 'ar' ? 'قائمة المشروبات والمنتجات' : language === 'fr' ? 'Menu café' : 'Café menu',
      subtitle: language === 'ar' ? 'قهوة، حلويات، وجاهز للبيع' : language === 'fr' ? 'Boissons, pâtisseries et articles prêts à vendre' : 'Coffee, pastries, and ready-to-sell items',
      accent: 'bg-amber-50 border-amber-200 text-amber-800',
      pill: 'bg-amber-500 text-white',
    },
    restaurant: {
      title: language === 'ar' ? 'قائمة الطعام' : language === 'fr' ? 'Menu restaurant' : 'Restaurant menu',
      subtitle: language === 'ar' ? 'أطباق، مقبلات، ومنتجات جاهزة' : language === 'fr' ? 'Plats, entrées et articles de cuisine' : 'Meals, starters, and kitchen items',
      accent: 'bg-rose-50 border-rose-200 text-rose-800',
      pill: 'bg-rose-500 text-white',
    },
    retail: {
      title: language === 'ar' ? 'كتالوج المتجر' : language === 'fr' ? 'Catalogue boutique' : 'Store catalog',
      subtitle: language === 'ar' ? 'منتجات البيع اليومي حسب الفئة' : language === 'fr' ? 'Produits du magasin par catégorie' : 'Products grouped by category',
      accent: 'bg-indigo-50 border-indigo-200 text-indigo-800',
      pill: 'bg-indigo-500 text-white',
    },
    pharmacy: {
      title: language === 'ar' ? 'كتالوج الصيدلية' : language === 'fr' ? 'Catalogue pharmacie' : 'Pharmacy catalog',
      subtitle: language === 'ar' ? 'أدوية، عناية، ومستلزمات صحية' : language === 'fr' ? 'Médicaments, soins et produits de santé' : 'Medicine, care, and health essentials',
      accent: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      pill: 'bg-emerald-500 text-white',
    },
  };

  const meta = typeMeta[businessType] || typeMeta.retail;

  return (
    <div className="space-y-6">
      <div className={`p-4 rounded-[1.5rem] border ${meta.accent} flex items-center justify-between gap-3`}>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.18em] opacity-75">{meta.title}</div>
          <div className="text-xs mt-1 font-medium opacity-90">{meta.subtitle}</div>
        </div>
        <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${meta.pill}`}>{businessType}</span>
      </div>
      
      {/* Top Controls Bar */}
      <div className="bg-white p-5 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        
        {/* Search & Category Filters */}
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 rtl:left-auto rtl:right-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('search_products')}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-10 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:bg-white transition"
            />
          </div>

          {/* Category Dropdown Filter */}
          <div className="relative min-w-[180px]">
            <select
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl py-2 px-3.5 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:bg-white appearance-none transition"
            >
              <option value="">جميع الفئات ({categories.length})</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <Filter className="w-3.5 h-3.5 text-slate-400 absolute right-3.5 rtl:right-auto rtl:left-3.5 top-3 pointer-events-none" />
          </div>

        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenScanner}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-1.5 transition"
            title={t('scan_barcode')}
          >
            <Barcode className="w-4 h-4 text-indigo-600" />
            <span className="hidden sm:inline">{t('scan_barcode')}</span>
          </button>

          <button
            onClick={onExportCSV}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-1.5 transition"
            title={t('export_csv')}
          >
            <Download className="w-4 h-4 text-amber-600" />
            <span className="hidden sm:inline">{t('export_csv')}</span>
          </button>

          <button
            onClick={onAddProduct}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span>{t('add_product')}</span>
          </button>
        </div>

      </div>

      {/* Role Restriction Banner if Employee */}
      {user.role === 'employee' && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 text-xs font-semibold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
          <span>{t('price_permission_warning')}</span>
        </div>
      )}

      {/* Products Table Card */}
      <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
        {products.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Package className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">لا توجد منتجات مطابقة لعملية البحث</p>
            <p className="text-xs mt-1 text-slate-400">يمكنك إضافة منتج جديد أو تغيير خيارات الفلترة.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right rtl:text-right ltr:text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider">
                <tr>
                  <th className="py-4 px-5">{t('product_name')}</th>
                  <th className="py-4 px-5">{t('category')}</th>
                  <th className="py-4 px-5">{t('price')}</th>
                  <th className="py-4 px-5">{t('cost_price')}</th>
                  <th className="py-4 px-5">{t('quantity')}</th>
                  <th className="py-4 px-5">{t('barcode')}</th>
                  <th className="py-4 px-5 text-center">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {products.map((p) => {
                  const isLowStock = p.quantity <= p.low_stock_threshold;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition">
                      
                      {/* Name with Image Thumbnail */}
                      <td className="py-3 px-5 font-bold text-slate-900">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                            {p.image_url ? (
                              <img
                                src={p.image_url}
                                alt={p.name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=400&q=80';
                                }}
                              />
                            ) : (
                              <Package className="w-5 h-5 text-slate-300" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-extrabold text-slate-900">{p.name}</span>
                              {isLowStock && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                  مخزون منخفض
                                </span>
                              )}
                            </div>
                            {p.barcode && (
                              <p className="text-[10px] font-mono text-slate-400 mt-0.5 sm:hidden">
                                {p.barcode}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-4 px-5 text-slate-600">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-[11px]">
                          {p.category_name || 'غير محدد'}
                        </span>
                      </td>

                      {/* Price */}
                      <td className="py-4 px-5 font-black text-indigo-600 text-sm">
                        {p.price.toFixed(2)} MAD
                      </td>

                      {/* Cost Price */}
                      <td className="py-4 px-5 text-slate-500">
                        {p.cost_price ? `${p.cost_price.toFixed(2)} MAD` : '—'}
                      </td>

                      {/* Quantity & Restock Action */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-black px-3 py-1 rounded-xl ${
                              isLowStock
                                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {p.quantity}
                          </span>
                          <button
                            onClick={() => onRestockProduct(p)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 transition"
                            title={t('record_movement')}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Barcode */}
                      <td className="py-4 px-5 text-slate-500 font-mono text-[11px]">
                        {p.barcode ? (
                          <span className="inline-flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md border border-slate-200">
                            <Barcode className="w-3.5 h-3.5 text-slate-400" />
                            {p.barcode}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-center">
                        <div className="flex items-center justify-center space-x-1.5 rtl:space-x-reverse">
                          <button
                            onClick={() => onEditProduct(p)}
                            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                            title={t('edit_product')}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {user.role === 'owner' && (
                            <button
                              onClick={() => {
                                if (window.confirm(t('delete_product_confirm'))) {
                                  onDeleteProduct(p.id);
                                }
                              }}
                              className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition"
                              title={t('delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};
