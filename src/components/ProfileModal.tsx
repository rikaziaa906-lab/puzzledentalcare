import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { X, Check, Flame, Star, User, Download, Upload, LogOut, Mail } from 'lucide-react';
import { exportBackupData, importBackupData } from '../utils/storage';
import { MASCOT_IMAGE_URL } from '../data/educationalContent';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  onSaveUser: (updated: UserProfile) => void;
  onDataImported: () => void;
  isOperator?: boolean;
  googleEmail?: string | null;
  googlePhotoUrl?: string | null;
  onSignOut?: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  user,
  onSaveUser,
  onDataImported,
  isOperator = false,
  googleEmail,
  googlePhotoUrl,
  onSignOut,
}) => {
  const [name, setName] = useState(user.name);
  const [grade, setGrade] = useState(user.grade || 'Kelas 9 SMP');
  const [age, setAge] = useState(user.age || 14);
  const [school, setSchool] = useState(user.school || 'SMPN 1 Purwasari');
  const [gender, setGender] = useState<'Laki-laki' | 'Perempuan'>(user.gender || 'Laki-laki');
  const [importNotice, setImportNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName(user.name);
      setGrade(user.grade || 'Kelas 9 SMP');
      setAge(user.age || 14);
      setSchool(user.school || 'SMPN 1 Purwasari');
      setGender(user.gender || 'Laki-laki');
      setImportNotice(null);
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveUser({
      ...user,
      name: name.trim() || 'Siswa SMP',
      grade,
      age: Number(age),
      school: school.trim() || 'SMPN 1 Purwasari',
      gender,
    });
    onClose();
  };

  const handleExport = () => {
    const jsonStr = exportBackupData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gigisehat_backup_${name.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = importBackupData(content);
      if (success) {
        setImportNotice('Berhasil memuat data backup!');
        setTimeout(() => {
          onDataImported();
          onClose();
        }, 800);
      } else {
        setImportNotice('File backup tidak valid.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#FFFDF9] dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-orange-200 dark:border-slate-800 bg-gradient-to-r from-orange-100 via-rose-50 to-emerald-50 dark:from-slate-800 dark:to-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 p-1 rounded-xl border border-orange-400 dark:border-slate-700 bg-orange-200 shadow-xs shrink-0">
              <div className="w-full h-full rounded-lg overflow-hidden">
                <img
                  src={brandLogoImg}
                  alt="Logo GigiSehat"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.14]"
                />
              </div>
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-950 dark:text-white">
                {isOperator ? 'Profil Operator & Akun Google' : 'Profil Siswa & Akun Google'}
              </h3>
              <p className="text-xs text-slate-700 dark:text-slate-400">
                {isOperator
                  ? 'Akun Operator pengelola kuis dan pemantauan akses media'
                  : 'Data identitas siswa untuk sertifikat & pemantauan kebiasaan'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Mascot & Stats Strip */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-emerald-50 to-amber-50 dark:from-slate-800/80 dark:to-slate-800 border border-emerald-200/80 dark:border-slate-700">
            <div className="relative w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-white shadow-xs border border-amber-300">
              <img
                src={googlePhotoUrl || MASCOT_IMAGE_URL}
                alt="Avatar Pelajar"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-0 right-0 bg-emerald-600 text-white text-[9px] font-bold px-1 rounded-tl-sm">
                Lv.{user.avatarLevel}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {user.name}
              </h4>
              {googleEmail && (
                <p className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1 truncate">
                  <Mail className="w-3 h-3 shrink-0" />
                  <span className="truncate">{googleEmail}</span>
                </p>
              )}
              <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-700 dark:text-slate-300">
                <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  {user.totalScore} Poin
                </span>
                <span className="flex items-center gap-1 font-semibold text-rose-500">
                  <Flame className="w-3.5 h-3.5 fill-rose-500" />
                  {user.streakDays} Hari Streak
                </span>
              </div>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Nama Lengkap Siswa
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Arya Pratama"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Tingkat Kelas
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                >
                  <option value="Kelas 9A SMP">Kelas 9A SMP</option>
                  <option value="Kelas 9B SMP">Kelas 9B SMP</option>
                  <option value="Kelas 9C SMP">Kelas 9C SMP</option>
                  <option value="Kelas 9D SMP">Kelas 9D SMP</option>
                  <option value="Kelas 9E SMP">Kelas 9E SMP</option>
                  <option value="Kelas 9F SMP">Kelas 9F SMP</option>
                  <option value="Kelas 9G SMP">Kelas 9G SMP</option>
                  <option value="Kelas 9H SMP">Kelas 9H SMP</option>
                  <option value="Kelas 9 SMP">Kelas 9 SMP</option>
                  {isOperator && <option value="Operator / TGM">Operator / TGM</option>}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Umur (Tahun)
                </label>
                <select
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                >
                  <option value={13}>13 Tahun</option>
                  <option value={14}>14 Tahun</option>
                  <option value={15}>15 Tahun</option>
                  <option value={16}>16 Tahun</option>
                  {isOperator && <option value={25}>20+ Tahun</option>}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Jenis Kelamin
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'Laki-laki' | 'Perempuan')}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Sekolah
                </label>
                <input
                  type="text"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="SMPN 1 Purwasari"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Simpan Perubahan Profil
              </button>
            </div>
          </form>

          {/* Offline Data Backup & Sync Tools */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <h5 className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              Cadangan & Sinkronisasi Offline
            </h5>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 bg-amber-50 dark:bg-slate-800 border border-amber-200/80 dark:border-slate-700 rounded-lg hover:bg-amber-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-amber-600" />
                Ekspor Cadangan
              </button>

              <label className="flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 bg-emerald-50 dark:bg-slate-800 border border-emerald-200/80 dark:border-slate-700 rounded-lg hover:bg-emerald-100 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-emerald-600" />
                Impor Cadangan
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>
            </div>
            {importNotice && (
              <p className="mt-2 text-xs text-center font-medium text-emerald-700 dark:text-emerald-400">
                {importNotice}
              </p>
            )}
          </div>

          {onSignOut && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSignOut();
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{googleEmail ? 'Keluar dari Akun Google' : 'Keluar / Ganti Siswa'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

