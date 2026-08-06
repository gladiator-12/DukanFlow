import React from 'react';
import { Package, AlertTriangle, Coins, TrendingUp, ShoppingBag, ArrowUpRight, ArrowDownRight, Clock, Plus, Barcode, FileText } from 'lucide-react';
import { DashboardStats, Language, User } from '../types';
import { getTranslation } from '../i18n';
import { MonthlyTrafficChart } from './MonthlyTrafficChart';

interface DashboardProps {
  stats: DashboardStats;
  language: Language;
  user: User;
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
  currency = 'MAD',
  onNavigate,
  onOpenRestock,
  onOpenAddProduct,
  onOpenScanner,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  return (
    <div className="space-y-6">
      
      {/* Bento Featured Hero Card & Quick Actions Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Main Bento Hero Overview Card */}
        <div className="lg:col-span-8 bg-slate-900 rounded-[2rem] p-6 sm:p-8 relative overflow-hidden flex flex-col justify-between shadow-xl text-white">
          <div className="z-10">
            <div className="flex items-center justify-between mb-4">
              <span className="inline-block px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-widest border border-indigo-500/30">
                {user.role === 'owner' ? t('owner') : t('employee')} Workspace
              </span>
              <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                مباشر اليوم
              </span>
            </div>
            
            <h2 className="text-2xl sm:text-3xl font-light text-white leading-tight">
              أهلاً وسهلاً بك، <span className="font-bold">{user.full_name}</span>. نشاط المحل تحت السيطرة.
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm mt-2 max-w-xl">
              تتبع المنتجات والمخزون، تسجيل حركات المبيعات والسلع الواردة، ومتابعة الأرباح بسهولة.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-6 border-t border-slate-800 z-10">
            <div>
              <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">قيمة المخزون الإجمالية</p>
              <div className="text-2xl sm:text-3xl font-bold text-amber-400 tracking-tight mt-0.5">
                {stats.total_inventory_value.toLocaleString()} <span className="text-xs font-normal text-slate-300">MAD</span>
              </div>
            </div>

            <div>
              <p className="text-slate-400 text-xs font-medium uppercase tracking-wider">الربح المتوقع</p>
              <div className="text-2xl sm:text-3xl font-bold text-emerald-400 tracking-tight mt-0.5">
                +{stats.total_estimated_profit.toLocaleString()} <span className="text-xs font-normal text-slate-300">MAD</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('pos')}
                className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-xl shadow-lg shadow-emerald-500/20 flex items-center gap-1.5 transition"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{t('pos')}</span>
              </button>
              <button
                onClick={onOpenRestock}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4" />
                {t('record_movement')}
              </button>
            </div>
          </div>

          {/* Decorative Bento blur glow */}
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-600 rounded-full blur-[100px] opacity-25"></div>
        </div>

        {/* Bento Quick Actions Column */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          
          <div
            onClick={onOpenScanner}
            className="bg-white border border-slate-200 rounded-[1.5rem] p-5 flex items-center justify-between hover:border-indigo-400 shadow-sm transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <Barcode className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{t('scan_barcode')}</p>
                <p className="text-[11px] text-slate-500">كاميرا الهاتف أو القارئ</p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
          </div>

          <div
            onClick={onOpenAddProduct}
            className="bg-white border border-slate-200 rounded-[1.5rem] p-5 flex items-center justify-between hover:border-indigo-400 shadow-sm transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{t('add_product')}</p>
                <p className="text-[11px] text-slate-500">إضافة سلعة جديدة للمخزن</p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-colors" />
          </div>

          <div
            onClick={() => onNavigate('movements')}
            className="bg-white border border-slate-200 rounded-[1.5rem] p-5 flex items-center justify-between hover:border-indigo-400 shadow-sm transition-all cursor-pointer group sm:col-span-2 lg:col-span-1"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-700 group-hover:bg-slate-900 group-hover:text-white transition-colors">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{t('movements')}</p>
                <p className="text-[11px] text-slate-500">استعراض السجل والتقرير</p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-slate-900 transition-colors" />
          </div>

        </div>

      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Products */}
        <div className="bg-white border border-slate-200 rounded-[1.5rem] p-5 shadow-sm hover:border-indigo-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('total_products')}</span>
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-slate-900 tracking-tight">{stats.total_products}</div>
          <div className="mt-1 text-xs text-slate-500 flex items-center gap-1 font-medium">
            <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
            <span>منتجات نشطة فـالمخزن</span>
          </div>
        </div>

