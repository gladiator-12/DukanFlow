import React, { useState } from 'react';
import { Users, UserPlus, Shield, ShieldAlert, KeyRound, Mail, User as UserIcon } from 'lucide-react';
import { User, Language } from '../types';
import { getTranslation } from '../i18n';

interface StaffModalProps {
  users: User[];
  currentUser: User;
  language: Language;
  onAddEmployee: (data: { full_name: string; email: string; password: string }) => Promise<void>;
}

export const StaffModal: React.FC<StaffModalProps> = ({
  users,
  currentUser,
  language,
  onAddEmployee,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isOwner = currentUser.role === 'owner';

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      await onAddEmployee({ full_name: fullName.trim(), email: email.trim(), password });
      setSuccessMsg('تمت إضافة الموظف بنجاح إلى فريق المحل');
      setFullName('');
      setEmail('');
      setPassword('');
    } catch (err: any) {
      setError(err.message || 'Failed to add employee');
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
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">{t('staff_list')}</h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">{t('role_explanation')}</p>
          </div>
        </div>
      </div>

      {!isOwner && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 text-xs font-semibold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
          <span>إضافة موظفين جديدين متاح فقط لصاحب المحل.</span>
        </div>
      )}

      {/* Add Employee Form (Owner Only) */}
      {isOwner && (
        <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-4 flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-emerald-600" />
            {t('add_staff')}
          </h3>

          {error && (
            <div className="mb-3 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('full_name')}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="اسم الموظف"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('email')}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="emp@store.ma"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('password')}
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                />
              </div>

            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 transition"
            >
              {loading ? 'جاري الإضافة...' : 'إنشاء حساب موظف'}
            </button>
          </form>
        </div>
      )}

      {/* Staff List Table */}
      <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right rtl:text-right ltr:text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="py-4 px-5">{t('full_name')}</th>
                <th className="py-4 px-5">{t('email')}</th>
                <th className="py-4 px-5">{t('role')}</th>
                <th className="py-4 px-5">{t('date')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-4 px-5 font-bold text-slate-900 flex items-center gap-2">
                    <UserIcon className="w-4 h-4 text-slate-400" />
                    <span>{u.full_name}</span>
                  </td>
                  <td className="py-4 px-5 text-slate-600 font-mono text-[11px]">{u.email}</td>
                  <td className="py-4 px-5">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        u.role === 'owner'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {u.role === 'owner' ? <Shield className="w-3 h-3" /> : <KeyRound className="w-3 h-3" />}
                      {u.role === 'owner' ? t('owner') : t('employee')}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-slate-400 text-[11px]">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
