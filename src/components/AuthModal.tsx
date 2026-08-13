import React, { useState } from 'react';
import { Store, UserCheck, Mail, MessageCircle } from 'lucide-react';
import { Language, AuthResponse } from '../types';
import { getTranslation } from '../i18n';

// ─────────────────────────────────────────────────────────────────────────────
// PLATFORM OWNER CONTACT DETAILS
// Shown to non-registered users who want to request access to the platform.
// Edit these values to match the platform owner's real contact information.
// ─────────────────────────────────────────────────────────────────────────────
const OWNER_EMAIL = 'admin@dukanflow.com';
// WhatsApp number in international format (digits only, no "+", no spaces).
// Example: '212600000000' → https://wa.me/212600000000
const OWNER_WHATSAPP = '212600000000';

interface AuthModalProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onSuccess: (authData: AuthResponse) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ language, onLanguageChange, onSuccess }) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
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

  const whatsappLink = `https://wa.me/${OWNER_WHATSAPP}`;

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
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  {t('login')}
                </>
              )}
            </button>
          </form>

          {/* Contact Owner — for non-registered users */}
          <div className="mt-6 pt-6 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
              <MessageCircle className="w-4 h-4 text-indigo-600" />
              {t('contact_us')}
            </div>
            <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
              {t('contact_us_desc')}
            </p>

            <div className="mt-3 space-y-2">
              <a
                href={`mailto:${OWNER_EMAIL}`}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 font-bold text-xs transition"
              >
                <Mail className="w-4 h-4 text-indigo-600" />
                {t('email_us')}
                <span className="font-medium text-indigo-500">({OWNER_EMAIL})</span>
              </a>

              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold text-xs transition"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                {t('whatsapp_us')}
              </a>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
