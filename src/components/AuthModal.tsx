import React, { useState } from 'react';
import { Store, UserCheck, Shield, KeyRound, Sparkles, Building2, UserPlus, ArrowRight, Crown } from 'lucide-react';
import { Language, AuthResponse } from '../types';
import { getTranslation } from '../i18n';

interface AuthModalProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onSuccess: (authData: AuthResponse) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ language, onLanguageChange, onSuccess }) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [shopName, setShopName] = useState('');
  
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = isRegister ? '/api/register' : '/api/login';
      const payload = isRegister
        ? { shop_name: shopName, full_name: fullName, email, password }
        : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication request failed.');
      }

      onSuccess(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo Login Helper
  const handleDemoLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password123');
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmail, password: 'password123' }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Demo login failed');
      onSuccess(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative">
      
      {/* Top Language Switcher */}
      <div className="absolute top-6 right-6 rtl:right-auto rtl:left-6 flex items-center space-x-1.5 rtl:space-x-reverse bg-white border border-slate-200 shadow-sm rounded-xl p-1.5">
        {(['ar', 'fr', 'en'] as Language[]).map((lang) => (
          <button
            key={lang}
            onClick={() => onLanguageChange(lang)}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
              language === lang ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {lang === 'ar' ? '🇲🇦 العربية' : lang === 'fr' ? 'FR' : 'EN'}
          </button>
        ))}
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-xl shadow-indigo-600/30">
            <Store className="w-9 h-9" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          DukanFlow - منصة تسيير المحل
        </h2>
        <p className="mt-1 text-center text-xs sm:text-sm text-slate-500 font-medium">
          {t('app_subtitle')}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 rounded-[2.5rem] border border-slate-200 sm:px-10">
          
          {error && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {error}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            {isRegister && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('shop_name')}
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 rtl:left-auto rtl:right-3 top-3" />
                    <input
                      type="text"
                      required
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder="مثال: متجر السلام"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-9 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('full_name')}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="الاسم والنسب"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3.5 text-slate-900 placeholder-slate-400 text-xs font-medium focus:outline-none focus:border-indigo-600 focus:bg-white transition"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('email')}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/20 text-xs transition flex items-center justify-center gap-2"
            >
              {loading ? (
                <span>جاري التحميل...</span>
              ) : isRegister ? (
                <>
                  <UserPlus className="w-4 h-4" />
                  {t('register_shop')}
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  {t('login')}
                </>
              )}
            </button>
          </form>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setError(null);
              }}
              className="text-xs text-indigo-600 hover:underline font-bold"
            >
              {isRegister ? 'لديك حساب بالفعل؟ تسجيل الدخول' : 'ليس لديك حساب؟ إنشاء محل جديد'}
            </button>
          </div>

          {/* Quick Demo Credentials Box */}
          <div className="mt-6 pt-6 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-3">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              {t('demo_accounts')}
            </div>
            
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleDemoLogin('admin@dukanflow.com')}
                className="w-full p-3 rounded-2xl bg-purple-50/70 hover:bg-purple-100 border border-purple-200 text-left rtl:text-right transition flex items-center justify-between group shadow-xs"
              >
                <div>
                  <div className="text-xs font-bold text-purple-800 flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5 text-purple-600" />
                    {t('demo_admin')}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">admin@dukanflow.com</div>
                </div>
                <ArrowRight className="w-4 h-4 text-purple-400 group-hover:text-purple-600 transition-colors rtl:rotate-180" />
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('owner@baraka.ma')}
                className="w-full p-3 rounded-2xl bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100 text-left rtl:text-right transition flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs font-bold text-indigo-700 flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5 text-indigo-600" />
                    {t('demo_owner')}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">owner@baraka.ma</div>
                </div>
                <ArrowRight className="w-4 h-4 text-indigo-400 group-hover:text-indigo-600 transition-colors rtl:rotate-180" />
              </button>

              <button
                type="button"
                onClick={() => handleDemoLogin('employee@baraka.ma')}
                className="w-full p-3 rounded-2xl bg-emerald-50/50 hover:bg-emerald-50 border border-emerald-100 text-left rtl:text-right transition flex items-center justify-between group"
              >
                <div>
                  <div className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                    {t('demo_employee')}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">employee@baraka.ma</div>
                </div>
                <ArrowRight className="w-4 h-4 text-emerald-400 group-hover:text-emerald-600 transition-colors rtl:rotate-180" />
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
