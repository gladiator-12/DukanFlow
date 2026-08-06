import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { TrendingUp, DollarSign, ShoppingBag, Calendar, Award, ArrowUpRight, ArrowDownRight, BarChart3, Layers } from 'lucide-react';
import { MonthlyTraffic, Language } from '../types';
import { getTranslation } from '../i18n';

interface MonthlyTrafficChartProps {
  data: MonthlyTraffic[];
  language: Language;
  currency?: string;
}

export const MonthlyTrafficChart: React.FC<MonthlyTrafficChartProps> = ({
  data,
  language,
  currency = 'MAD',
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const [metricView, setMetricView] = useState<'revenue' | 'volume'>('revenue');

  if (!data || data.length === 0) {
    return (
      <div className="p-8 bg-white border border-slate-200 rounded-[2rem] text-center text-xs text-slate-500 shadow-sm">
        لا توجد بيانات حركة شهريّة مسجلة بعد.
      </div>
    );
  }

  // Calculate Key Highlights
  const totalPeriodRevenue = data.reduce((acc, item) => acc + item.revenue, 0);
  const totalPeriodSales = data.reduce((acc, item) => acc + item.sales_count, 0);
  const avgMonthlyRevenue = Math.round(totalPeriodRevenue / data.length);

  // Peak Month
  const peakMonth = [...data].sort((a, b) => b.revenue - a.revenue)[0];

  // Month over month growth (last month vs previous month)
  let growthRate = 0;
  if (data.length >= 2) {
    const lastMonth = data[data.length - 1].revenue;
    const prevMonth = data[data.length - 2].revenue;
    if (prevMonth > 0) {
      growthRate = Math.round(((lastMonth - prevMonth) / prevMonth) * 100);
    } else if (lastMonth > 0) {
      growthRate = 100;
    }
  }

  // Custom Glassmorphism Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const item: MonthlyTraffic = payload[0].payload;
      return (
        <div className="bg-slate-900/95 text-white p-4 rounded-2xl border border-slate-800 shadow-2xl backdrop-blur-md min-w-[200px] text-xs space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800 font-bold text-slate-200">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              {item.month_name}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">{item.month}</span>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">المداخيل (Revenue):</span>
              <span className="font-bold text-emerald-400">{item.revenue.toLocaleString()} {currency}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">الربح الصافي (Profit):</span>
              <span className="font-bold text-indigo-300">+{item.profit.toLocaleString()} {currency}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">عدد الفواتير (Invoices):</span>
              <span className="font-bold text-white">{item.sales_count} فاتورة</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">الوحدات المباعة (Items):</span>
              <span className="font-bold text-amber-300">{item.items_sold} قطعة</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white border border-slate-200 rounded-[2rem] p-6 sm:p-7 shadow-sm space-y-6">
      
      {/* Header & View Mode Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                مخطط الحركة الشهري للمدير (Monthly Traffic Diagram)
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                استعراض تطور المبيعات، عدد الفواتير، وهامش الأرباح شهراً بشهر.
              </p>
            </div>
          </div>
        </div>

        {/* View Toggle Buttons */}
        <div className="inline-flex p-1 bg-slate-100 rounded-2xl border border-slate-200 self-start sm:self-auto">
          <button
            onClick={() => setMetricView('revenue')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              metricView === 'revenue'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>المداخيل والربح ({currency})</span>
          </button>
          <button
            onClick={() => setMetricView('volume')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              metricView === 'volume'
                ? 'bg-white text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>حجم الفواتير والقطع</span>
          </button>
        </div>
      </div>

      {/* Metric Summary Cards Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Total Period Revenue */}
        <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5 text-indigo-500" />
            مجموع المداخيل
          </span>
          <div className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
            {totalPeriodRevenue.toLocaleString()} <span className="text-xs font-normal text-slate-500">{currency}</span>
          </div>
        </div>

        {/* Monthly Average */}
        <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-blue-500" />
            المعدل الشهري
          </span>
          <div className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
            {avgMonthlyRevenue.toLocaleString()} <span className="text-xs font-normal text-slate-500">{currency}/شهر</span>
          </div>
        </div>

        {/* Peak Month */}
        <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-amber-500" />
            أعلى شهر حركة
          </span>
          <div className="text-sm font-black text-slate-900 truncate">
            {peakMonth?.month_name || '—'}
          </div>
          <div className="text-[10px] font-semibold text-emerald-600">
            {peakMonth?.revenue.toLocaleString()} {currency}
          </div>
        </div>

        {/* Month over Month Growth */}
        <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            نمو الشهر الأخير
          </span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-extrabold ${
                growthRate >= 0
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-100 text-rose-800 border border-rose-200'
              }`}
            >
              {growthRate >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
              {Math.abs(growthRate)}%
            </span>
            <span className="text-[10px] text-slate-500">مقارنة بالشهر السابق</span>
          </div>
        </div>

      </div>

      {/* Main Chart Canvas Container */}
      <div className="h-72 sm:h-80 w-full pt-4">
        <ResponsiveContainer width="100%" height="100%">
          {metricView === 'revenue' ? (
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="month_name"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: '#94a3b8' }}
                tickFormatter={(v) => `${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="top"
                align="right"
                wrapperStyle={{ fontSize: 11, fontWeight: 700, paddingBottom: 10 }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name={`المداخيل (${currency})`}
                stroke="#6366f1"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#revenueGradient)"
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
              <Area
                type="monotone"
                dataKey="profit"
                name={`الأرباح الصافية (${currency})`}
                stroke="#10b981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#profitGradient)"
              />
            </AreaChart>
          ) : (
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="month_name"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: '#94a3b8' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="top"
                align="right"
                wrapperStyle={{ fontSize: 11, fontWeight: 700, paddingBottom: 10 }}
              />
              <Bar
                dataKey="sales_count"
                name="عدد الفواتير المكتملة"
                fill="#6366f1"
                radius={[8, 8, 0, 0]}
                barSize={24}
              />
              <Bar
                dataKey="items_sold"
                name="إجمالي القطع المباعة"
                fill="#f59e0b"
                radius={[8, 8, 0, 0]}
                barSize={24}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

    </div>
  );
};
