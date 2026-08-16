import React, { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  ShieldCheck,
  Plus,
  KeyRound,
  Trash2,
  LogIn,
  RefreshCw,
  Store,
  DollarSign,
  Package,
  X,
  CheckCircle2,
  AlertCircle,
  Crown
} from 'lucide-react';
import { User, Shop, Language, AuthResponse } from '../types';
import { getTranslation } from '../i18n';

interface ShopOverviewItem {
  shop: Shop;
  owner: User | null;
  employee_count: number;
  product_count: number;
  sales_count: number;
  total_revenue: number;
}

interface AdminOverviewData {
  total_shops: number;
  total_owners: number;
  total_employees: number;
  total_products: number;
  total_sales_count: number;
  total_platform_revenue: number;
  shops: ShopOverviewItem[];
}

interface AdminViewProps {
  token: string;
  language: Language;
  onSessionSwitch: (authData: AuthResponse) => void;
}

export const AdminView: React.FC<AdminViewProps> = ({ token, language, onSessionSwitch }) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [shopName, setShopName] = useState('');
  const [currency, setCurrency] = useState('MAD');
  const [businessType, setBusinessType] = useState('retail');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  // Reset Password Modal
  const [resetModalOwner, setResetModalOwner] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  // Fetch Overview Data
  const fetchOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch platform overview.');
      }
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, [token]);

  // Handle Create Shop & Owner
  const handleCreateShopAndOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch('/api/admin/shops', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          shop_name: shopName,
          business_type: businessType,
          currency,
          owner_full_name: ownerName,
          owner_email: ownerEmail,
          owner_password: ownerPassword,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create shop and owner.');

      setSuccessMsg(`تم إنشاء المحل "${shopName}" وحساب المالك (${ownerEmail}) بنجاح!`);
      setShowCreateModal(false);
      setShopName('');
      setBusinessType('retail');
      setOwnerName('');
      setOwnerEmail('');
      setOwnerPassword('');
      fetchOverview();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreateLoading(false);
    }
  };

  // Handle Reset Password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetModalOwner) return;
    setResetLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/reset-owner-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          owner_user_id: resetModalOwner.id,
          new_password: newPassword,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to reset password.');

      setSuccessMsg(`تم تحديث كلمة السر للمالك ${resetModalOwner.full_name} بنجاح.`);
      setResetModalOwner(null);
      setNewPassword('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setResetLoading(false);
    }
  };

  // Handle Delete Shop
  const handleDeleteShop = async (shopId: string, shopNameStr: string) => {
    if (!window.confirm(t('delete_shop_confirm') + `\n\nالمحل: ${shopNameStr}`)) return;

    setError(null);
    try {
      const res = await fetch(`/api/admin/shops/${shopId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete shop.');

      setSuccessMsg(`تم حذف المحل "${shopNameStr}" بنجاح.`);
      fetchOverview();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // Handle Switch Session to Owner
  const handleSwitchToOwner = async (ownerUserId: string) => {
    try {
      const res = await fetch('/api/admin/switch-owner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ owner_user_id: ownerUserId }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to switch owner session.');

      onSessionSwitch(json);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading && !data) {
    return (
      <div className="p-12 text-center text-slate-500 font-bold flex flex-col items-center justify-center gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-purple-600" />
        <span>جاري تحميل لوحة إدارة المنصة...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Platform Admin Banner */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-purple-500/20 text-purple-200 border border-purple-400/30 mb-2">
              <Crown className="w-4 h-4 text-amber-300" />
              <span>{t('admin_role')}</span>
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight">
              {t('admin_platform')}
            </h2>
            <p className="text-xs sm:text-sm text-purple-200/80 font-medium mt-1">
              إدارة المحلات التجارية، إنشاء حسابات المالكين، ومتابعة الأداء الشامل للمنصة
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={fetchOverview}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-2xl transition border border-white/10"
              title="تحديث البيانات"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-2xl shadow-lg transition flex items-center gap-2 text-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{t('create_owner_and_shop')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Success or Error Alerts */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-600 hover:underline text-[11px]">
            إغلاق
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-600 hover:underline text-[11px]">
            إغلاق
          </button>
        </div>
      )}

      {/* Metric Cards */}
      {data && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-500">{t('total_shops')}</p>
              <p className="text-xl font-black text-slate-900">{data.total_shops}</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-500">{t('total_owners')}</p>
              <p className="text-xl font-black text-slate-900">{data.total_owners}</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-500">إجمالي الموظفين</p>
              <p className="text-xl font-black text-slate-900">{data.total_employees}</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-500">مبيعات المنصة</p>
              <p className="text-xl font-black text-indigo-600">
                {data.total_platform_revenue.toFixed(2)} MAD
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Shops Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-purple-600" />
            <h3 className="font-extrabold text-base text-slate-900">
              قائمة المحلات والمالكين المسجلين بالمنصة
            </h3>
          </div>
          <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-bold">
            {data?.shops.length || 0} محلات
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right rtl:text-right ltr:text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-5">المحل والتاريخ</th>
                <th className="py-3 px-5">صاحب المحل (Owner)</th>
                <th className="py-3 px-5">المنتجات والموظفين</th>
                <th className="py-3 px-5">المبيعات الإجمالية</th>
                <th className="py-3 px-5 text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {data?.shops.map((item) => (
                <tr key={item.shop.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-4 px-5">
                    <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <Store className="w-4 h-4 text-purple-600 shrink-0" />
                      <span>{item.shop.name}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      تاريخ الإنشاء: {new Date(item.shop.created_at).toLocaleDateString('ar-MA')} | {item.shop.currency}
                    </div>
                  </td>

                  <td className="py-4 px-5">
                    {item.owner ? (
                      <div>
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>{item.owner.full_name}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {item.owner.email}
                        </div>
                      </div>
                    ) : (
                      <span className="text-rose-500 font-bold">لا يوجد مالك مرتبط</span>
                    )}
                  </td>

                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3 text-slate-600">
                      <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md font-bold">
                        <Package className="w-3 h-3 text-indigo-600" />
                        {item.product_count} منتجات
                      </span>
                      <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md font-bold">
                        <Users className="w-3 h-3 text-emerald-600" />
                        {item.employee_count} موظفين
                      </span>
                    </div>
                  </td>

                  <td className="py-4 px-5">
                    <span className="font-black text-indigo-600 text-xs">
                      {item.total_revenue.toFixed(2)} {item.shop.currency}
                    </span>
                    <div className="text-[10px] text-slate-400">
                      ({item.sales_count} فواتير ناجحة)
                    </div>
                  </td>

                  <td className="py-4 px-5">
                    <div className="flex items-center justify-center gap-1.5">
                      {item.owner && (
                        <>
                          <button
                            onClick={() => handleSwitchToOwner(item.owner!.id)}
                            className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl border border-indigo-200 text-[11px] transition flex items-center gap-1"
                            title="الدخول بصفتك صاحب المحل لإعداده"
                          >
                            <LogIn className="w-3.5 h-3.5" />
                            <span>{t('login_as_owner')}</span>
                          </button>

                          <button
                            onClick={() => {
                              setResetModalOwner(item.owner);
                              setNewPassword('');
                            }}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition border border-slate-200"
                            title="تغيير كلمة سر المالك"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => handleDeleteShop(item.shop.id, item.shop.name)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition border border-rose-200"
                        title="حذف المحل"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE SHOP & OWNER MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    {t('create_owner_and_shop')}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    قم بتعيين اسم المحل وتفاصيل حساب المالك المسؤول عنه
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateShopAndOwner} className="space-y-4">
              <div className="p-3.5 bg-purple-50/50 border border-purple-100 rounded-2xl space-y-3">
                <p className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-purple-600" />
                  <span>معلومات المحل التجاري:</span>
                </p>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {t('shop_name')} *
                    </label>
                    <input
                      type="text"
                      required
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder="مثال: سوبرماركت الأمل"
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-purple-600 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      العملة
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 px-2 text-slate-900 text-xs font-bold focus:outline-none focus:border-purple-600 transition"
                    >
                      <option value="MAD">MAD (درهم)</option>
                      <option value="DZD">DZD (دينار)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {t('business_type')} *
                  </label>
                  <select
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-slate-900 text-xs font-bold focus:outline-none focus:border-purple-600 transition"
                  >
                    <option value="cafe">{t('business_type_cafe')}</option>
                    <option value="restaurant">{t('business_type_restaurant')}</option>
                    <option value="retail">{t('business_type_retail')}</option>
                    <option value="pharmacy">{t('business_type_pharmacy')}</option>
                  </select>
                  <p className="text-[10px] text-slate-500 mt-1">{t('business_type_desc')}</p>
                </div>
              </div>

              <div className="p-3.5 bg-amber-50/50 border border-amber-100 rounded-2xl space-y-3">
                <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <span>تفاصيل حساب صاحب المحل (Owner):</span>
                </p>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {t('shop_owner_name')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="الاسم الكامل للمالك"
                    className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-purple-600 transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {t('owner_email')} *
                  </label>
                  <input
                    type="email"
                    required
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="owner@shop.com"
                    className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-purple-600 transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {t('owner_password')} *
                  </label>
                  <input
                    type="password"
                    required
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    placeholder="•••••••• (6 أحرف على الأقل)"
                    className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-purple-600 transition"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs shadow-md transition flex items-center gap-1.5"
                >
                  {createLoading ? 'جاري الإنشاء...' : 'إنشاء المحل وحساب المالك'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetModalOwner && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-purple-600" />
                <span>{t('reset_owner_password')}</span>
              </h3>
              <button
                onClick={() => setResetModalOwner(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 mb-3 font-medium">
              تغيير كلمة السر للمالك: <strong className="text-slate-900">{resetModalOwner.full_name}</strong> ({resetModalOwner.email})
            </p>

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  كلمة السر الجديدة
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-900 text-xs font-medium focus:outline-none focus:border-purple-600 transition"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetModalOwner(null)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs shadow-md transition"
                >
                  {resetLoading ? 'جاري التحديث...' : 'تحديث كلمة السر'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
