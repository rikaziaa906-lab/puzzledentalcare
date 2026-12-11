import React, { useState, useEffect } from 'react';
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import {
  db,
  CloudUserAccount,
  CloudAccessLog,
  CloudPuzzleAttempt,
  OperationType,
  handleFirestoreError,
  fetchOperatorAccessStats,
} from '../firebase';
import {
  X,
  Users,
  Smartphone,
  Monitor,
  Tablet,
  Clock,
  Search,
  Download,
  ShieldCheck,
  Activity,
  Mail,
  Trophy,
} from 'lucide-react';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';

interface AccessMonitorModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOwnerAdmin: boolean;
}

function formatFirestoreDate(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Baru saja';
  try {
    return ts.toDate().toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Baru saja';
  }
}

export const AccessMonitorModal: React.FC<AccessMonitorModalProps> = ({
  isOpen,
  onClose,
  isOwnerAdmin,
}) => {
  const [usersList, setUsersList] = useState<CloudUserAccount[]>([]);
  const [logsList, setLogsList] = useState<CloudAccessLog[]>([]);
  const [attemptsList, setAttemptsList] = useState<CloudPuzzleAttempt[]>([]);
  const [activeView, setActiveView] = useState<'users' | 'logs' | 'attempts'>('users');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [deviceFilter, setDeviceFilter] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [exactTotalUsers, setExactTotalUsers] = useState<number | null>(null);
  const [exactTotalLogs, setExactTotalLogs] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen || !isOwnerAdmin) return;

    setLoading(true);
    fetchOperatorAccessStats()
      .then((stats) => {
        setExactTotalUsers(stats.totalUsers);
        setExactTotalLogs(stats.totalAccessLogs);
      })
      .catch(() => {
        // Fallback to snapshot counts
      });

    const usersQ = query(
      collection(db, 'users'),
      orderBy('lastLoginAt', 'desc'),
      limit(150)
    );
    const logsQ = query(
      collection(db, 'access_logs'),
      orderBy('accessedAt', 'desc'),
      limit(200)
    );
    const attemptsQ = query(
      collection(db, 'puzzle_attempts'),
      orderBy('updatedAt', 'desc'),
      limit(200)
    );

    const unsubUsers = onSnapshot(
      usersQ,
      (snap) => {
        const items: CloudUserAccount[] = snap.docs.map((d) => d.data() as CloudUserAccount);
        setUsersList(items);
        setLoading(false);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'users');
      }
    );

    const unsubLogs = onSnapshot(
      logsQ,
      (snap) => {
        const items: CloudAccessLog[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CloudAccessLog, 'id'>),
        }));
        setLogsList(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'access_logs');
      }
    );

    const unsubAttempts = onSnapshot(
      attemptsQ,
      (snap) => {
        const items: CloudPuzzleAttempt[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CloudPuzzleAttempt, 'id'>),
        }));
        setAttemptsList(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'puzzle_attempts');
      }
    );

    return () => {
      unsubUsers();
      unsubLogs();
      unsubAttempts();
    };
  }, [isOpen, isOwnerAdmin]);

  if (!isOpen || !isOwnerAdmin) return null;

  const mobileUsersCount = usersList.filter((u) => u.deviceType === 'Mobile (HP)').length;
  const totalUsersDisplay = Math.max(usersList.length, exactTotalUsers ?? 0);
  const totalSessionsCount = Math.max(logsList.length, exactTotalLogs ?? 0);

  const filteredUsers = usersList.filter((u) => {
    const matchDevice = deviceFilter === 'all' || u.deviceType === deviceFilter;
    const q = searchQuery.toLowerCase();
    const matchText =
      !q ||
      u.displayName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.grade.toLowerCase().includes(q);
    return matchDevice && matchText;
  });

  const filteredLogs = logsList.filter((l) => {
    const matchDevice = deviceFilter === 'all' || l.deviceType === deviceFilter;
    const q = searchQuery.toLowerCase();
    const matchText =
      !q ||
      l.displayName.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      l.grade.toLowerCase().includes(q);
    return matchDevice && matchText;
  });

  const filteredAttempts = attemptsList.filter((a) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      a.displayName.toLowerCase().includes(q) ||
      a.email.toLowerCase().includes(q) ||
      a.grade.toLowerCase().includes(q)
    );
  });

  const handleExportCsv = () => {
    let csv = '';
    let filename = `daftar_akses_gigisehat_${new Date().toISOString().split('T')[0]}.csv`;

    if (activeView === 'attempts') {
      const headers = [
        'Nama Siswa',
        'Email Google',
        'Kelas',
        'Akses Puzzle Ke',
        'Level Dimainkan',
        'Soal Dikerjakan',
        'Jawaban Benar',
        'Total Soal',
        'Nilai (0-100)',
        'Poin Akhir',
        'Terakhir Diperbarui',
      ];
      const rows = attemptsList.map((a) => [
        `"${(a.displayName || '').replace(/"/g, '""')}"`,
        `"${(a.email || '').replace(/"/g, '""')}"`,
        `"${(a.grade || '').replace(/"/g, '""')}"`,
        a.accessNumber,
        `"Lv ${(a.levelsPlayed || []).join(', ')}"`,
        a.questionsAnswered,
        a.correctAnswers,
        a.totalQuestions,
        a.finalScorePercent,
        a.earnedPoints,
        `"${formatFirestoreDate(a.updatedAt)}"`,
      ]);
      csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      filename = `poin_akses_puzzle_gigisehat_${new Date().toISOString().split('T')[0]}.csv`;
    } else {
      const headers = [
        'Nama',
        'Email Google',
        'Kelas',
        'Umur',
        'Perangkat',
        'Browser/OS',
        'Total Login',
        'Akses Puzzle',
        'Poin Puzzle Terakhir',
        'Total Poin',
        'Terakhir Akses',
      ];
      const rows = usersList.map((u) => [
        `"${(u.displayName || '').replace(/"/g, '""')}"`,
        `"${(u.email || '').replace(/"/g, '""')}"`,
        `"${(u.grade || '').replace(/"/g, '""')}"`,
        u.age,
        `"${u.deviceType}"`,
        `"${(u.userAgentSummary || '').replace(/"/g, '""')}"`,
        u.loginCount,
        u.puzzleAccessCount ?? 0,
        u.lastPuzzlePoints ?? 0,
        u.totalScore,
        `"${formatFirestoreDate(u.lastLoginAt)}"`,
      ]);
      csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderDeviceIcon = (type: string) => {
    if (type === 'Mobile (HP)') return <Smartphone className="w-3.5 h-3.5 text-emerald-600" />;
    if (type === 'Tablet') return <Tablet className="w-3.5 h-3.5 text-violet-600" />;
    return <Monitor className="w-3.5 h-3.5 text-amber-600" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="relative w-full max-w-4xl bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl border border-amber-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-orange-100 via-rose-50 to-emerald-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-orange-200 dark:border-slate-700 text-slate-950 dark:text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 p-1 rounded-xl border-2 border-orange-400 dark:border-slate-600 bg-orange-200 shadow-sm shrink-0">
              <div className="w-full h-full rounded-lg overflow-hidden">
                <img
                  src={brandLogoImg}
                  alt="Logo GigiSehat Operator"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.14]"
                />
              </div>
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black truncate">
                Pemantauan Akses &amp; Poin Siswa (Operator)
              </h3>
              <p className="text-[11px] text-slate-700 dark:text-slate-300 truncate">
                Rekap akun Google siswa, riwayat login, jumlah akses puzzle, dan poin kuis 23 soal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 sm:px-6 bg-stone-50/90 dark:bg-slate-800/50 border-b border-amber-100 dark:border-slate-800">
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Jumlah Pengakses</span>
            <span className="text-lg font-black text-slate-900 dark:text-white font-mono">
              {totalUsersDisplay}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Akses via HP</span>
            <span className="text-lg font-black text-violet-700 dark:text-violet-400 font-mono">
              {mobileUsersCount}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Total Sesi Masuk</span>
            <span className="text-lg font-black text-emerald-700 dark:text-emerald-400 font-mono">
              {totalSessionsCount}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-orange-200 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Akses Puzzle Tercatat</span>
            <span className="text-lg font-black text-amber-600 dark:text-amber-400 font-mono">
              {attemptsList.length}x
            </span>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="p-4 sm:px-6 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveView('users')}
              className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeView === 'users'
                  ? 'bg-amber-200 dark:bg-amber-300 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Daftar Akun ({usersList.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('attempts')}
              className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeView === 'attempts'
                  ? 'bg-emerald-200 dark:bg-emerald-300 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Poin & Akses Puzzle ({attemptsList.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('logs')}
              className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeView === 'logs'
                  ? 'bg-violet-200 dark:bg-violet-300 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Waktu Akses ({logsList.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-44">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama / email / kelas..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {activeView !== 'attempts' && (
              <select
                value={deviceFilter}
                onChange={(e) => setDeviceFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <option value="all">Semua Perangkat</option>
                <option value="Mobile (HP)">HP (Mobile)</option>
                <option value="Tablet">Tablet</option>
                <option value="Desktop">Laptop / PC</option>
              </select>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
              title="Unduh rekap data sebagai CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Unduh CSV</span>
            </button>
          </div>
        </div>

        {/* List Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2.5">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Memuat data akses pengguna secara real-time...
            </div>
          ) : activeView === 'users' ? (
            filteredUsers.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Belum ada data akun yang sesuai filter.
              </div>
            ) : (
              filteredUsers.map((u) => (
                <div
                  key={u.uid}
                  className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {u.photoURL ? (
                      <img
                        src={u.photoURL}
                        alt={u.displayName}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-xl object-cover border border-amber-300 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                        {u.displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {u.displayName}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                          {u.grade} · {u.age} Thn
                        </span>
                        {(u.puzzleAccessCount ?? 0) > 0 && (
                          <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-md">
                            Puzzle: {u.puzzleAccessCount}x Akses · {u.lastPuzzlePoints ?? 0} Pts ({u.lastPuzzleAnsweredCount ?? 0}/23 soal)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        <Mail className="w-3 h-3 shrink-0" />
                        <span className="truncate">{u.email}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 sm:text-right text-[11px] shrink-0">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                      {renderDeviceIcon(u.deviceType)}
                      <span>{u.userAgentSummary || u.deviceType}</span>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">
                        {u.loginCount}x Masuk · {u.totalScore} Poin
                      </span>
                      <span className="flex items-center gap-1 sm:justify-end">
                        <Clock className="w-3 h-3" />
                        {formatFirestoreDate(u.lastLoginAt)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : activeView === 'attempts' ? (
            filteredAttempts.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Belum ada riwayat poin akses puzzle siswa yang tercatat.
              </div>
            ) : (
              filteredAttempts.map((att) => (
                <div
                  key={att.id}
                  className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-black bg-amber-400 text-slate-950 px-2 py-0.5 rounded-md font-mono">
                        Akses #{att.accessNumber}
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {att.displayName}
                      </span>
                      <span className="text-[11px] font-semibold text-violet-800 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60 px-2 py-0.5 rounded-md">
                        {att.grade}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{att.email}</span>
                      <span>·</span>
                      <span>Level dimainkan: {(att.levelsPlayed || [1]).map((l) => `Lv.${l}`).join(', ')}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:text-right shrink-0">
                    <div className="px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 text-[11px]">
                      <span className="font-bold text-slate-800 dark:text-slate-200 block font-mono">
                        {att.questionsAnswered}/{att.totalQuestions} Soal
                      </span>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                        Benar: {att.correctAnswers} · Nilai {att.finalScorePercent}
                      </span>
                    </div>
                    <div>
                      <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono block">
                        +{att.earnedPoints} Poin
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 sm:justify-end">
                        <Clock className="w-3 h-3" />
                        {formatFirestoreDate(att.updatedAt)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : filteredLogs.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Belum ada riwayat log akses yang sesuai filter.
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {log.displayName}
                  </span>{' '}
                  <span className="text-slate-500 dark:text-slate-400">
                    ({log.email}) · {log.grade}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                  <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                    {renderDeviceIcon(log.deviceType)}
                    {log.userAgentSummary}
                  </span>
                  <span className="font-mono">{formatFirestoreDate(log.accessedAt)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
