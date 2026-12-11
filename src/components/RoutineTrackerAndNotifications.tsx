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
import cardBrushingImg from '../assets/images/icon_card_brushing_peach_1796963844619.jpg';
import teenMascotImg from '../assets/images/teen_mascot_smile_flat_1796962674715.jpg';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';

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
        <div className="p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-between gap-2 shadow-lg animate-in slide-in-from-top-4">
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
        <div className="lg:col-span-4 bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-6 border border-amber-200/90 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-amber-100 dark:border-slate-800 gap-2">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
              <div className="w-9 h-9 p-0.5 rounded-xl border-2 border-emerald-400 dark:border-slate-700 bg-emerald-200 shrink-0">
                <div className="w-full h-full rounded-full overflow-hidden">
                  <img
                    src={cardBrushingImg}
                    alt="Rutinitas Sikat Gigi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.18]"
                  />
                </div>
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
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between group ${
              user.morningCheckedToday
                ? 'bg-amber-200 dark:bg-amber-300 border-amber-500 ring-1 ring-amber-400 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:bg-amber-100 hover:border-amber-400 active:bg-amber-200 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">☀️</span>
              <div>
                <h4 className={`text-xs font-extrabold ${
                  user.morningCheckedToday
                    ? 'text-slate-950'
                    : 'text-slate-900 dark:text-white group-hover:text-slate-950 dark:group-hover:text-white'
                }`}>
                  Pagi Usai Sarapan
                </h4>
                <p className={`text-[11px] ${
                  user.morningCheckedToday
                    ? 'text-slate-800 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-300'
                }`}>
                  Target: Minimal 2 Menit (120 Detik)
                </p>
              </div>
            </div>
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
                user.morningCheckedToday
                  ? 'bg-slate-950 border-slate-950 text-amber-200'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            >
              {user.morningCheckedToday && <CheckCircle2 className="w-4 h-4" />}
            </div>
          </div>

          {/* Night Check */}
          <div
            onClick={() => onQuickBrushToggle('night')}
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between group ${
              user.nightCheckedToday
                ? 'bg-emerald-200 dark:bg-emerald-300 border-emerald-500 ring-1 ring-emerald-400 shadow-xs'
                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:bg-emerald-100 hover:border-emerald-400 active:bg-emerald-200 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🌙</span>
              <div>
                <h4 className={`text-xs font-extrabold ${
                  user.nightCheckedToday
                    ? 'text-slate-950'
                    : 'text-slate-900 dark:text-white group-hover:text-slate-950 dark:group-hover:text-white'
                }`}>
                  Malam Sebelum Tidur
                </h4>
                <p className={`text-[11px] ${
                  user.nightCheckedToday
                    ? 'text-slate-800 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-300'
                }`}>
                  Krusial untuk mencegah plak semalaman
                </p>
              </div>
            </div>
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
                user.nightCheckedToday
                  ? 'bg-slate-950 border-slate-950 text-emerald-200'
                  : 'border-slate-300 dark:border-slate-600'
              }`}
            >
              {user.nightCheckedToday && <CheckCircle2 className="w-4 h-4" />}
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateToBrushing}
            className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            Buka Timer Sikat Gigi 2 Menit
          </button>
        </div>

        {/* Weekly 7-Day Calendar Tracker */}
        <div className="lg:col-span-8 bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-6 border border-amber-200/90 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-amber-100 dark:border-slate-800 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 p-1 rounded-xl border-2 border-orange-400 dark:border-slate-700 bg-orange-200 shrink-0">
                <div className="w-full h-full rounded-lg overflow-hidden">
                  <img
                    src={brandLogoImg}
                    alt="Progres Mingguan"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.14]"
                  />
                </div>
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  02. Pelacak Progres Mingguan (Kedisiplinan 7 Hari)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Pantau keteraturan menyikat gigi 2x sehari secara konsisten.
                </p>
              </div>
            </div>

            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 rounded-full">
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
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/25 shadow-xs'
                    : 'bg-stone-50/60 dark:bg-slate-800/40 border-stone-200 dark:border-slate-800'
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
        <div className="lg:col-span-6 bg-gradient-to-br from-violet-100 via-fuchsia-50 to-amber-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-2 border-violet-300 dark:border-slate-700 rounded-3xl p-6 text-slate-950 dark:text-white shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-extrabold uppercase tracking-wider bg-white/90 dark:bg-slate-800 text-violet-900 dark:text-violet-300 border border-violet-300 dark:border-slate-600 px-3 py-1 rounded-full">
              Rekomendasi Rutin 6 Bulan Sekali
            </span>
            <div className="w-11 h-11 rounded-xl border border-violet-300 dark:border-slate-600 bg-violet-200 dark:bg-violet-900/60 text-violet-900 dark:text-violet-200 flex items-center justify-center shadow-sm shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
          </div>

          <div>
            <h3 className="text-lg sm:text-xl font-black text-slate-950 dark:text-white">
              03. Pemeriksaan Rutin ke Dokter Gigi
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">
              Pembersihan karang gigi (scaling) dan deteksi dini lubang tersembunyi.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/85 dark:bg-slate-800/80 border border-violet-200 dark:border-slate-700 flex items-center justify-between">
            <div>
              <span className="text-xs text-violet-800 dark:text-violet-300 font-semibold block">Jadwal Periksa Berikutnya:</span>
              <span className="text-sm font-bold text-slate-950 dark:text-white">{settings.nextDentistCheckup}</span>
              <span className="text-[11px] text-slate-600 dark:text-slate-300 block mt-0.5">
                Dokter: {settings.dentistDoctorName}
              </span>
            </div>

            <div className="text-right">
              <span className="text-2xl font-black font-mono tabular-nums text-violet-700 dark:text-violet-300">
                {daysLeftCheckup}
              </span>
              <span className="text-[10px] uppercase block font-semibold text-violet-700 dark:text-violet-300">
                Hari Lagi
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={checkupDate}
              onChange={(e) => setCheckupDate(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl bg-white/90 dark:bg-slate-800 border border-violet-300 dark:border-slate-600 text-xs font-semibold text-slate-950 dark:text-white focus:outline-hidden"
            />
            <button
              type="button"
              onClick={handleSaveSchedule}
              className="py-2 px-3 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              Ubah Jadwal
            </button>
          </div>
        </div>

        {/* Daily Notification Scheduler Form */}
        <div className="lg:col-span-6 bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-6 border border-amber-200/90 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-amber-100 dark:border-slate-800">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Settings className="w-4 h-4 text-emerald-600 shrink-0" />
              04. Pengaturan Jam Pengingat Otomatis
            </h3>
            <Bell className="w-4 h-4 text-amber-500" />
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
                className="w-full px-3 py-2 rounded-xl border border-amber-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white"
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
                className="w-full px-3 py-2 rounded-xl border border-amber-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
            <button
              type="button"
              onClick={handleSaveSchedule}
              className="w-full sm:flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
            >
              Simpan Jadwal Pengingat
            </button>

            <button
              type="button"
              onClick={handleRequestBrowserNotification}
              className="w-full sm:w-auto py-2 px-3 border border-amber-200 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Izin Notifikasi Web
            </button>

            <button
              type="button"
              onClick={triggerTestInAppReminder}
              className="w-full sm:w-auto py-2 px-3 border border-violet-300 dark:border-violet-800 text-violet-700 dark:text-violet-400 font-semibold text-xs rounded-xl hover:bg-violet-50 dark:hover:bg-violet-950 transition-colors cursor-pointer"
            >
              Uji Notifikasi
            </button>
          </div>
        </div>
      </div>

      {/* Section 3: Lencana Pencapaian (Badges Showcase) */}
      <div className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-6 border border-amber-200/90 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-amber-100 dark:border-slate-800 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-amber-300 dark:border-amber-700 bg-white shrink-0">
              <img
                src={teenMascotImg}
                alt="Lencana GigiSehat Remaja"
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
                    src={teenMascotImg}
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
