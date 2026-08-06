import React, { useState } from 'react';
import { Receipt, Search, Calendar, User, Phone, CreditCard, Printer, Ban, AlertCircle, DollarSign, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Sale, User as UserType, Language } from '../types';
import { getTranslation } from '../i18n';

interface SalesHistoryListProps {
  sales: Sale[];
  currentUser: UserType;
  currency: string;
  language: Language;
  onSelectSaleForPrint: (sale: Sale) => void;
  onCancelSale: (saleId: string) => Promise<void>;
}

export const SalesHistoryList: React.FC<SalesHistoryListProps> = ({
  sales,
  currentUser,
  currency,
  language,
  onSelectSaleForPrint,
  onCancelSale,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filter sales list locally
  const filteredSales = sales.filter((s) => {
    // Date filter
    const saleDate = new Date(s.created_at);
    const now = new Date();

    if (dateFilter === 'today') {
      if (saleDate.toDateString() !== now.toDateString()) return false;
    } else if (dateFilter === 'week') {
      const diffDays = (now.getTime() - saleDate.getTime()) / (1000 * 3600 * 24);
      if (diffDays > 7) return false;
    } else if (dateFilter === 'month') {
      if (saleDate.getMonth() !== now.getMonth() || saleDate.getFullYear() !== now.getFullYear()) return false;
    }

    // Search query filter
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.invoice_number.toLowerCase().includes(q) ||
      (s.customer_name && s.customer_name.toLowerCase().includes(q)) ||
      (s.customer_phone && s.customer_phone.toLowerCase().includes(q))
    );
  });

  const completedSales = filteredSales.filter((s) => s.status === 'completed');
  const totalRevenue = completedSales.reduce((sum, s) => sum + s.total, 0);

  const handleCancelClick = async (sale: Sale) => {
    if (currentUser.role !== 'owner') {
      alert('إلغاء الفواتير محصور في صاحب المحل فقط.');
      return;
    }

    if (!window.confirm(t('cancel_invoice_confirm'))) {
      return;
    }

    try {
      setCancellingId(sale.id);
      setErrorMsg(null);
      await onCancelSale(sale.id);
    } catch (err: any) {
      setErrorMsg(err.message || 'فشل إلغاء الفاتورة.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-emerald-600 text-white rounded-2xl flex items-center justify-center font-bold shadow-lg shadow-emerald-600/20">
            <Receipt className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">{t('sales_list')}</h2>
            <p className="text-xs text-slate-500 font-medium">استعراض وإعادة طباعة فواتير المبيعات مع إمكانية الإلغاء</p>
          </div>
        </div>

        {/* Revenue Summary Badge */}
        <div className="bg-slate-900 text-white px-5 py-3 rounded-2xl flex items-center gap-4 self-start sm:self-auto shadow-md">
          <div>
            <span className="text-[10px] text-slate-400 block font-bold uppercase">{t('total_amount')}</span>
            <span className="text-lg font-black text-amber-400">{totalRevenue.toFixed(2)} {currency}</span>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <span className="text-[10px] text-slate-400 block font-bold uppercase">عدد الفواتير</span>
            <span className="text-lg font-black text-white">{completedSales.length}</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Search Bar */}
          <div className="relative w-full md:w-96">
            <Search className="w-5 h-5 absolute right-3.5 rtl:right-3.5 ltr:left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('search_invoices')}
              className="w-full pr-11 rtl:pr-11 ltr:pl-11 pl-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
            />
          </div>

          {/* Date Filters */}
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200 text-xs font-bold w-full md:w-auto justify-stretch">
            {(['all', 'today', 'week', 'month'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setDateFilter(filter)}
                className={`flex-1 md:flex-none px-4 py-2 rounded-xl transition ${
                  dateFilter === filter
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {filter === 'all' && t('filter_all')}
                {filter === 'today' && t('filter_today')}
                {filter === 'week' && t('filter_week')}
                {filter === 'month' && t('filter_month')}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

      </div>

      {/* Sales Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right rtl:text-right ltr:text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <th className="p-4">{t('invoice_number')}</th>
                <th className="p-4">{t('invoice_date')}</th>
                <th className="p-4">{t('customer_name')}</th>
                <th className="p-4">{t('seller')}</th>
                <th className="p-4">{t('payment_method')}</th>
                <th className="p-4">{t('total_amount')}</th>
                <th className="p-4">{t('status')}</th>
                <th className="p-4 text-center">{t('actions')}</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-400 font-medium">
                    لا توجد فواتير مطابقة لخيارات البحث والتصفية.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50/80 transition">
                    
                    {/* Invoice Number */}
                    <td className="p-4 font-black text-indigo-600 dir-ltr text-right rtl:text-right">
                      {sale.invoice_number}
                    </td>

                    {/* Date */}
                    <td className="p-4 text-slate-600 font-medium">
                      {new Date(sale.created_at).toLocaleString(
                        language === 'ar' ? 'ar-MA' : 'fr-FR',
                        { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
                      )}
                    </td>

                    {/* Customer Info */}
                    <td className="p-4 text-slate-900 font-bold">
                      {sale.customer_name ? (
                        <div>
                          <span>{sale.customer_name}</span>
                          {sale.customer_phone && (
                            <span className="block text-[10px] text-slate-400 dir-ltr text-right font-mono">
                              {sale.customer_phone}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 font-normal">عميل عام</span>
                      )}
                    </td>

                    {/* Seller */}
                    <td className="p-4 text-slate-700">{sale.user_name || '—'}</td>

                    {/* Payment Method */}
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 capitalize border border-slate-200">
                        {sale.payment_method === 'cash' ? t('payment_cash') : sale.payment_method === 'card' ? t('payment_card') : t('payment_credit')}
                      </span>
                    </td>

                    {/* Total Amount */}
                    <td className="p-4 font-black text-slate-900 text-sm">
                      {sale.total.toFixed(2)} {currency}
                    </td>

                    {/* Status */}
                    <td className="p-4">
                      {sale.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{t('status_completed')}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                          <ShieldAlert className="w-3 h-3" />
                          <span>{t('status_cancelled')}</span>
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        
                        {/* Reprint Button */}
                        <button
                          onClick={() => onSelectSaleForPrint(sale)}
                          className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl transition flex items-center gap-1.5"
                          title={t('reprint_invoice')}
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{t('reprint_invoice')}</span>
                        </button>

                        {/* Cancel Invoice Button (Owner only) */}
                        {sale.status === 'completed' && currentUser.role === 'owner' && (
                          <button
                            onClick={() => handleCancelClick(sale)}
                            disabled={cancellingId === sale.id}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition flex items-center gap-1.5"
                            title={t('cancel_invoice')}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">
                              {cancellingId === sale.id ? 'جاري الإلغاء...' : t('cancel_invoice')}
                            </span>
                          </button>
                        )}

                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
