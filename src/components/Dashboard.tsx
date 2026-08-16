import React from 'react';
import { Package, AlertTriangle, Coins, TrendingUp, ShoppingBag, ArrowUpRight, ArrowDownRight, Clock, Plus, Barcode } from 'lucide-react';
import { DashboardStats, Language, User, BusinessType } from '../types';
import { getTranslation } from '../i18n';
import { MonthlyTrafficChart } from './MonthlyTrafficChart';

interface DashboardProps {
  stats: DashboardStats;
  language: Language;
  user: User;
  businessType?: BusinessType | null;
  currency?: string;
  onNavigate: (tab: string) => void;
  onOpenRestock: () => void;
  onOpenAddProduct: () => void;
  onOpenScanner: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  stats,
  language,
  user,
  businessType = 'retail',
  currency = 'MAD',
  onNavigate,
  onOpenRestock,
  onOpenAddProduct,
  onOpenScanner,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const businessTypeMeta: Record<BusinessType, { label: string; subtitle: string; primary: string; focus: string[] }> = {
    cafe: {
      label: language === 'ar' ? 'مقهى' : language === 'fr' ? 'Café' : 'Café',
      subtitle: language === 'ar' ? 'قهوة، حلويات، ومشروبات ساخنة' : language === 'fr' ? 'Café, pâtisseries et boissons chaudes' : 'Coffee, pastries, and hot drinks',
      primary: language === 'ar' ? 'مخزون المقهى' : language === 'fr' ? 'Gestion café' : 'Café operations',
      focus: ['قهوة', 'حلويات', 'مشروبات', 'سندويشات'],
    },
    restaurant: {
      label: language === 'ar' ? 'مطعم' : language === 'fr' ? 'Restaurant' : 'Restaurant',
      subtitle: language === 'ar' ? 'أطباق، مقبلات، ومبيعات الخدمة السريعة' : language === 'fr' ? 'Plats, entrées et service rapide' : 'Meals, starters, and quick service',
      primary: language === 'ar' ? 'لوحة مطعم' : language === 'fr' ? 'Tableau restaurant' : 'Restaurant dashboard',
      focus: ['مشروبات', 'طبق رئيسي', 'مقبلات', 'حلويات'],
    },
    retail: {
      label: language === 'ar' ? 'متجر بيع' : language === 'fr' ? 'Boutique' : 'Retail store',
      subtitle: language === 'ar' ? 'منتجات متنوعة وسوق يومي' : language === 'fr' ? 'Produits variés et ventes quotidiennes' : 'Mixed products and daily sales',
      primary: language === 'ar' ? 'لوحة المتجر' : language === 'fr' ? 'Tableau boutique' : 'Retail dashboard',
      focus: ['ملابس', 'إلكترونيات', 'تجميل', 'منزل'],
    },
    pharmacy: {
      label: language === 'ar' ? 'صيدلية' : language === 'fr' ? 'Pharmacie' : 'Pharmacy',
      subtitle: language === 'ar' ? 'أدوية، عناية، ومستلزمات صحية' : language === 'fr' ? 'Médicaments, soins et produits de santé' : 'Medicine, care, and wellness items',
      primary: language === 'ar' ? 'لوحة الصيدلية' : language === 'fr' ? 'Tableau pharmacie' : 'Pharmacy dashboard',
      focus: ['أدوية', 'عناية', 'مستلزمات', 'مكملات'],
    },
  };

  const typeMeta = businessTypeMeta[businessType] || businessTypeMeta.retail;
  const isNewStore = stats.total_products === 0;

