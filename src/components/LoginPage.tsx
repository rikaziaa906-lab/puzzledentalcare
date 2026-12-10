import React, { useState } from 'react';
import { signInWithPopup, signInWithRedirect } from 'firebase/auth';
import { auth, googleProvider, detectDeviceInfo } from '../firebase';
import { UserProfile } from '../types';
import {
  Sparkles,
  Smartphone,
  ShieldCheck,
  Puzzle,
  Clock,
  BookOpen,
  AlertCircle,
  Loader2,
  UserCheck,
  GraduationCap,
  ArrowRight,
} from 'lucide-react';

interface LoginPageProps {
  initialProfile: UserProfile;
  onUpdatePreLoginBiodata: (grade: string, age: number, gender: 'Laki-laki' | 'Perempuan') => void;
  onDirectStudentEnter: (
    name: string,
    grade: string,
    age: number,
    gender: 'Laki-laki' | 'Perempuan'
  ) => void;
  authLoading?: boolean;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  initialProfile,
  onUpdatePreLoginBiodata,
  onDirectStudentEnter,
  authLoading = false,
}) => {
  const defaultStudentGrade =
    initialProfile.grade &&
    !initialProfile.grade.toLowerCase().includes('guru') &&
    !initialProfile.grade.toLowerCase().includes('operator')
      ? initialProfile.grade
      : 'Kelas 9A SMP';

  const initialCleanName =
    initialProfile.name && initialProfile.name !== 'Siswa SMP' ? initialProfile.name : '';

  const [studentName, setStudentName] = useState<string>(initialCleanName);
  const [grade, setGrade] = useState<string>(defaultStudentGrade);
  const [age, setAge] = useState<number>(
    initialProfile.age >= 13 && initialProfile.age <= 16 ? initialProfile.age : 14
  );
  const [gender, setGender] = useState<'Laki-laki' | 'Perempuan'>(initialProfile.gender || 'Laki-laki');
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showRedirectFallback, setShowRedirectFallback] = useState<boolean>(false);

  const deviceInfo = detectDeviceInfo();
  const isInAppWebView =
    typeof navigator !== 'undefined' &&
    /FBAN|FBAV|Instagram|Line\/|TikTok|BytedanceWebview|wv\)/i.test(navigator.userAgent || '');

  const handleDirectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = studentName.trim();
    if (trimmed.length < 2) {
      setErrorMsg('Tuliskan nama lengkap kamu minimal 2 huruf sebelum masuk.');
      return;
    }
    onDirectStudentEnter(trimmed, grade, age, gender);
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setShowRedirectFallback(false);
    setIsSigningIn(true);
    onUpdatePreLoginBiodata(grade, age, gender);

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
    onUpdatePreLoginBiodata(grade, age, gender);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch {
      setErrorMsg('Gagal mengalihkan ke halaman login Google. Gunakan tombol "Masuk Siswa Sekarang" di atas.');
      setIsSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-sky-100/70 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        {/* Compact Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-sky-500 to-blue-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-sky-500/25">
            <Sparkles className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            GigiSehat <span className="text-sky-500">Edu-Puzzle</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-sm mx-auto">
            Media belajar interaktif kesehatan gigi & mulut untuk siswa SMP kelas 9 (usia 14–15 tahun).
          </p>
        </div>

        {/* Main Student Access Card (Only Student Access shown on front screen) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-7 border border-sky-200 dark:border-slate-800 shadow-xl shadow-sky-900/5 space-y-5">
          {/* Student Portal Label */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-sky-500 text-white flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Akses Siswa
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  SMPN 1 Purwasari · Kelas 9
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800">
              Siswa SMP
            </span>
          </div>

          {/* Quick 3 Feature Highlights */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-2xl bg-sky-50/80 dark:bg-slate-800/70 border border-sky-100 dark:border-slate-700">
              <Puzzle className="w-4 h-4 text-sky-600 dark:text-sky-400 mx-auto mb-1" />
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">
                Puzzle & Kuis
              </span>
            </div>
            <div className="p-2.5 rounded-2xl bg-sky-50/80 dark:bg-slate-800/70 border border-sky-100 dark:border-slate-700">
              <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400 mx-auto mb-1" />
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">
                Sikat 2 Menit
              </span>
            </div>
            <div className="p-2.5 rounded-2xl bg-sky-50/80 dark:bg-slate-800/70 border border-sky-100 dark:border-slate-700">
              <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400 mx-auto mb-1" />
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">
                E-Book & Video
              </span>
            </div>
          </div>

          {/* Student Identity & Direct 1-Click Enter Form */}
          <form onSubmit={handleDirectSubmit} className="space-y-3 pt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-sky-500" />
                Identitas Siswa
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Nama Lengkap Siswa
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Contoh: Arya Pratama"
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Kelas
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                >
                  <option value="Kelas 9A SMP">Kelas 9A SMP</option>
                  <option value="Kelas 9B SMP">Kelas 9B SMP</option>
                  <option value="Kelas 9C SMP">Kelas 9C SMP</option>
                  <option value="Kelas 9D SMP">Kelas 9D SMP</option>
                  <option value="Kelas 9E SMP">Kelas 9E SMP</option>
                  <option value="Kelas 9F SMP">Kelas 9F SMP</option>
                  <option value="Kelas 9 SMP">Kelas 9 Lainnya</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Umur
                </label>
                <select
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                >
                  <option value={13}>13 Thn</option>
                  <option value={14}>14 Thn</option>
                  <option value={15}>15 Thn</option>
                  <option value={16}>16 Thn</option>
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              {(['Laki-laki', 'Perempuan'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    gender === g
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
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
              disabled={isSigningIn || authLoading}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white font-bold text-sm shadow-md shadow-sky-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <span>Masuk Siswa Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="relative flex items-center py-0.5">
            <div className="grow border-t border-slate-200 dark:border-slate-800"></div>
            <span className="shrink mx-3 text-[11px] font-semibold text-slate-400">atau</span>
            <div className="grow border-t border-slate-200 dark:border-slate-800"></div>
          </div>

          {/* Optional Google Sign-In Button for Cloud Sync & Verified Google Account Logging */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isSigningIn || authLoading}
            className="w-full py-3 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
          >
            {isSigningIn || authLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-sky-500" />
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
              className="w-full py-2.5 px-4 rounded-xl border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 font-bold text-xs hover:bg-sky-100 transition-colors cursor-pointer"
            >
              Lanjutkan dengan Pengalihan Halaman (Mode HP)
            </button>
          )}

          {/* Device & Security Transparency Footer */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-sky-500" />
                Perangkat terdeteksi:
              </span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {deviceInfo.deviceType}
              </span>
            </div>
            <p className="flex items-start gap-1.5 leading-relaxed">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                Bisa langsung klik masuk tanpa akun Google, atau pilih akun Google agar progres dan riwayat tercatat di cloud.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
