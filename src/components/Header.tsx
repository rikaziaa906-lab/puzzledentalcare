import React from 'react';
import { UserProfile } from '../types';
import { Sparkles, Moon, Sun, Shield, Users } from 'lucide-react';

interface HeaderProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  user: UserProfile;
  onOpenProfile: () => void;
  darkMode: boolean;
  setDarkMode: (val: boolean | ((prev: boolean) => boolean)) => void;
  isOperator?: boolean;
  operatorVisitorCount?: number | null;
  onOpenAccessMonitor?: () => void;
  googlePhotoUrl?: string | null;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  user,
  onOpenProfile,
  darkMode,
  setDarkMode,
  isOperator = false,
  operatorVisitorCount = null,
  onOpenAccessMonitor,
  googlePhotoUrl,
}) => {
  const navItems = [
    { id: 'home', label: 'Beranda' },
    { id: 'puzzle', label: 'Puzzle & Kuis' },
    { id: 'brushing', label: 'Sikat 2 Menit' },
    { id: 'education', label: 'Materi & Video' },
    { id: 'tools-hub', label: 'Alat & Cek' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b backdrop-blur-md transition-colors duration-200 border-sky-200/80 bg-white/90 dark:border-slate-800 dark:bg-slate-900/90 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setCurrentTab('home')}
              className="flex items-center gap-2.5 text-left group focus:outline-hidden cursor-pointer"
              title="Kembali ke Beranda"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-blue-600 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap block">
                  GigiSehat
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block -mt-1 whitespace-nowrap">
                  SMPN 1 Purwasari
                </span>
              </div>
            </button>
          </div>

          {/* Zone 2: Clean 5-Item Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentTab(item.id)}
                  className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-white shadow-xs'
                      : 'text-slate-600 hover:text-sky-600 hover:bg-sky-50 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {isOperator && onOpenAccessMonitor && (
              <button
                type="button"
                onClick={onOpenAccessMonitor}
                title="Lihat jumlah dan daftar pengguna yang mengakses media ini"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  Pengakses{typeof operatorVisitorCount === 'number' ? ` (${operatorVisitorCount})` : ''}
                </span>
                {typeof operatorVisitorCount === 'number' && (
                  <span className="sm:hidden font-mono">{operatorVisitorCount}</span>
                )}
              </button>
            )}

            {isOperator && (
              <span
                title="Mode Operator Aktif (Akses Kunci Jawaban & Statistik Pengakses)"
                className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-400 text-slate-950 border border-amber-500 shadow-xs whitespace-nowrap shrink-0"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Operator</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label="Ubah mode tema"
              title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-sky-100/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-sky-600" />}
            </button>

            <button
              type="button"
              onClick={onOpenProfile}
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-sky-200 dark:border-slate-700 bg-sky-50/70 dark:bg-slate-800 hover:border-sky-400 transition-all text-left group shrink-0 cursor-pointer"
            >
              {googlePhotoUrl ? (
                <img
                  src={googlePhotoUrl}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-lg object-cover shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-sky-500 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="hidden sm:block leading-tight">
                <span className="text-xs font-bold text-slate-900 dark:text-white block truncate max-w-[100px]">
                  {user.name}
                </span>
                <span className="text-[10px] text-sky-600 dark:text-sky-400 font-medium block whitespace-nowrap">
                  {isOperator ? 'Operator / TGM' : user.grade}
                </span>
              </div>
            </button>
          </div>
        </div>

        {/* Mobile 5-Tab Bar */}
        <div className="flex md:hidden overflow-x-auto py-2 gap-1.5 border-t border-sky-100 dark:border-slate-800/60 scrollbar-none">
          {navItems.map((item) => {
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentTab(item.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-sky-500 text-white shadow-xs'
                    : 'text-slate-600 hover:text-sky-600 bg-sky-50/60 dark:text-slate-300 dark:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
