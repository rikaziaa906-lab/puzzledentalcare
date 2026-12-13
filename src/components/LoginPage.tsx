import React, { useState } from 'react';
import { signInWithPopup, signInWithRedirect } from 'firebase/auth';
import { auth, googleProvider, detectDeviceInfo } from '../firebase';
import {
  Smartphone,
  ShieldCheck,
  AlertCircle,
  Loader2,
  UserCheck,
  GraduationCap,
  ArrowRight,
} from 'lucide-react';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';
import cardPuzzleImg from '../assets/images/icon_card_puzzle_mint_1796963845641.jpg';
import cardBrushingImg from '../assets/images/icon_card_brushing_peach_1796963844619.jpg';
import cardEducationImg from '../assets/images/icon_card_education_lavender_1796963845264.jpg';

interface LoginPageProps {
  onUpdatePreLoginBiodata: (grade: string, age: number, gender: 'Laki-laki' | 'Perempuan') => void;
  onDirectStudentEnter: (
    name: string,
    grade: string,
    age: number,
    gender: 'Laki-laki' | 'Perempuan'
  ) => Promise<void> | void;
  authLoading?: boolean;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onUpdatePreLoginBiodata,
  onDirectStudentEnter,
  authLoading = false,
}) => {
  const [studentName, setStudentName] = useState<string>('');
  const [grade, setGrade] = useState<string>('');
  const [age, setAge] = useState<string>('');
  const [gender, setGender] = useState<'Laki-laki' | 'Perempuan' | ''>('');
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [isSubmittingDirect, setIsSubmittingDirect] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showRedirectFallback, setShowRedirectFallback] = useState<boolean>(false);

  const deviceInfo = detectDeviceInfo();
  const isInAppWebView =
    typeof navigator !== 'undefined' &&
    /FBAN|FBAV|Instagram|Line\/|TikTok|BytedanceWebview|wv\)/i.test(navigator.userAgent || '');

  const handleDirectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingDirect || isSigningIn || authLoading) return;
    setErrorMsg(null);
    const trimmed = studentName.trim();
    if (trimmed.length < 2) {
      setErrorMsg('Tuliskan nama lengkap kamu minimal 2 huruf sebelum masuk.');
      return;
    }
    if (!grade) {
      setErrorMsg('Pilih kelas kamu terlebih dahulu (Kelas 9A–9H).');
      return;
    }
    const numericAge = Number(age);
    if (!age || Number.isNaN(numericAge) || numericAge < 10) {
      setErrorMsg('Pilih umur kamu terlebih dahulu.');
      return;
    }
    if (!gender) {
      setErrorMsg('Pilih jenis kelamin terlebih dahulu.');
      return;
    }
    setIsSubmittingDirect(true);
    try {
      await onDirectStudentEnter(trimmed, grade, numericAge, gender);
    } finally {
      setIsSubmittingDirect(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setShowRedirectFallback(false);
    setIsSigningIn(true);
    onUpdatePreLoginBiodata(
      grade || 'Kelas 9 SMP',
      age ? Number(age) : 14,
      gender || 'Laki-laki'
    );

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked') {
        setShowRedirectFallback(true);
        setErrorMsg(
          'Jendela pop-up Google diblokir oleh browser HP. Kamu tetap bisa klik tombol "Masuk Siswa Sekarang" di atas tanpa login Google.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg('Login Google dibatalkan. Kamu bisa langsung masuk lewat tombol "Masuk Siswa Sekarang" di atas.');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          `Domain (${window.location.hostname}) belum disinkronkan di Firebase Authorized Domains. Gunakan tombol "Masuk Siswa Sekarang" di atas agar langsung masuk tanpa sinkronisasi.`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setErrorMsg('Login Google belum aktif di Firebase. Gunakan tombol "Masuk Siswa Sekarang" di atas.');
      } else if (code === 'auth/web-storage-unsupported') {
        setErrorMsg('Browser memblokir cookie login Google. Gunakan tombol "Masuk Siswa Sekarang" di atas atau buka di Chrome/Safari.');
      } else if (code === 'auth/network-request-failed') {
        setErrorMsg('Koneksi internet terganggu. Kamu tetap bisa klik "Masuk Siswa Sekarang" di atas.');
      } else {
        setErrorMsg(
          isInAppWebView
            ? 'Browser dalam aplikasi memblokir popup Google. Klik "Masuk Siswa Sekarang" di atas agar langsung bisa belajar.'
            : 'Login Google tidak dapat dibuka di browser ini. Gunakan tombol "Masuk Siswa Sekarang" di atas untuk langsung masuk.'
        );
      }
      setIsSigningIn(false);
    }
  };

  const handleRedirectLogin = async () => {
    setErrorMsg(null);
    setIsSigningIn(true);
    onUpdatePreLoginBiodata(
      grade || 'Kelas 9 SMP',
      age ? Number(age) : 14,
      gender || 'Laki-laki'
    );
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch {
      setErrorMsg('Gagal mengalihkan ke halaman login Google. Gunakan tombol "Masuk Siswa Sekarang" di atas.');
      setIsSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EAF3FF] dark:bg-[#0B1220] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        {/* Compact Brand Header */}
        <div className="text-center space-y-2.5">
          <div className="w-20 h-20 p-1.5 rounded-2xl bg-orange-200 dark:bg-orange-300/90 flex items-center justify-center mx-auto shadow-lg shadow-orange-500/20 ring-2 ring-orange-400">
            <div className="w-full h-full rounded-xl overflow-hidden">
              <img
                src={brandLogoImg}
                alt="Logo GigiSehat Edu-Puzzle"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.14]"
              />
            </div>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            GigiSehat <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-amber-600 to-rose-500 dark:from-amber-300 dark:to-emerald-300">Edu-Puzzle</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 max-w-sm mx-auto">
            Media belajar interaktif kesehatan gigi & mulut untuk siswa SMP kelas 9 (usia 14–15 tahun).
          </p>
        </div>

        {/* Main Student Access Card (Only Student Access shown on front screen) */}
        <div className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-amber-200/90 dark:border-slate-800 shadow-xl shadow-slate-900/5 space-y-5">
          {/* Student Portal Label */}
          <div className="flex items-center justify-between pb-3 border-b border-amber-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-lime-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Akses Siswa
                </h2>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  SMPN 1 Purwasari · Kelas 9
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-amber-950 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/60 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-800">
              Siswa SMP
            </span>
          </div>

          {/* Quick 3 Feature Highlights with Non-Blue Pastel Dental Illustrations */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-2.5 rounded-2xl bg-amber-50/95 dark:bg-slate-800/70 border border-amber-300 dark:border-slate-700 flex flex-col items-center">
              <div className="w-11 h-11 p-1 rounded-xl mb-1.5 border border-orange-400 dark:border-slate-600 shadow-2xs bg-orange-200">
                <div className="w-full h-full rounded-lg overflow-hidden">
                  <img
                    src={cardPuzzleImg}
                    alt="Puzzle dan Kuis Gigi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-900 dark:text-slate-200 block">
                Puzzle & Kuis
              </span>
            </div>
            <div className="p-2.5 rounded-2xl bg-violet-50/95 dark:bg-slate-800/70 border border-violet-300 dark:border-slate-700 flex flex-col items-center">
              <div className="w-11 h-11 p-1 rounded-xl mb-1.5 border border-emerald-400 dark:border-slate-600 shadow-2xs bg-emerald-200">
                <div className="w-full h-full rounded-full overflow-hidden">
                  <img
                    src={cardBrushingImg}
                    alt="Sikat Gigi 2 Menit"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.18]"
                  />
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-900 dark:text-slate-200 block">
                Sikat 2 Menit
              </span>
            </div>
            <div className="p-2.5 rounded-2xl bg-emerald-50/95 dark:bg-slate-800/70 border border-emerald-300 dark:border-slate-700 flex flex-col items-center">
              <div className="w-11 h-11 p-1 rounded-xl mb-1.5 border border-amber-400 dark:border-slate-600 shadow-2xs bg-amber-200">
                <div className="w-full h-full rounded-lg overflow-hidden">
                  <img
                    src={cardEducationImg}
                    alt="E-Book dan Video Gigi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-900 dark:text-slate-200 block">
                E-Book & Video
              </span>
            </div>
          </div>

          {/* Student Identity & Direct 1-Click Enter Form */}
          <form onSubmit={handleDirectSubmit} className="space-y-3 pt-1 border-t border-amber-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                Identitas Siswa
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Nama Lengkap Siswa
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Contoh: Arya Pratama"
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Kelas
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">-- Pilih Kelas --</option>
                  <option value="Kelas 9A SMP">Kelas 9A SMP</option>
                  <option value="Kelas 9B SMP">Kelas 9B SMP</option>
                  <option value="Kelas 9C SMP">Kelas 9C SMP</option>
                  <option value="Kelas 9D SMP">Kelas 9D SMP</option>
                  <option value="Kelas 9E SMP">Kelas 9E SMP</option>
                  <option value="Kelas 9F SMP">Kelas 9F SMP</option>
                  <option value="Kelas 9G SMP">Kelas 9G SMP</option>
                  <option value="Kelas 9H SMP">Kelas 9H SMP</option>
                  <option value="Kelas 9 SMP">Kelas 9 Lainnya</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Umur
                </label>
                <select
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">-- Umur --</option>
                  <option value="13">13 Thn</option>
                  <option value="14">14 Thn</option>
                  <option value="15">15 Thn</option>
                  <option value="16">16 Thn</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              {(['Laki-laki', 'Perempuan'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    gender === g
                      ? 'border-emerald-500 bg-emerald-100 dark:bg-emerald-950/50 text-slate-950 dark:text-emerald-200'
                      : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-amber-50'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Primary Direct Enter Button (No Google popup required) */}
            <button
              type="submit"
              disabled={isSubmittingDirect || isSigningIn || authLoading}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isSubmittingDirect ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mencatat akses masuk...</span>
                </>
              ) : (
                <>
                  <span>Masuk Siswa Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="relative flex items-center py-0.5">
            <div className="grow border-t border-amber-200/80 dark:border-slate-800"></div>
            <span className="shrink mx-3 text-[11px] font-semibold text-slate-400">atau</span>
            <div className="grow border-t border-amber-200/80 dark:border-slate-800"></div>
          </div>

          {/* Optional Google Sign-In Button for Cloud Sync & Verified Google Account Logging */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isSubmittingDirect || isSigningIn || authLoading}
            className="w-full py-3 px-4 rounded-2xl border border-amber-200 dark:border-slate-700 bg-amber-50/70 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
          >
            {isSigningIn || authLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <span>Menghubungkan Akun Google...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Masuk & Catat dengan Akun Google</span>
              </>
            )}
          </button>

          {showRedirectFallback && (
            <button
              type="button"
              onClick={handleRedirectLogin}
              disabled={isSigningIn}
              className="w-full py-2.5 px-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 font-bold text-xs hover:bg-amber-100 transition-colors cursor-pointer"
            >
              Lanjutkan dengan Pengalihan Halaman (Mode HP)
            </button>
          )}

          {/* Device & Security Transparency Footer */}
          <div className="pt-2 border-t border-amber-100 dark:border-slate-800 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                Perangkat terdeteksi:
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-300 text-right">
                {deviceInfo.userAgentSummary}
              </span>
            </div>
            <p className="flex items-start gap-1.5 leading-relaxed">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Semua akses masuk siswa dari HP, tablet, maupun laptop langsung tercatat untuk Operator tanpa wajib login Google.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
