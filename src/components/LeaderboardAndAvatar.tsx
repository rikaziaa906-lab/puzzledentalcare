import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { auth, db, CloudLeaderboardItem, OperationType, handleFirestoreError } from '../firebase';
import { UserProfile } from '../types';
import { MASCOT_IMAGE_URL } from '../data/educationalContent';
import { sounds } from '../utils/soundEffects';
import { triggerConfetti } from '../utils/confetti';
import {
  Trophy,
  Flame,
  Sparkles,
  Crown,
  Loader2,
  Users,
} from 'lucide-react';
import mascotChampionImg from '../assets/images/mascot_tooth_champion_1792925489190.jpg';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_1796960473246.jpg';

interface LeaderboardAndAvatarProps {
  user: UserProfile;
}

interface RankedLeaderboardItem {
  uid: string;
  rank: number;
  name: string;
  grade: string;
  score: number;
  streak: number;
  isCurrentUser: boolean;
}

export const LeaderboardAndAvatar: React.FC<LeaderboardAndAvatarProps> = ({ user }) => {
  const [filterGrade, setFilterGrade] = useState<string>('all');
  const [cheered, setCheered] = useState<boolean>(false);
  const [cloudEntries, setCloudEntries] = useState<CloudLeaderboardItem[]>([]);
  const [loadingCloud, setLoadingCloud] = useState<boolean>(true);

  useEffect(() => {
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.emailVerified) {
      setLoadingCloud(false);
      return;
    }

    const q = query(
      collection(db, 'leaderboard'),
      orderBy('totalScore', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items: CloudLeaderboardItem[] = snap.docs.map((d) => d.data() as CloudLeaderboardItem);
        setCloudEntries(items);
        setLoadingCloud(false);
      },
      (err) => {
        setLoadingCloud(false);
        handleFirestoreError(err, OperationType.LIST, 'leaderboard');
      }
    );

    return () => unsubscribe();
  }, []);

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
  const currentUid = auth.currentUser?.uid || 'local-user';

  // Build ranked leaderboard from live Firestore records (fallback to current user if snapshot hasn't arrived)
  const mergedMap = new Map<string, Omit<RankedLeaderboardItem, 'rank'>>();
  cloudEntries.forEach((item) => {
    const isMe = item.uid === currentUid;
    mergedMap.set(item.uid, {
      uid: item.uid,
      name: isMe ? user.name : item.displayName,
      grade: isMe ? user.grade : item.grade,
      score: isMe ? Math.max(user.totalScore, item.totalScore) : item.totalScore,
      streak: isMe ? Math.max(user.streakDays, item.streakDays) : item.streakDays,
      isCurrentUser: isMe,
    });
  });

  if (!mergedMap.has(currentUid)) {
    mergedMap.set(currentUid, {
      uid: currentUid,
      name: user.name,
      grade: user.grade,
      score: user.totalScore,
      streak: user.streakDays,
      isCurrentUser: true,
    });
  }

  const fullLeaderboard: RankedLeaderboardItem[] = Array.from(mergedMap.values())
    .sort((a, b) => b.score - a.score)
    .map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));

  const filteredEntries =
    filterGrade === 'all'
      ? fullLeaderboard
      : fullLeaderboard.filter((entry) =>
          entry.grade.toLowerCase().includes(filterGrade.toLowerCase())
        );

  const handleCheerMascot = () => {
    setCheered(true);
    sounds.playVictorySound();
    triggerConfetti();
    setTimeout(() => setCheered(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-sky-600 via-sky-700 to-teal-600 rounded-3xl p-6 text-white shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-white/40 bg-white shadow-md shrink-0">
              <img
                src={mascotChampionImg}
                alt="Logo Avatar Gigi Juara"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full backdrop-blur-xs">
                Motivasi &amp; Peringkat Kelas 9
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-1.5">
                Evolusi Avatar Gigi Juara &amp; Papan Peringkat
              </h2>
              <p className="text-xs sm:text-sm text-sky-100 mt-1 max-w-xl">
                Lihat perkembangan avatar gigimu dan bandingkan total skor secara langsung dengan teman-teman kelas 9!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCheerMascot}
            className="py-2.5 px-4 bg-white text-sky-700 hover:bg-sky-50 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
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
            <span className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              01. Avatar Gigi Juara
            </span>
            <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
              Level {tier.level}
            </span>
          </div>

          {/* Interactive Mascot Stage */}
          <div className="relative my-4 flex flex-col items-center">
            <div
              className={`absolute -inset-4 rounded-full bg-gradient-to-tr ${tier.glowColor} opacity-20 blur-xl ${
                cheered ? 'scale-125 transition-transform duration-500' : ''
              }`}
            ></div>

            <div
              onClick={handleCheerMascot}
              className={`relative w-44 h-44 rounded-3xl overflow-hidden bg-white border-4 border-sky-300 dark:border-slate-700 shadow-xl cursor-pointer transition-all duration-300 ${
                cheered ? 'scale-110 rotate-3' : 'hover:scale-105'
              }`}
            >
              <img
                src={MASCOT_IMAGE_URL}
                alt="Avatar Gigi Juara"
                className="w-full h-full object-cover"
              />

              {tier.level >= 4 && (
                <div className="absolute top-2 right-2 bg-amber-400 text-slate-900 p-1 rounded-full shadow-md">
                  <Crown className="w-5 h-5" />
                </div>
              )}
            </div>

            <h3 className="text-lg font-black text-slate-900 dark:text-white mt-4">
              {tier.title}
            </h3>
            <span className="text-xs font-bold text-sky-600 dark:text-sky-400 mt-0.5">
              {tier.badge}
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center max-w-xs mt-1.5 leading-relaxed">
              &ldquo;{tier.perk}&rdquo;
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
              {tier.level < 4
                ? `Kurang ${Math.max(0, tier.nextScore - user.totalScore)} poin lagi untuk berevolusi!`
                : 'Level maksimal tercapai! Enamel sekuat berlian!'}
            </p>
          </div>
        </div>

        {/* Right Zone: Live Firestore Leaderboard */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-sky-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-sky-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl overflow-hidden border border-sky-200 dark:border-slate-700 shrink-0">
                <img
                  src={brandLogoImg}
                  alt="Papan Peringkat GigiSehat"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  02. Papan Peringkat Sahabat Gigi Kelas 9
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Skor langsung tersinkronisasi dari seluruh siswa yang aktif belajar
                </p>
              </div>
            </div>

            {/* Grade 9A - 9F Filter buttons */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-semibold">
              {[
                { id: 'all', label: 'Semua' },
                { id: '9A', label: '9A' },
                { id: '9B', label: '9B' },
                { id: '9C', label: '9C' },
                { id: '9D', label: '9D' },
                { id: '9E', label: '9E' },
                { id: '9F', label: '9F' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterGrade(tab.id)}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    filterGrade === tab.id
                      ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loadingCloud ? (
            <div className="py-12 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
              <Loader2 className="w-5 h-5 text-sky-500 animate-spin" />
              <span>Memuat peringkat siswa...</span>
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 space-y-2">
              <Users className="w-8 h-8 text-sky-400 opacity-60 mx-auto" />
              <p>Belum ada peserta tercatat di filter kelas {filterGrade}.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredEntries.map((entry) => {
                const isFirst = entry.rank === 1;
                const isSecond = entry.rank === 2;
                const isThird = entry.rank === 3;

                return (
                  <div
                    key={entry.uid}
                    className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                      entry.isCurrentUser
                        ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-700 ring-2 ring-sky-400/20 shadow-xs'
                        : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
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

              {fullLeaderboard.length === 1 && (
                <p className="text-[11px] text-center text-slate-400 pt-2">
                  Skor kamu otomatis masuk ke papan peringkat bersama teman kelas 9 yang login menggunakan Google.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
