import React, { useState } from 'react';
import { UserProfile, LeaderboardEntry } from '../types';
import { INITIAL_LEADERBOARD, MASCOT_IMAGE_URL } from '../data/educationalContent';
import { sounds } from '../utils/soundEffects';
import { triggerConfetti } from '../utils/confetti';
import {
  Trophy,
  Medal,
  Flame,
  Star,
  Sparkles,
  Shield,
  Crown,
  Heart,
  TrendingUp,
} from 'lucide-react';

interface LeaderboardAndAvatarProps {
  user: UserProfile;
}

export const LeaderboardAndAvatar: React.FC<LeaderboardAndAvatarProps> = ({ user }) => {
  const [filterGrade, setFilterGrade] = useState<string>('all');
  const [cheered, setCheered] = useState<boolean>(false);

  // Avatar Evolution Tier Calculation
  const getAvatarTier = (score: number) => {
    if (score >= 1000) {
      return {
        level: 4,
        title: 'Master Senyum Berlian',
        badge: '👑 Mahkota Emas',
        perk: 'Enamel terproteksi 100% dari asam dan bakteri',
        nextScore: 1500,
        currentProgress: 100,
        glowColor: 'from-amber-400 via-sky-400 to-indigo-500',
      };
    }
    if (score >= 600) {
      return {
        level: 3,
        title: 'Ksatria Perisai Enamel',
        badge: '🛡️ Perisai Kalsium',
        perk: 'Kebal asam pH 5.5 berkat mineralisasi kalsium optimal',
        nextScore: 1000,
        currentProgress: Math.min(100, Math.floor(((score - 600) / 400) * 100)),
        glowColor: 'from-sky-400 to-blue-600',
      };
    }
    if (score >= 250) {
      return {
        level: 2,
        title: 'Gigi Putih Berkilau',
        badge: '✨ Bintang Bersinar',
        perk: 'Permukaan licin bebas plak dan nafas segar sepanjang hari',
        nextScore: 600,
        currentProgress: Math.min(100, Math.floor(((score - 250) / 350) * 100)),
        glowColor: 'from-teal-400 to-sky-500',
      };
    }
    return {
      level: 1,
      title: 'Gigi Ceria Pemula',
      badge: '🌱 Tunas Sehat',
      perk: 'Mulai membangun kebiasaan sikat gigi 2 menit teratur',
      nextScore: 250,
      currentProgress: Math.min(100, Math.floor((score / 250) * 100)),
      glowColor: 'from-sky-300 to-sky-500',
    };
  };

  const tier = getAvatarTier(user.totalScore);

  // Combine leaderboard with current user
  const fullLeaderboard: LeaderboardEntry[] = [
    ...INITIAL_LEADERBOARD,
    {
      rank: 0, // calculated below
      name: user.name,
      grade: user.grade,
      score: user.totalScore,
      streak: user.streakDays,
      isCurrentUser: true,
    },
  ];

  // Sort descending by score
  fullLeaderboard.sort((a, b) => b.score - a.score);
  fullLeaderboard.forEach((entry, idx) => {
    entry.rank = idx + 1;
  });

  const filteredEntries = filterGrade === 'all'
    ? fullLeaderboard
    : fullLeaderboard.filter((entry) => entry.grade.toLowerCase().includes(filterGrade.toLowerCase()));

  const handleCheerMascot = () => {
    setCheered(true);
    sounds.playVictorySound();
    triggerConfetti();
    setTimeout(() => setCheered(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 rounded-3xl p-6 text-white shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full backdrop-blur-xs">
              Motivasi & Komparasi Sehat
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-1">
              Evolusi Avatar Gigi Juara & Papan Peringkat
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 mt-1 max-w-xl">
              Lihat bagaimana avatar gigimu berevolusi semakin kuat dan bersinar seiring dengan bertambahnya poin sikat gigimu!
            </p>
          </div>

          <button
            type="button"
            onClick={handleCheerMascot}
            className="py-2.5 px-4 bg-white text-sky-700 hover:bg-sky-50 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            Beri Semangat Avatar!
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Growing Avatar Mascot Visualizer */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-sky-200 dark:border-slate-800 shadow-xs flex flex-col items-center">
          <div className="w-full flex items-center justify-between pb-3 border-b border-sky-100 dark:border-slate-800 mb-4">
            <span className="text-xs font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
              Avatar Gigi Juara
            </span>
            <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
              Level {tier.level}
            </span>
          </div>

          {/* Interactive Mascot Stage */}
          <div className="relative my-4 flex flex-col items-center">
            {/* Ambient Background Aura */}
            <div
              className={`absolute -inset-4 rounded-full bg-gradient-to-tr ${tier.glowColor} opacity-20 blur-xl ${
                cheered ? 'scale-125 transition-transform duration-500' : ''
              }`}
            ></div>

            {/* Mascot Image Box */}
            <div
              onClick={handleCheerMascot}
              className={`relative w-44 h-44 rounded-3xl overflow-hidden bg-white border-4 border-sky-300 dark:border-slate-700 shadow-xl cursor-pointer transition-all duration-300 ${
                cheered ? 'scale-110 rotate-3' : 'hover:scale-105'
              }`}
            >
              <img
                src={MASCOT_IMAGE_URL}
                alt="Avatar Gigi Juara"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />

              {/* Crown for level 4 */}
              {tier.level >= 4 && (
                <div className="absolute top-2 right-2 bg-amber-400 text-slate-900 p-1 rounded-full shadow-md">
                  <Crown className="w-5 h-5" />
                </div>
              )}
            </div>

            {/* Mascot Title & Badge */}
            <h3 className="text-lg font-black text-slate-900 dark:text-white mt-4">
              {tier.title}
            </h3>
            <span className="text-xs font-bold text-sky-600 dark:text-sky-400 mt-0.5">
              {tier.badge}
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center max-w-xs mt-1.5 leading-relaxed">
              "{tier.perk}"
            </p>
          </div>

          {/* Evolution Progress Bar */}
          <div className="w-full mt-4 p-4 rounded-2xl bg-sky-50/70 dark:bg-slate-800/60 border border-sky-200 dark:border-slate-700 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Progres Menuju Level Berikutnya
              </span>
              <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
                {user.totalScore} / {tier.nextScore} Poin
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-500 rounded-full"
                style={{ width: `${tier.currentProgress}%` }}
              ></div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 text-right">
              {tier.level < 4 ? `Kurang ${Math.max(0, tier.nextScore - user.totalScore)} poin lagi untuk berevolusi!` : 'Level maksimal tercapai! Enamel sekuat berlian!'}
            </p>
          </div>
        </div>

        {/* Right Zone: Class Leaderboard */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-sky-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-sky-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Papan Peringkat Sahabat Gigi Remaja
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bandingkan total skor dan streak menyikat gigi bersama teman-temanmu
              </p>
            </div>

            {/* Filter buttons */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setFilterGrade('all')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  filterGrade === 'all'
                    ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setFilterGrade('7')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  filterGrade === '7'
                    ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Kelas 7
              </button>
              <button
                onClick={() => setFilterGrade('8')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  filterGrade === '8'
                    ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Kelas 8
              </button>
              <button
                onClick={() => setFilterGrade('9')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  filterGrade === '9'
                    ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Kelas 9
              </button>
            </div>
          </div>

          {/* Leaderboard Table / Rows */}
          <div className="space-y-2">
            {filteredEntries.map((entry) => {
              const isFirst = entry.rank === 1;
              const isSecond = entry.rank === 2;
              const isThird = entry.rank === 3;

              return (
                <div
                  key={`${entry.name}-${entry.rank}`}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                    entry.isCurrentUser
                      ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-700 ring-2 ring-sky-400/20 shadow-xs'
                      : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Rank Badge */}
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                        isFirst
                          ? 'bg-amber-400 text-slate-900 shadow-xs'
                          : isSecond
                          ? 'bg-slate-300 text-slate-800'
                          : isThird
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isFirst ? '🥇' : isSecond ? '🥈' : isThird ? '🥉' : entry.rank}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {entry.name}
                        </span>
                        {entry.isCurrentUser && (
                          <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 bg-sky-100 dark:bg-sky-900/60 px-1.5 py-0.2 rounded-sm">
                            Kamu
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                        {entry.grade}
                      </span>
                    </div>
                  </div>

                  {/* Score & Streak */}
                  <div className="flex items-center gap-4 shrink-0 text-right">
                    <span className="flex items-center gap-1 text-xs font-bold text-rose-500">
                      <Flame className="w-3.5 h-3.5 fill-rose-500" />
                      {entry.streak}h
                    </span>
                    <span className="font-mono font-bold text-xs sm:text-sm text-sky-600 dark:text-sky-400 tabular-nums min-w-[70px]">
                      {entry.score} pts
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
