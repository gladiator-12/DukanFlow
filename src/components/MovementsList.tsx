import React, { useState } from 'react';
import { History, ShieldCheck, Download, ArrowUpRight, ArrowDownRight, Search, Clock, Sliders } from 'lucide-react';
import { InventoryMovement, Language } from '../types';
import { getTranslation } from '../i18n';

interface MovementsListProps {
  movements: InventoryMovement[];
  language: Language;
  onExportCSV: () => void;
}

export const MovementsList: React.FC<MovementsListProps> = ({ movements, language, onExportCSV }) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');

  const filtered = movements.filter((m) => {
    const matchesSearch =
      (m.product_name && m.product_name.toLowerCase().includes(search.toLowerCase())) ||
      (m.user_name && m.user_name.toLowerCase().includes(search.toLowerCase())) ||
      (m.note && m.note.toLowerCase().includes(search.toLowerCase()));

    const matchesType = filterType === 'all' || m.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      
      {/* Header & Filter Controls */}
      <div className="bg-white p-5 rounded-[2rem] border border-slate-200 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('movements')}</h2>
            <p className="text-xs text-slate-500 font-medium">{t('append_only_notice')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          
          {/* Search */}
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 rtl:left-auto rtl:right-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالمنتج أو الموظف..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-8 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:bg-white transition"
            />
          </div>

          {/* Type Filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-700 rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-indigo-500 focus:bg-white transition"
          >
            <option value="all">جميع الحركات</option>
            <option value="sale">المبيعات (Sale)</option>
            <option value="restock">التزويد (Restock)</option>
            <option value="adjustment">تعديل (Adjustment)</option>
            <option value="archive">أرشفة (Archive)</option>
          </select>

          {/* Export CSV */}
          <button
            onClick={onExportCSV}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5 text-amber-600" />
            <span>CSV</span>
          </button>

        </div>

      </div>

      {/* Movements Table */}
      <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Clock className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">لا توجد حركات مسجلة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right rtl:text-right ltr:text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider">
                <tr>
                  <th className="py-4 px-5">{t('product_name')}</th>
                  <th className="py-4 px-5">{t('movement_type')}</th>
                  <th className="py-4 px-5">{t('quantity_change')}</th>
                  <th className="py-4 px-5">{t('user')}</th>
                  <th className="py-4 px-5">{t('note')}</th>
                  <th className="py-4 px-5">{t('date')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filtered.map((m) => {
                  const isPositive = m.quantity_change > 0;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition">
                      
                      {/* Product Name */}
                      <td className="py-4 px-5 font-bold text-slate-900">
                        {m.product_name || 'منتج محذوف'}
                      </td>

                      {/* Movement Type */}
                      <td className="py-4 px-5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                            m.type === 'sale'
                              ? 'bg-rose-100 text-rose-700 border border-rose-200'
                              : m.type === 'restock'
                              ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-100 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                          {m.type === 'sale'
                            ? t('sale')
                            : m.type === 'restock'
                            ? t('restock')
                            : m.type === 'adjustment'
                            ? t('adjustment')
                            : t('archive_movement')}
                        </span>
                      </td>

                      {/* Quantity Change */}
                      <td className="py-4 px-5 font-black text-sm">
                        <span className={isPositive ? 'text-emerald-600' : 'text-rose-600'}>
                          {isPositive ? `+${m.quantity_change}` : m.quantity_change}
                        </span>
                      </td>

                      {/* User */}
                      <td className="py-4 px-5 text-slate-700 font-semibold">
                        {m.user_name || 'النظام'}
                      </td>

                      {/* Note */}
                      <td className="py-4 px-5 text-slate-500 max-w-xs truncate">
                        {m.note || '—'}
                      </td>

                      {/* Date */}
                      <td className="py-4 px-5 text-slate-400 text-[11px] font-mono">
                        {new Date(m.created_at).toLocaleString()}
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