  return (
    <div className="space-y-5">
      
      {/* Bento Featured Hero Card & Quick Actions Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Main Bento Hero Overview Card */}
        <div className="lg:col-span-8 bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 sm:p-7 relative overflow-hidden flex flex-col justify-between shadow-lg text-white">
          <div className="z-10">
            <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
              <span className="inline-block px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-widest border border-indigo-500/30">
                {user.role === 'owner' ? t('owner') : t('employee')}
              </span>
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-[10px] font-bold uppercase tracking-widest border border-emerald-500/30">
                {typeMeta.label}
              </span>
            </div>
            
            <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">
              {language === 'ar' 
                ? `مرحباً ${user.full_name}`
                : language === 'fr'
                ? `Bienvenue ${user.full_name}`
                : `Welcome, ${user.full_name}`}
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm mt-2 max-w-xl font-medium">
              {typeMeta.primary} • {typeMeta.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-6 border-t border-slate-700 z-10">
            <div className="flex gap-6 flex-wrap">
              <div>
                <p className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
                  {language === 'ar' ? 'قيمة المخزون' : language === 'fr' ? 'Valeur du Stock' : 'Inventory Value'}
                </p>
                <div className="text-xl sm:text-2xl font-bold text-amber-300 tracking-tight mt-0.5">
                  {stats.total_inventory_value.toLocaleString()}
                  <span className="text-xs font-normal text-slate-300 ml-1">{currency}</span>
                </div>
              </div>

              <div>
                <p className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
                  {language === 'ar' ? 'هامش الربح' : language === 'fr' ? 'Marge Bénéfice' : 'Profit Margin'}
                </p>
                <div className="text-xl sm:text-2xl font-bold text-emerald-300 tracking-tight mt-0.5">
                  +{stats.total_estimated_profit.toLocaleString()}
                  <span className="text-xs font-normal text-slate-300 ml-1">{currency}</span>
                </div>
              </div>

              <div>
                <p className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
                  {language === 'ar' ? 'الفئات' : language === 'fr' ? 'Catégories' : 'Categories'}
                </p>
                <div className="text-xs sm:text-sm font-semibold text-slate-200 tracking-tight mt-0.5">
                  {typeMeta.focus.join(' • ')}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('pos')}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-lg shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{t('pos')}</span>
              </button>
              <button
                onClick={onOpenRestock}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition"
              >
                <Plus className="w-4 h-4" />
                {t('record_movement')}
              </button>
            </div>
          </div>

          {/* Decorative blur glow */}
          <div className="absolute -top-32 -right-32 w-80 h-80 bg-indigo-600 rounded-full blur-[120px] opacity-20 pointer-events-none"></div>
        </div>

        {/* Quick Actions Column */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          
          <button
            onClick={onOpenScanner}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between hover:border-indigo-400 hover:bg-indigo-50/30 shadow-sm transition-all cursor-pointer group text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors flex-shrink-0">
                <Barcode className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{t('scan_barcode')}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {language === 'ar' ? 'مسح سريع' : language === 'fr' ? 'Scanner rapide' : 'Quick scan'}
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 transition-colors flex-shrink-0" />
          </button>

          <button
            onClick={onOpenAddProduct}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between hover:border-amber-400 hover:bg-amber-50/30 shadow-sm transition-all cursor-pointer group text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors flex-shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{t('add_product')}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {language === 'ar' ? 'منتج جديد' : language === 'fr' ? 'Nouveau produit' : 'New item'}
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-amber-600 transition-colors flex-shrink-0" />
          </button>

          <button
            onClick={() => onNavigate('movements')}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between hover:border-slate-400 hover:bg-slate-50 shadow-sm transition-all cursor-pointer group text-left sm:col-span-2 lg:col-span-1"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 group-hover:bg-slate-900 group-hover:text-white transition-colors flex-shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{t('movements')}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {language === 'ar' ? 'السجل الكامل' : language === 'fr' ? 'Historique' : 'Full log'}
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-slate-900 transition-colors flex-shrink-0" />
          </button>

        </div>

      </div>

      {/* KPI Stats Grid - Consolidated & Improved */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        
        {/* Total Products Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-indigo-300 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('total_products')}</span>
            <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
              <Package className="w-4 h-4" />
            </div>
          </div>
          {stats.total_products === 0 ? (
            <div className="space-y-2">
              <p className="text-2xl font-black text-slate-400">—</p>
              <p className="text-xs text-slate-500">{t('empty_products')}</p>
              <button
                onClick={onOpenAddProduct}
                className="text-xs font-bold text-blue-600 hover:underline mt-2"
              >
                {t('start_onboarding')} →
              </button>
            </div>
          ) : (
            <>
              <div className="text-3xl font-black text-slate-900 tracking-tight">{stats.total_products}</div>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                {language === 'ar' ? 'منتجات نشطة' : language === 'fr' ? 'Produits actifs' : 'Active products'}
              </p>
            </>
          )}
        </div>

        {/* Low Stock Warning Card */}
        <div
          onClick={() => onNavigate('products')}
          className={`p-4 rounded-xl border cursor-pointer transition shadow-sm ${
            stats.low_stock_count > 0
              ? 'bg-rose-50 border-rose-200 hover:border-rose-300'
              : 'bg-white border-slate-200 hover:border-indigo-300'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('low_stock_warning')}</span>
            <div className={`p-2 rounded-lg ${stats.low_stock_count > 0 ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-3xl font-black tracking-tight ${stats.low_stock_count > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
            {stats.low_stock_count === 0 ? '—' : stats.low_stock_count}
          </div>
          <p className="text-xs font-medium text-slate-500 mt-1">
            {stats.low_stock_count > 0 
              ? language === 'ar' ? 'منتجات بحاجة تزويد' : language === 'fr' ? 'Produits à réapprovisionner' : 'Need restocking'
              : t('no_low_stock')
            }
          </p>
        </div>

        {/* Profit Margin Card (Consolidated - removed redundant Inventory Value card) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:border-emerald-300 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {language === 'ar' ? 'هامش الربح' : language === 'fr' ? 'Marge Bénéfice' : 'Profit Margin'}
            </span>
            <div className="p-2 rounded-lg bg-emerald-100 text-emerald-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          {stats.total_estimated_profit === 0 && stats.total_products === 0 ? (
            <div className="space-y-2">
              <p className="text-2xl font-black text-slate-400">—</p>
              <p className="text-xs text-slate-500 leading-tight">
                {language === 'ar' ? 'سيظهر بعد تسجيل أول منتج' : language === 'fr' ? 'S\'affichera après le 1er produit' : 'Shows after first product'}
              </p>
            </div>
          ) : (
            <>
              <div className="text-2xl font-black text-emerald-600 tracking-tight">
                +{stats.total_estimated_profit.toLocaleString()}
                <span className="text-xs font-normal text-slate-500 ml-1">{currency}</span>
              </div>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                {language === 'ar' ? 'إجمالي الهامش المتوقع' : language === 'fr' ? 'Marge totale estimée' : 'Total expected margin'}
              </p>
            </>
          )}
        </div>

      </div>

      {/* Monthly Traffic Chart - Only show if data exists, hide for empty stores */}
      {stats.monthly_traffic && stats.monthly_traffic.some(m => m.sales_count > 0 || m.total_revenue > 0) && (
        <MonthlyTrafficChart
          data={stats.monthly_traffic}
          language={language}
          currency={currency}
        />
      )}

      {/* Main Grid: Low Stock Alerts & Recent Movements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* Low Stock Items List */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              {language === 'ar' ? 'تنبيهات المخزون المنخفض' : language === 'fr' ? 'Alertes Stock Bas' : 'Low Stock Alerts'}
            </h3>
            {stats.low_stock_products.length > 0 && (
              <button
                onClick={() => onNavigate('products')}
                className="text-xs text-indigo-600 hover:underline font-bold"
              >
                {language === 'ar' ? 'عرض الكل' : language === 'fr' ? 'Voir tout' : 'View All'}
              </button>
            )}
          </div>

          {stats.low_stock_products.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm text-slate-500 font-medium">
                {stats.total_products === 0
                  ? t('empty_products')
                  : language === 'ar' ? 'جميع المنتجات متوفرة بكميات جيدة ✓' : language === 'fr' ? 'Tous les produits sont bien approvisionnés ✓' : 'All products well-stocked ✓'
                }
              </p>
              {stats.total_products === 0 && (
                <button
                  onClick={onOpenAddProduct}
                  className="text-xs font-bold text-blue-600 hover:underline mt-2"
                >
                  {t('start_onboarding')} →
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {stats.low_stock_products.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded-lg border border-slate-200 flex items-center justify-between transition-colors"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{item.name}</div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5">{item.category_name || 'No category'}</div>
                  </div>
                  <div className="text-right rtl:text-left flex-shrink-0 ml-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                      {item.quantity} {language === 'ar' ? 'متبقي' : language === 'fr' ? 'restant' : 'left'}
                    </span>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {language === 'ar' ? `حد: ${item.low_stock_threshold}` : language === 'fr' ? `Seuil: ${item.low_stock_threshold}` : `Min: ${item.low_stock_threshold}`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Inventory Movements Log */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              {t('recent_activity')}
            </h3>
            {stats.recent_movements.length > 0 && (
              <button
                onClick={() => onNavigate('movements')}
                className="text-xs text-indigo-600 hover:underline font-bold"
              >
                {language === 'ar' ? 'عرض السجل الكامل' : language === 'fr' ? 'Voir l\'historique complet' : 'Full History'}
              </button>
            )}
          </div>

          {stats.recent_movements.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm text-slate-500 font-medium">
                {language === 'ar' ? 'لم تسجل حركات مخزون بعد' : language === 'fr' ? 'Aucun mouvement enregistré' : 'No activity yet'}
              </p>
              <p className="text-xs text-slate-400 mt-2">
                {language === 'ar' ? 'ستظهر الحركات عند تسجيل مبيعات أو تزويد المخزون' : language === 'fr' ? 'Les mouvements s\'afficheront lors des ventes ou réapprovisionnements' : 'Movements will appear as you record sales or restocks'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {stats.recent_movements.slice(0, 5).map((mov) => {
                const isPositive = mov.quantity_change > 0;
                return (
                  <div
                    key={mov.id}
                    className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded-lg border border-slate-200 flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`p-1.5 rounded-lg text-xs font-bold flex-shrink-0 ${
                          mov.type === 'sale'
                            ? 'bg-rose-100 text-rose-600'
                            : mov.type === 'restock'
                            ? 'bg-emerald-100 text-emerald-600'
                            : 'bg-amber-100 text-amber-600'
                        }`}
                      >
                        {isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{mov.product_name}</div>
                        <div className="text-[11px] text-slate-500 font-medium truncate">
                          {mov.user_name || 'System'} • {mov.note || (language === 'ar' ? mov.type : mov.type)}
                        </div>
                      </div>
                    </div>

                    <div className="text-right rtl:text-left flex-shrink-0 ml-3">
                      <span
                        className={`text-xs font-black ${
                          isPositive ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {isPositive ? '+' : ''}{mov.quantity_change}
                      </span>
                      <div className="text-[10px] text-slate-400">
                        {new Date(mov.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Onboarding Prompt for New Stores */}
      {isNewStore && (
        <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-xl p-6 text-center">
          <h3 className="text-sm font-bold text-slate-900 mb-2">
            {language === 'ar' ? '🎉 مرحباً بك في DukanFlow' : language === 'fr' ? '🎉 Bienvenue sur DukanFlow' : '🎉 Welcome to DukanFlow'}
          </h3>
          <p className="text-xs text-slate-600 mb-4">
            {language === 'ar'
              ? 'ابدأ الآن بإضافة المنتجات الأساسية لمحلك لمشاهدة إحصائيات شاملة وإدارة مخزونك بكفاءة.'
              : language === 'fr'
              ? 'Commencez à ajouter vos premiers produits pour gérer votre inventaire et suivre vos ventes.'
              : 'Start by adding your first products to manage your inventory and track sales.'
            }
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <button
              onClick={onOpenAddProduct}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition"
            >
              + {t('add_product')}
            </button>
            <button
              onClick={() => onNavigate('products')}
              className="px-4 py-2 bg-white text-indigo-600 text-xs font-bold rounded-lg border border-indigo-200 hover:bg-indigo-50 transition"
            >
              {t('products')}
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
