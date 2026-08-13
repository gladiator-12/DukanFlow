import React, { useState, useEffect, useRef } from 'react';
import { Store, User as UserIcon, LogOut, Globe, Shield, ShieldAlert, Database, Barcode, Crown, Wifi, WifiOff, Menu, X, ChevronDown } from 'lucide-react';
import { User, Shop, Language } from '../types';
import { getTranslation } from '../i18n';

interface HeaderProps {
  user: User;
  shop: Shop;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
  onOpenSchema: () => void;
  onOpenScanner: () => void;
  isOnline?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  shop,
  language,
  onLanguageChange,
  activeTab,
  onTabChange,
  onLogout,
  onOpenSchema,
  onOpenScanner,
  isOnline = true,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close mobile menu when tab changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setMobileToolsOpen(false);
  }, [activeTab]);

  // Close mobile menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
        setMobileToolsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Platform owner (admin) sees only the "Manage Stores & Owners" page.
  // All other shop management items (Add Product, Category, Activity Log, etc.)
  // are exclusive to logged-in shop owners/employees.
  const navTabs = [
    ...(user.role === 'admin'
      ? [{ id: 'admin', label: `👑 ${t('admin_platform')}` }]
      : []),
    ...(user.role !== 'admin'
      ? [
          ...(user.role === 'admin' || user.role === 'owner'
            ? [{ id: 'dashboard', label: t('dashboard') }]
            : []),
          { id: 'pos', label: `🛍️ ${t('pos')}` },
          { id: 'products', label: t('products') },
          { id: 'sales_history', label: `🧾 ${t('sales_history')}` },
          { id: 'movements', label: t('movements') },
          ...(user.role === 'admin' || user.role === 'owner'
            ? [{ id: 'categories', label: t('categories') }]
            : []),
          ...(user.role === 'admin' || user.role === 'owner'
            ? [{ id: 'staff', label: t('staff') }]
            : []),
        ]
      : []),
  ];

  // Single role badge — indigo for admin, neutral slate for owner/employee
  const roleBadge = () => {
    const base = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border';
    const isAdmin = user.role === 'admin';
    return (
      <span className={`${base} ${
        isAdmin
          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
          : 'bg-slate-100 text-slate-600 border-slate-200'
      }`}>
        {isAdmin ? (
          <Crown className="w-3 h-3" />
        ) : user.role === 'owner' ? (
          <Shield className="w-3 h-3" />
        ) : (
          <ShieldAlert className="w-3 h-3" />
        )}
        {isAdmin ? t('admin_role') : user.role === 'owner' ? t('owner') : t('employee')}
      </span>
    );
  };

  // Flag-free 3-segment language toggle (EN / FR / AR)
  const LanguageToggle = ({ compact = false }: { compact?: boolean }) => (
    <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-0.5 shadow-sm">
      {(['en', 'fr', 'ar'] as Language[]).map((lang) => (
        <button
          key={lang}
          onClick={() => onLanguageChange(lang)}
          className={`${compact ? 'px-2' : 'px-2.5'} py-1 text-xs font-bold rounded-lg transition ${
            language === lang ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {lang.toUpperCase()}
        </button>
      ))}
    </div>
  );

  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-slate-200 text-slate-900 sticky top-0 z-30 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16">
          
          {/* Mobile Hamburger Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition active:scale-95"
            aria-label="Menu"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>

          {/* Shop Title & Identity */}
          <div className="flex items-center space-x-2 sm:space-x-3 rtl:space-x-reverse min-w-0 flex-1 lg:flex-none">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold shadow-md shadow-indigo-600/20 shrink-0">
              <Store className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate max-w-[120px] sm:max-w-[220px] lg:max-w-[300px]">
                {shop.name}
              </h1>
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 font-medium mt-0.5">
                <span className="flex items-center gap-1">
                  <UserIcon className="w-3.5 h-3.5" />
                  {user.full_name}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Tools & Language Switcher - Desktop */}
          <div className="hidden lg:flex items-center space-x-2 rtl:space-x-reverse">
            
            {/* Online / Offline Status — emerald for online, neutral slate for offline */}
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border transition ${
              isOnline
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}>
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              )}
              <span className="hidden xl:inline">{isOnline ? t('online_status') : t('offline_status')}</span>
            </div>

            {/* Barcode Camera Scanner — hidden for platform admin */}
            {user.role !== 'admin' && (
              <button
                onClick={onOpenScanner}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition"
                title={t('scan_barcode')}
              >
                <Barcode className="w-4 h-4 text-indigo-600" />
                <span className="hidden xl:inline">{t('scan_barcode')}</span>
              </button>
            )}

            {/* SQL Schema Inspector Button — hidden for platform admin */}
            {user.role !== 'admin' && (
              <button
                onClick={onOpenSchema}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition"
                title={t('schema_view')}
              >
                <Database className="w-4 h-4 text-indigo-600" />
                <span className="hidden xl:inline">SQL Schema</span>
              </button>
            )}

            {/* Language Switcher */}
            <LanguageToggle />

            {/* Role Badge — single small pill */}
            {roleBadge()}

            {/* Logout — quiet ghost, not a red pill */}
            <button
              onClick={onLogout}
              className="p-2 rounded-2xl text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition text-xs flex items-center gap-1"
              title={t('logout')}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Quick Actions (compact) */}
          <div className="flex lg:hidden items-center space-x-1.5 sm:space-x-2 rtl:space-x-reverse">
            {/* Online/Offline dot indicator — emerald online, neutral slate offline */}
            <div className={`w-2.5 h-2.5 rounded-full ${
              isOnline ? 'bg-emerald-500' : 'bg-slate-400 animate-pulse'
            }`} title={isOnline ? t('online_status') : t('offline_status')} />

            {/* Mobile Tools Dropdown — hidden for platform admin */}
            {user.role !== 'admin' && (
              <div className="relative">
                <button
                  onClick={() => setMobileToolsOpen(!mobileToolsOpen)}
                  className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition active:scale-95"
                  aria-label="Tools"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${mobileToolsOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Mobile Tools Dropdown Menu */}
                {mobileToolsOpen && (
                  <div className="absolute end-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
                    <button
                      onClick={() => {
                        onOpenScanner();
                        setMobileToolsOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition"
                    >
                      <Barcode className="w-4 h-4 text-indigo-600" />
                      {t('scan_barcode')}
                    </button>
                    <button
                      onClick={() => {
                        onOpenSchema();
                        setMobileToolsOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition"
                    >
                      <Database className="w-4 h-4 text-indigo-600" />
                      SQL Schema
                    </button>
                    <div className="border-t border-slate-100 my-1.5" />
                    <div className="px-4 py-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-slate-400" />
                        Language
                      </span>
                      <LanguageToggle compact />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

        {/* Navigation Tabs - Desktop */}
        <div className="hidden lg:flex items-center space-x-2 rtl:space-x-reverse border-t border-slate-100 py-2.5">
          {navTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-2xl whitespace-nowrap transition ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm font-bold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

      </div>

      {/* Mobile Slide-out Menu Overlay — full-viewport */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 h-dvh w-full">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Slide-out Panel — full height flex column */}
          <div
            ref={menuRef}
            className={`absolute top-0 bottom-0 w-[85%] max-w-sm bg-white shadow-2xl flex flex-col h-full ${
              language === 'ar' ? 'right-0' : 'left-0'
            }`}
          >
            {/* Tier 1: Identity & Status — indigo gradient (non-shrinking) */}
            <div className="relative bg-gradient-to-br from-indigo-600 via-indigo-600 to-indigo-500 px-5 pt-6 pb-5 text-white flex-shrink-0 overflow-hidden">
              {/* decorative circles */}
              <div className="absolute -top-10 -end-10 w-32 h-32 rounded-full bg-white/5" />
              <div className="absolute -bottom-14 -start-8 w-36 h-36 rounded-full bg-white/5" />

              <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-white/15 border-2 border-white/25 flex items-center justify-center shrink-0">
                    <Store className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-white truncate">{shop.name}</h2>
                    <p className="text-xs text-indigo-100 truncate flex items-center gap-1">
                      <UserIcon className="w-3 h-3" />
                      {user.full_name}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition shrink-0"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Role badge (single pill) + online status */}
              <div className="relative mt-5 flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold border border-white/20">
                  {user.role === 'admin' ? (
                    <Crown className="w-3.5 h-3.5" />
                  ) : user.role === 'owner' ? (
                    <Shield className="w-3.5 h-3.5" />
                  ) : (
                    <ShieldAlert className="w-3.5 h-3.5" />
                  )}
                  {user.role === 'admin' ? t('admin_role') : user.role === 'owner' ? t('owner') : t('employee')}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/90 text-[11px] font-semibold border border-white/15">
                  <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-rose-400 animate-pulse'}`} />
                  {isOnline ? t('online_status') : t('offline_status')}
                </span>
              </div>
            </div>

            {/* Tier 2: Primary Nav Actions — scrollable body */}
            <nav className="flex-1 min-h-0 overflow-y-auto px-4 py-5 bg-slate-50 space-y-6">
              {/* Navigation */}
              <div className="space-y-1">
                {navTabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => onTabChange(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold transition ${
                      activeTab === tab.id
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Shop Tools — hidden for platform admin */}
              {user.role !== 'admin' && (
                <div className="pt-5 border-t border-slate-200">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        onOpenScanner();
                        setMobileMenuOpen(false);
                      }}
                      className="flex flex-col items-center gap-1.5 px-3 py-3 rounded-2xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition"
                    >
                      <Barcode className="w-5 h-5 text-indigo-600" />
                      {t('scan_barcode')}
                    </button>
                    <button
                      onClick={() => {
                        onOpenSchema();
                        setMobileMenuOpen(false);
                      }}
                      className="flex flex-col items-center gap-1.5 px-3 py-3 rounded-2xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition"
                    >
                      <Database className="w-5 h-5 text-indigo-600" />
                      SQL Schema
                    </button>
                  </div>
                </div>
              )}

              {/* Language */}
              <div className="pt-5 border-t border-slate-200 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  Language
                </span>
                <LanguageToggle />
              </div>
            </nav>

            {/* Tier 3: Account Actions — bottom, quiet until pressed (non-shrinking) */}
            <div className="flex-shrink-0 px-4 py-4 bg-white border-t border-slate-200">
              <button
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-rose-600 hover:bg-rose-50 hover:border-rose-200 border border-transparent text-sm font-semibold transition"
              >
                <LogOut className="w-4 h-4" />
                {t('logout')}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};