        {/* Low Stock Warning */}
        <div
          onClick={() => onNavigate('products')}
          className={`p-5 rounded-[1.5rem] border cursor-pointer transition shadow-sm ${
            stats.low_stock_count > 0
              ? 'bg-rose-50 border-rose-200 hover:border-rose-300'
              : 'bg-white border-slate-200 hover:border-indigo-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('low_stock_warning')}</span>
            <div className={`p-2.5 rounded-xl ${stats.low_stock_count > 0 ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className={`mt-3 text-3xl font-black tracking-tight ${stats.low_stock_count > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
            {stats.low_stock_count}
          </div>
          <div className="mt-1 text-xs font-medium text-slate-500">
            {stats.low_stock_count > 0 ? 'منتجات قاربت على النفاد ⚠️' : t('no_low_stock')}
          </div>
        </div>

        {/* Total Inventory Value */}
        <div className="bg-white border border-slate-200 rounded-[1.5rem] p-5 shadow-sm hover:border-indigo-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('inventory_value')}</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900 tracking-tight">
            {stats.total_inventory_value.toLocaleString()} <span className="text-xs font-normal text-slate-500">MAD</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 font-medium">
            القيمة الإجمالية بسعر البيع
          </div>
        </div>

        {/* Estimated Profit */}
        <div className="bg-white border border-slate-200 rounded-[1.5rem] p-5 shadow-sm hover:border-indigo-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('estimated_profit')}</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-black text-emerald-600 tracking-tight">
            +{stats.total_estimated_profit.toLocaleString()} <span className="text-xs font-normal text-slate-500">MAD</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 font-medium">
            هامش الربح المتوقع (البيع - التكلفة)
          </div>
        </div>

      </div>

      {/* Monthly Traffic Diagram for Manager */}
      {stats.monthly_traffic && (
        <MonthlyTrafficChart
          data={stats.monthly_traffic}
          language={language}
          currency={currency}
        />
      )}

      {/* Main Grid: Low Stock Alerts & Recent Movements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Low Stock Items List */}
        <div className="bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              منتجات خافضة الكمية (Low Stock Alert)
            </h3>
            <button
              onClick={() => onNavigate('products')}
              className="text-xs text-indigo-600 hover:underline font-bold"
            >
              عرض الكل
            </button>
          </div>

          {stats.low_stock_products.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              {t('no_low_stock')}
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.low_stock_products.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 bg-slate-50 hover:bg-slate-100/80 rounded-2xl border border-slate-200 flex items-center justify-between transition-colors"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{item.name}</div>
                    <div className="text-[11px] text-slate-500 font-medium">{item.category_name}</div>
                  </div>
                  <div className="text-right rtl:text-left">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                      {item.quantity} متبقي
                    </span>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      حد التنبيه: {item.low_stock_threshold}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Inventory Movements Log */}
        <div className="bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              {t('recent_activity')}
            </h3>
            <button
              onClick={() => onNavigate('movements')}
              className="text-xs text-indigo-600 hover:underline font-bold"
            >
              عرض السجل الكامل
            </button>
          </div>

          {stats.recent_movements.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              لا توجد حركات مسجلة مؤخراً
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.recent_movements.map((mov) => {
                const isPositive = mov.quantity_change > 0;
                return (
                  <div
                    key={mov.id}
                    className="p-3.5 bg-slate-50 hover:bg-slate-100/80 rounded-2xl border border-slate-200 flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-xl text-xs font-bold ${
                          mov.type === 'sale'
                            ? 'bg-rose-100 text-rose-600'
                            : mov.type === 'restock'
                            ? 'bg-emerald-100 text-emerald-600'
                            : 'bg-amber-100 text-amber-600'
                        }`}
                      >
                        {isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900">{mov.product_name}</div>
                        <div className="text-[11px] text-slate-500 font-medium flex items-center gap-2">
                          <span>{mov.user_name}</span>
                          <span>•</span>
                          <span>{mov.note || mov.type}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right rtl:text-left">
                      <span
                        className={`text-xs font-black ${
                          isPositive ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {isPositive ? `+${mov.quantity_change}` : mov.quantity_change}
                      </span>
                      <div className="text-[10px] text-slate-400 mt-0.5">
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

    </div>
  );
};
