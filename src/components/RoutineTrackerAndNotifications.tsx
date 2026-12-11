import React, { useState, useEffect } from 'react';
import { UserProfile, BrushingLog, BrushingScheduleSettings, AchievementBadge } from '../types';
import { getLocalDateString } from '../utils/storage';
import { sounds } from '../utils/soundEffects';
import { triggerConfetti } from '../utils/confetti';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  AlertTriangle,
  Award,
  Settings,
  ShieldCheck,
  Play,
  Lock,
} from 'lucide-react';
import cardBrushingImg from '../assets/images/icon_card_brushing_1796960475450.jpg';
import dentistLogoImg from '../assets/images/icon_dental_dentist_1796960934522.jpg';
import mascotChampionImg from '../assets/images/mascot_tooth_champion_1792925489190.jpg';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_1796960473246.jpg';

interface RoutineTrackerAndNotificationsProps {
  user: UserProfile;
  brushingLogs: BrushingLog[];
  settings: BrushingScheduleSettings;
  achievements: AchievementBadge[];
  onUpdateSettings: (newSettings: BrushingScheduleSettings) => void;
  onQuickBrushToggle: (session: 'morning' | 'night') => void;
  onNavigateToBrushing: () => void;
}

export const RoutineTrackerAndNotifications: React.FC<RoutineTrackerAndNotificationsProps> = ({
  user,
  brushingLogs,
  settings,
  achievements,
  onUpdateSettings,
  onQuickBrushToggle,
  onNavigateToBrushing,
}) => {
  const [morningTime, setMorningTime] = useState(settings.morningReminderTime);
  const [nightTime, setNightTime] = useState(settings.nightReminderTime);
  const [checkupDate, setCheckupDate] = useState(settings.nextDentistCheckup);
  const [testNotificationMessage, setTestNotificationMessage] = useState<string | null>(null);

  useEffect(() => {
    setMorningTime(settings.morningReminderTime);
    setNightTime(settings.nightReminderTime);
    setCheckupDate(settings.nextDentistCheckup);
  }, [settings]);

  // Calculate real 7-day weekly tracker data (Monday -> Sunday) from brushingLogs + today's check-ins
  const daysOfWeek = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const today = new Date();
  const currentDayIndex = (today.getDay() + 6) % 7; // 0 = Mon, ..., 6 = Sun
  const mondayDate = new Date(today);
  mondayDate.setDate(today.getDate() - currentDayIndex);

  const weeklySchedule = daysOfWeek.map((dayName, idx) => {
    const slotDate = new Date(mondayDate);
    slotDate.setDate(mondayDate.getDate() + idx);
    const dateStr = getLocalDateString(slotDate);
    const isPast = idx < currentDayIndex;
    const isToday = idx === currentDayIndex;
    const isFuture = idx > currentDayIndex;

    const morningDone =
      brushingLogs.some((log) => log.date === dateStr && log.sessionType === 'morning') ||
      (isToday && user.morningCheckedToday);
    const nightDone =
      brushingLogs.some((log) => log.date === dateStr && log.sessionType === 'night') ||
      (isToday && user.nightCheckedToday);

    return {
      dayName,
      dateStr,
      isToday,
      isPast,
      isFuture,
      morningDone,
      nightDone,
    };
  });

  // Real discipline percentage across completed sessions in this week up to today
  const daysElapsed = currentDayIndex + 1;
  const possibleSessions = Math.max(1, daysElapsed * 2);
  const completedSessions = weeklySchedule
    .slice(0, daysElapsed)
    .reduce((acc, item) => acc + (item.morningDone ? 1 : 0) + (item.nightDone ? 1 : 0), 0);
  const disciplinePercent = Math.min(100, Math.round((completedSessions / possibleSessions) * 100));

  // Calculate days left to dentist checkup
  const checkupTarget = new Date(`${checkupDate}T00:00:00`);
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const diffTime = Number.isNaN(checkupTarget.getTime()) ? 0 : checkupTarget.getTime() - todayStart.getTime();
  const daysLeftCheckup = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

  const handleSaveSchedule = () => {
    onUpdateSettings({
      ...settings,
      morningReminderTime: morningTime,
      nightReminderTime: nightTime,
      nextDentistCheckup: checkupDate,
    });
    sounds.playCorrectSound();
    triggerConfetti();
  };

  const handleRequestBrowserNotification = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        new Notification('GigiSehat Edu-Puzzle', {
          body: 'Notifikasi pengingat sikat gigi aktif! Kami akan mengingatkanmu pagi usai sarapan & malam sebelum tidur.',
        });
        onUpdateSettings({ ...settings, browserNotifications: true });
        setTestNotificationMessage('Notifikasi browser aktif dan berhasil diuji!');
      } else {
        setTestNotificationMessage('Izin notifikasi peramban tidak diberikan.');
      }
    } else {
      setTestNotificationMessage('Browser kamu belum mendukung Web Notifications API.');
    }
  };

  const triggerTestInAppReminder = () => {
    sounds.playQuadrantChangeSound();
    setTestNotificationMessage('🔔 [Pengingat]: Waktunya sikat gigi malam (minimal 2 menit)! Rawat senyum sehatmu sebelum tidur.');
    setTimeout(() => {
      setTestNotificationMessage(null);
    }, 6000);
  };

  return (
    <div className="space-y-6">
      {/* Forgotten Night Brushing In-App Alert (if not brushed tonight) */}
      {!user.nightCheckedToday && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Pengingat Rutinitas: Kamu Belum Menyikat Gigi Malam!
              </h4>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                Bakteri mulut berkembang biak 3x lebih cepat saat tidur karena air liur berkurang. Sikat gigi minimal 2 menit sekarang.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateToBrushing}
            className="py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            Mulai Sikat 2 Menit
          </button>
        </div>
      )}

      {/* Test Notification Popup Banner */}
      {testNotificationMessage && (
        <div className="p-3.5 rounded-xl bg-sky-500 text-white text-xs font-semibold flex items-center justify-between gap-2 shadow-lg animate-in slide-in-from-top-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4" />
            <span>{testNotificationMessage}</span>
          </div>
          <button
            onClick={() => setTestNotificationMessage(null)}
            className="p-1 rounded-md hover:bg-white/20"
          >
            ✕
          </button>
        </div>
      )}

      {/* Section 1: Today Routine & Weekly 7-Day Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Today's Checklist */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-sky-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-sky-100 dark:border-slate-800 gap-2">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl overflow-hidden border border-sky-200 dark:border-slate-700 shrink-0">
                <img
                  src={cardBrushingImg}
                  alt="Rutinitas Sikat Gigi"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <span>01. Rutinitas Hari Ini</span>
            </h3>
            <span className="flex items-center gap-1 text-xs font-bold text-rose-500 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-0.5 rounded-md shrink-0">
              <Flame className="w-3.5 h-3.5 fill-rose-500" />
              {user.streakDays} Hari
            </span>
          </div>

          {/* Morning Check */}
          <div
            onClick={() => onQuickBrushToggle('morning')}
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
              user.morningCheckedToday
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-sky-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">☀️</span>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Pagi Usai Sarapan
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Target: Minimal 2 Menit (120 Detik)
                </p>
              </div>
            </div>
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
                user.morningCheckedToday
                  ? 'bg-emerald-500 border-emerald-500 text-white'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            >
              {user.morningCheckedToday && <CheckCircle2 className="w-4 h-4" />}
            </div>
          </div>

          {/* Night Check */}
          <div
            onClick={() => onQuickBrushToggle('night')}
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
              user.nightCheckedToday
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-sky-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🌙</span>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Malam Sebelum Tidur
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Krusial untuk mencegah plak semalaman
                </p>
              </div>
            </div>
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
                user.nightCheckedToday
                  ? 'bg-emerald-500 border-emerald-500 text-white'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            >
              {user.nightCheckedToday && <CheckCircle2 className="w-4 h-4" />}
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateToBrushing}
            className="w-full py-2.5 px-4 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            Buka Timer Sikat Gigi 2 Menit
          </button>
        </div>

        {/* Weekly 7-Day Calendar Tracker */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-sky-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-sky-100 dark:border-slate-800 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl overflow-hidden border border-sky-200 dark:border-slate-700 shrink-0">
                <img
                  src={brandLogoImg}
                  alt="Progres Mingguan"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  02. Pelacak Progres Mingguan (Kedisiplinan 7 Hari)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pantau keteraturan menyikat gigi 2x sehari secara konsisten.
                </p>
              </div>
            </div>

            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 rounded-full">
              Kedisiplinan: {disciplinePercent}%
            </span>
          </div>

          {/* 7 Days Bar Grid */}
          <div className="grid grid-cols-7 gap-2 pt-2">
            {weeklySchedule.map((item, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-2xl border text-center flex flex-col items-center justify-between h-32 transition-all ${
                  item.isToday
                    ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-400 ring-2 ring-sky-400/20 shadow-xs'
                    : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                }`}
              >
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {item.dayName}
                </span>

                {/* Day status indicators */}
                <div className="space-y-1.5 w-full">
                  <div
                    className={`py-1 rounded-md text-[9px] font-bold ${
                      item.morningDone
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                    }`}
                  >
                    ☀️ Pagi
                  </div>
                  <div
                    className={`py-1 rounded-md text-[9px] font-bold ${
                      item.nightDone
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                    }`}
                  >
                    🌙 Malam
                  </div>
                </div>

                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  {item.isToday
                    ? 'Hari Ini'
                    : item.isPast
                    ? item.morningDone && item.nightDone
                      ? 'Lengkap'
                      : item.morningDone || item.nightDone
                      ? 'Sebagian'
                      : 'Terlewat'
                    : 'Mendatang'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 2: Automated Schedule Settings & 6-Month Dentist Countdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Automatic 6-Month Dental Checkup Reminder Box */}
        <div className="lg:col-span-6 bg-gradient-to-br from-sky-600 via-sky-700 to-teal-600 rounded-3xl p-6 text-white shadow-md space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-extrabold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full backdrop-blur-xs">
              Rekomendasi Rutin 6 Bulan Sekali
            </span>
            <div className="w-11 h-11 rounded-xl overflow-hidden border border-white/40 bg-teal-900 shadow-sm shrink-0">
              <img
                src={dentistLogoImg}
                alt="Kontrol Dokter Gigi"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div>
            <h3 className="text-lg sm:text-xl font-black">
              03. Pemeriksaan Rutin ke Dokter Gigi
            </h3>
            <p className="text-xs text-sky-100 mt-1">
              Pembersihan karang gigi (scaling) dan deteksi dini lubang tersembunyi.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20 flex items-center justify-between">
            <div>
              <span className="text-xs text-sky-200 block">Jadwal Periksa Berikutnya:</span>
              <span className="text-sm font-bold">{settings.nextDentistCheckup}</span>
              <span className="text-[11px] text-sky-100 block mt-0.5">
                Dokter: {settings.dentistDoctorName}
              </span>
            </div>

            <div className="text-right">
              <span className="text-2xl font-black font-mono tabular-nums">
                {daysLeftCheckup}
              </span>
              <span className="text-[10px] uppercase block font-semibold text-sky-200">
                Hari Lagi
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={checkupDate}
              onChange={(e) => setCheckupDate(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl bg-white/20 border border-white/30 text-xs font-semibold text-white placeholder-white/70 focus:outline-hidden"
            />
            <button
              type="button"
              onClick={handleSaveSchedule}
              className="py-2 px-3 bg-white text-sky-700 hover:bg-sky-50 font-bold text-xs rounded-xl transition-colors whitespace-nowrap"
            >
              Ubah Jadwal
            </button>
          </div>
        </div>

        {/* Daily Notification Scheduler Form */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-sky-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-sky-100 dark:border-slate-800">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Settings className="w-4 h-4 text-teal-600 shrink-0" />
              04. Pengaturan Jam Pengingat Otomatis
            </h3>
            <Bell className="w-4 h-4 text-slate-400" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Pengingat Pagi (Usai Sarapan)
              </label>
              <input
                type="time"
                value={morningTime}
                onChange={(e) => setMorningTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Pengingat Malam (Sebelum Tidur)
              </label>
              <input
                type="time"
                value={nightTime}
                onChange={(e) => setNightTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
            <button
              type="button"
              onClick={handleSaveSchedule}
              className="w-full sm:flex-1 py-2 px-3 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs rounded-xl shadow-xs transition-all"
            >
              Simpan Jadwal Pengingat
            </button>

            <button
              type="button"
              onClick={handleRequestBrowserNotification}
              className="w-full sm:w-auto py-2 px-3 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl transition-colors"
            >
              Izin Notifikasi Web
            </button>

            <button
              type="button"
              onClick={triggerTestInAppReminder}
              className="w-full sm:w-auto py-2 px-3 border border-sky-300 dark:border-sky-800 text-sky-600 dark:text-sky-400 font-semibold text-xs rounded-xl hover:bg-sky-50 dark:hover:bg-sky-950 transition-colors"
            >
              Uji Notifikasi
            </button>
          </div>
        </div>
      </div>

      {/* Section 3: Lencana Pencapaian (Badges Showcase) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-sky-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-sky-100 dark:border-slate-800 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-amber-300 dark:border-amber-700 bg-white shrink-0">
              <img
                src={mascotChampionImg}
                alt="Lencana Gigi Juara"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                05. Lencana Pencapaian Pelajar Rajin
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kumpulkan seluruh lencana untuk menumbuhkan avatar gigimu hingga level maksimal!
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-3 py-1 rounded-full border border-amber-200 dark:border-amber-800 shrink-0">
            {achievements.filter((a) => a.isUnlocked).length} / {achievements.length} Terbuka
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {achievements.map((badge) => (
            <div
              key={badge.id}
              className={`p-3.5 rounded-2xl border text-center flex flex-col items-center justify-between transition-all ${
                badge.isUnlocked
                  ? 'bg-gradient-to-b from-amber-50 to-amber-100/60 dark:from-amber-950/30 dark:to-slate-800 border-amber-300 dark:border-amber-800 shadow-xs'
                  : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-60'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-xl overflow-hidden flex items-center justify-center mb-2 ${
                  badge.isUnlocked
                    ? 'border-2 border-amber-400 bg-white shadow-md shadow-amber-400/30'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
                }`}
              >
                {badge.isUnlocked ? (
                  <img
                    src={mascotChampionImg}
                    alt={badge.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Lock className="w-5 h-5" />
                )}
              </div>

              <div>
                <h5 className="text-[11px] font-bold text-slate-900 dark:text-white line-clamp-1">
                  {badge.title}
                </h5>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                  {badge.description}
                </p>
              </div>

              <span
                className={`mt-2 text-[9px] font-bold px-2 py-0.5 rounded-full ${
                  badge.isUnlocked
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                }`}
              >
                {badge.isUnlocked ? 'Diraih' : 'Terkunci'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
