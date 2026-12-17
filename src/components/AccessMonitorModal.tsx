import React, { useState, useEffect, useCallback } from 'react';
import {
  collection,
  query,
  limit,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import {
  db,
  CloudUserAccount,
  CloudAccessLog,
  CloudGuestAccessLog,
  CloudPuzzleAttempt,
  CloudGuestPuzzleAttempt,
  CloudStudentScoreSummary,
  fetchOperatorAccessStats,
  fetchAllAccessMonitorData,
  clearAllStudentAccessLogs,
} from '../firebase';
import {
  normalizeStudentNameKey,
  aggregateDailyBestSessions,
  getLocalDateKeyFromTimestamp,
  DailySessionCandidate,
} from '../utils/storage';
import {
  X,
  Users,
  Smartphone,
  Monitor,
  Tablet,
  Clock,
  Search,
  Download,
  Activity,
  Mail,
  Trophy,
  UserCheck,
  Database,
  Trash2,
  Loader2,
  AlertTriangle,
  RefreshCw,
  Crown,
  Medal,
  Award,
  Lock,
} from 'lucide-react';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';

interface AccessMonitorModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOwnerAdmin: boolean;
  onLogsCleared?: () => void;
}

interface UnifiedVisitorRow {
  rowKey: string;
  source: 'google' | 'direct';
  displayName: string;
  subtitle: string;
  grade: string;
  age: number;
  photoURL?: string;
  deviceType: 'Mobile (HP)' | 'Tablet' | 'Desktop';
  userAgentSummary: string;
  visitCount: number;
  totalScore: number;
  puzzleAccessCount: number;
  rawPuzzleAccessCount?: number;
  lastPuzzlePoints: number;
  lastPuzzleAnsweredCount: number;
  lastAccessedAt?: Timestamp | null;
}

interface UnifiedAccessLogRow {
  rowKey: string;
  source: 'google' | 'direct';
  displayName: string;
  identityLabel: string;
  grade: string;
  deviceType: 'Mobile (HP)' | 'Tablet' | 'Desktop';
  userAgentSummary: string;
  accessedAt?: Timestamp | null;
}

interface UnifiedPuzzleAttemptRow {
  rowKey: string;
  sessionId: string;
  source: 'google' | 'direct';
  displayName: string;
  identityLabel: string;
  grade: string;
  accessNumber: number;
  levelsPlayed: number[];
  questionsAnswered: number;
  correctAnswers: number;
  totalQuestions: number;
  earnedPoints: number;
  finalScorePercent: number;
  isDailyWinner?: boolean;
  timestamp?: Timestamp | null;
}

interface ChampionStandingRow {
  rank: number;
  studentKey: string;
  displayName: string;
  grade: string;
  source: 'google' | 'direct';
  sessionsCount: number;
  rawSessionsCount: number;
  totalPoints: number;
  averageScorePercent: number;
  bestScorePercent: number;
  totalCorrect: number;
  totalAnswered: number;
  qualified4x: boolean;
}

const GRADE_FILTERS = ['all', '9A', '9B', '9C', '9D', '9E', '9F', '9G', '9H'];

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

function getTimestampMillis(ts?: Timestamp | null): number {
  if (!ts || typeof ts.toMillis !== 'function') return 0;
  try {
    return ts.toMillis();
  } catch {
    return 0;
  }
}

export const AccessMonitorModal: React.FC<AccessMonitorModalProps> = ({
  isOpen,
  onClose,
  isOwnerAdmin,
  onLogsCleared,
}) => {
  const [usersList, setUsersList] = useState<CloudUserAccount[]>([]);
  const [guestLogsList, setGuestLogsList] = useState<CloudGuestAccessLog[]>([]);
  const [logsList, setLogsList] = useState<CloudAccessLog[]>([]);
  const [attemptsList, setAttemptsList] = useState<CloudPuzzleAttempt[]>([]);
  const [guestAttemptsList, setGuestAttemptsList] = useState<CloudGuestPuzzleAttempt[]>([]);
  const [studentSummariesList, setStudentSummariesList] = useState<CloudStudentScoreSummary[]>([]);
  const [activeView, setActiveView] = useState<'users' | 'champions' | 'attempts' | 'logs'>('users');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [deviceFilter, setDeviceFilter] = useState<string>('all');
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState<boolean>(false);
  const [clearingLogs, setClearingLogs] = useState<boolean>(false);
  const [clearNotice, setClearNotice] = useState<string | null>(null);
  const [exactTotalUsers, setExactTotalUsers] = useState<number | null>(null);
  const [exactTotalLogs, setExactTotalLogs] = useState<number | null>(null);

  const stampSyncTime = () => {
    try {
      setLastSyncedAt(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    } catch {
      setLastSyncedAt('Baru saja');
    }
  };

  const handleManualSync = useCallback(async () => {
    if (!isOwnerAdmin) return;
    setSyncing(true);
    setSyncError(null);
    try {
      const [bundle, stats] = await Promise.all([
        fetchAllAccessMonitorData(),
        fetchOperatorAccessStats().catch(() => null),
      ]);
      setUsersList(bundle.users);
      setLogsList(bundle.logs);
      setGuestLogsList(bundle.guestLogs);
      setAttemptsList(bundle.attempts);
      setGuestAttemptsList(bundle.guestAttempts);
      setStudentSummariesList(bundle.studentSummaries || []);
      if (stats) {
        setExactTotalUsers(stats.totalUsers);
        setExactTotalLogs(stats.totalAccessLogs);
      }
      stampSyncTime();
    } catch (err) {
      console.error('Manual access monitor sync error:', err);
      setSyncError('Sebagian data akses gagal disinkronkan dari server. Coba tekan Sinkronkan lagi.');
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [isOwnerAdmin]);

  useEffect(() => {
    if (!isOpen || !isOwnerAdmin) return;

    setLoading(true);
    setSyncError(null);
    handleManualSync();

    // Index-free queries so Firestore Enterprise never rejects queries due to missing indexes;
    // rows are sorted descending client-side via getTimestampMillis.
    const usersQ = query(collection(db, 'users'), limit(300));
    const logsQ = query(collection(db, 'access_logs'), limit(300));
    const guestLogsQ = query(collection(db, 'guest_access_logs'), limit(400));
    const attemptsQ = query(collection(db, 'puzzle_attempts'), limit(400));
    const guestAttemptsQ = query(collection(db, 'guest_puzzle_attempts'), limit(500));
    const summariesQ = query(collection(db, 'student_score_summaries'), limit(300));

    const handleSnapshotErr = (colName: string) => (err: unknown) => {
      console.error(`Snapshot listener error (${colName}):`, err);
      setSyncError(`Gagal menyinkronkan koleksi ${colName} secara real-time. Klik "Sinkronkan" untuk muat ulang.`);
      setLoading(false);
    };

    const unsubUsers = onSnapshot(
      usersQ,
      (snap) => {
        const items: CloudUserAccount[] = snap.docs.map((d) => d.data() as CloudUserAccount);
        setUsersList(items);
        setLoading(false);
        stampSyncTime();
      },
      handleSnapshotErr('users')
    );

    const unsubLogs = onSnapshot(
      logsQ,
      (snap) => {
        const items: CloudAccessLog[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CloudAccessLog, 'id'>),
        }));
        setLogsList(items);
        stampSyncTime();
      },
      handleSnapshotErr('access_logs')
    );

    const unsubGuestLogs = onSnapshot(
      guestLogsQ,
      (snap) => {
        const items: CloudGuestAccessLog[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CloudGuestAccessLog, 'id'>),
        }));
        setGuestLogsList(items);
        setLoading(false);
        stampSyncTime();
      },
      handleSnapshotErr('guest_access_logs')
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
      handleSnapshotErr('puzzle_attempts')
    );

    const unsubGuestAttempts = onSnapshot(
      guestAttemptsQ,
      (snap) => {
        const items: CloudGuestPuzzleAttempt[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CloudGuestPuzzleAttempt, 'id'>),
        }));
        setGuestAttemptsList(items);
      },
      handleSnapshotErr('guest_puzzle_attempts')
    );

    const unsubSummaries = onSnapshot(
      summariesQ,
      (snap) => {
        const items: CloudStudentScoreSummary[] = snap.docs.map(
          (d) => d.data() as CloudStudentScoreSummary
        );
        setStudentSummariesList(items);
      },
      handleSnapshotErr('student_score_summaries')
    );

    return () => {
      unsubUsers();
      unsubLogs();
      unsubGuestLogs();
      unsubAttempts();
      unsubGuestAttempts();
      unsubSummaries();
    };
  }, [isOpen, isOwnerAdmin, handleManualSync]);

  if (!isOpen || !isOwnerAdmin) return null;

  // Deduplicate direct-link puzzle attempts by attemptClientId (keeping highest progress/points)
  const dedupedGuestAttemptsMap = new Map<string, CloudGuestPuzzleAttempt>();
  guestAttemptsList.forEach((g) => {
    const existing = dedupedGuestAttemptsMap.get(g.attemptClientId);
    if (
      !existing ||
      g.questionsAnswered > existing.questionsAnswered ||
      g.earnedPoints > existing.earnedPoints
    ) {
      dedupedGuestAttemptsMap.set(g.attemptClientId, g);
    }
  });
  const dedupedGuestAttempts = Array.from(dedupedGuestAttemptsMap.values()).sort(
    (a, b) =>
      Math.max(getTimestampMillis(b.updatedAt), getTimestampMillis(b.createdAt)) -
      Math.max(getTimestampMillis(a.updatedAt), getTimestampMillis(a.createdAt))
  );

  // Build Champion Standings FIRST so daily-best winnerIds can also badge attempts & visitor totals
  const championMap = new Map<
    string,
    {
      displayName: string;
      grade: string;
      source: 'google' | 'direct';
      sessionsById: Map<string, DailySessionCandidate>;
      summaryTotalPoints: number;
      summarySessionsCount: number;
    }
  >();

  const ensureChampionEntry = (
    key: string,
    displayName: string,
    grade: string,
    source: 'google' | 'direct'
  ) => {
    let entry = championMap.get(key);
    if (!entry) {
      entry = {
        displayName,
        grade,
        source,
        sessionsById: new Map(),
        summaryTotalPoints: 0,
        summarySessionsCount: 0,
      };
      championMap.set(key, entry);
    } else {
      if (displayName && displayName.length >= entry.displayName.length) {
        entry.displayName = displayName;
      }
      if (grade) entry.grade = grade;
      if (source === 'google') entry.source = 'google';
    }
    return entry;
  };

  const upsertSessionCandidate = (
    map: Map<string, DailySessionCandidate>,
    candidate: DailySessionCandidate
  ) => {
    const existing = map.get(candidate.id);
    if (
      !existing ||
      candidate.questionsAnswered > existing.questionsAnswered ||
      candidate.earnedPoints > existing.earnedPoints ||
      candidate.finalScorePercent > existing.finalScorePercent
    ) {
      map.set(candidate.id, candidate);
    }
  };

  attemptsList.forEach((a) => {
    if ((a.questionsAnswered || 0) <= 0 && (a.earnedPoints || 0) <= 0) return;
    const key = normalizeStudentNameKey(a.displayName) || a.uid;
    const entry = ensureChampionEntry(key, a.displayName, a.grade, 'google');
    const ms = Math.max(getTimestampMillis(a.updatedAt), getTimestampMillis(a.createdAt));
    upsertSessionCandidate(entry.sessionsById, {
      id: a.id,
      earnedPoints: a.earnedPoints || 0,
      finalScorePercent: a.finalScorePercent || 0,
      correctAnswers: a.correctAnswers || 0,
      questionsAnswered: a.questionsAnswered || 0,
      dateKey: getLocalDateKeyFromTimestamp(ms || Date.now()),
      timestampMs: ms,
    });
  });

  dedupedGuestAttempts.forEach((g) => {
    if ((g.questionsAnswered || 0) <= 0 && (g.earnedPoints || 0) <= 0) return;
    const key = normalizeStudentNameKey(g.displayName) || g.sessionToken;
    const entry = ensureChampionEntry(key, g.displayName, g.grade, 'direct');
    const ms = Math.max(getTimestampMillis(g.updatedAt), getTimestampMillis(g.createdAt));
    const sid = g.attemptClientId || g.id;
    upsertSessionCandidate(entry.sessionsById, {
      id: sid,
      earnedPoints: g.earnedPoints || 0,
      finalScorePercent: g.finalScorePercent || 0,
      correctAnswers: g.correctAnswers || 0,
      questionsAnswered: g.questionsAnswered || 0,
      dateKey: getLocalDateKeyFromTimestamp(ms || Date.now()),
      timestampMs: ms,
    });
  });

  studentSummariesList.forEach((s) => {
    const key = normalizeStudentNameKey(s.displayName);
    if (!key) return;
    const entry = ensureChampionEntry(key, s.displayName, s.grade, 'direct');
    entry.summaryTotalPoints = Math.max(entry.summaryTotalPoints, s.totalEarnedPoints || 0);
    entry.summarySessionsCount = Math.max(entry.summarySessionsCount, s.sessionsCount || 0);
    (s.recentSessions || []).forEach((rs) => {
      if ((rs.questionsAnswered || 0) <= 0 && (rs.earnedPoints || 0) <= 0) return;
      const ms = rs.updatedAtIso ? new Date(rs.updatedAtIso).getTime() : 0;
      upsertSessionCandidate(entry.sessionsById, {
        id: rs.id,
        earnedPoints: rs.earnedPoints || 0,
        finalScorePercent: rs.finalScorePercent || 0,
        correctAnswers: rs.correctAnswers || 0,
        questionsAnswered: rs.questionsAnswered || 0,
        dateKey: getLocalDateKeyFromTimestamp(rs.updatedAtIso || Date.now()),
        timestampMs: Number.isNaN(ms) ? 0 : ms,
      });
    });
  });

  const dailyWinnerIds = new Set<string>();

  const allChampionStandings: ChampionStandingRow[] = Array.from(championMap.entries())
    .map(([studentKey, entry]) => {
      const candidates = Array.from(entry.sessionsById.values());
      const dailyAgg = aggregateDailyBestSessions(candidates);
      dailyAgg.winnerIds.forEach((id) => dailyWinnerIds.add(id));

      const hasSessionDetails = dailyAgg.rawSessionsCount > 0;
      const sessionsCount = hasSessionDetails
        ? dailyAgg.countedDaysCount
        : entry.summarySessionsCount;
      const rawSessionsCount = hasSessionDetails
        ? dailyAgg.rawSessionsCount
        : entry.summarySessionsCount;
      const totalPoints = hasSessionDetails ? dailyAgg.totalPoints : entry.summaryTotalPoints;
      const averageScorePercent = dailyAgg.averageScorePercent;
      const bestScorePercent = dailyAgg.bestScorePercent;
      const totalCorrect = dailyAgg.totalCorrect;
      const totalAnswered = dailyAgg.totalAnswered;

      return {
        rank: 0,
        studentKey,
        displayName: entry.displayName,
        grade: entry.grade,
        source: entry.source,
        sessionsCount,
        rawSessionsCount,
        totalPoints,
        averageScorePercent,
        bestScorePercent,
        totalCorrect,
        totalAnswered,
        qualified4x: sessionsCount >= 4,
      };
    })
    .sort((a, b) => {
      if (a.qualified4x !== b.qualified4x) return a.qualified4x ? -1 : 1;
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.averageScorePercent !== a.averageScorePercent) {
        return b.averageScorePercent - a.averageScorePercent;
      }
      return b.totalCorrect - a.totalCorrect;
    })
    .map((row, idx) => ({ ...row, rank: idx + 1 }));

  const totalPlayedSessionsAll = allChampionStandings.reduce((s, r) => s + r.sessionsCount, 0);
  const maxStudentSessionsCount = allChampionStandings.reduce(
    (m, r) => Math.max(m, r.sessionsCount),
    0
  );
  const podiumUnlocked = maxStudentSessionsCount >= 4 || totalPlayedSessionsAll >= 4;
  const top3Champions = podiumUnlocked ? allChampionStandings.slice(0, 3) : [];

  // Build unified puzzle attempts list with daily-winner badge
  const unifiedAttempts: UnifiedPuzzleAttemptRow[] = [
    ...attemptsList.map((a) => ({
      rowKey: `google-${a.id}`,
      sessionId: a.id,
      source: 'google' as const,
      displayName: a.displayName,
      identityLabel: a.email,
      grade: a.grade,
      accessNumber: a.accessNumber,
      levelsPlayed: a.levelsPlayed || [1],
      questionsAnswered: a.questionsAnswered,
      correctAnswers: a.correctAnswers,
      totalQuestions: a.totalQuestions,
      earnedPoints: a.earnedPoints,
      finalScorePercent: a.finalScorePercent,
      isDailyWinner:
        (a.questionsAnswered > 0 || a.earnedPoints > 0) && dailyWinnerIds.has(a.id),
      timestamp: a.updatedAt,
    })),
    ...dedupedGuestAttempts.map((g) => {
      const sid = g.attemptClientId || g.id;
      return {
        rowKey: `direct-${g.id}`,
        sessionId: sid,
        source: 'direct' as const,
        displayName: g.displayName,
        identityLabel: 'Masuk Langsung (Tanpa Google)',
        grade: g.grade,
        accessNumber: g.accessNumber,
        levelsPlayed: g.levelsPlayed || [1],
        questionsAnswered: g.questionsAnswered,
        correctAnswers: g.correctAnswers,
        totalQuestions: g.totalQuestions,
        earnedPoints: g.earnedPoints,
        finalScorePercent: g.finalScorePercent,
        isDailyWinner:
          (g.questionsAnswered > 0 || g.earnedPoints > 0) && dailyWinnerIds.has(sid),
        timestamp: g.updatedAt || g.createdAt,
      };
    }),
  ].sort((a, b) => getTimestampMillis(b.timestamp) - getTimestampMillis(a.timestamp));

  // Index student_score_summaries by normalized name
  const summaryByName = new Map<string, CloudStudentScoreSummary>();
  studentSummariesList.forEach((s) => {
    const key = normalizeStudentNameKey(s.displayName);
    if (!key) return;
    const prev = summaryByName.get(key);
    if (
      !prev ||
      (s.recentSessions?.length || 0) > (prev.recentSessions?.length || 0) ||
      s.totalEarnedPoints > prev.totalEarnedPoints
    ) {
      summaryByName.set(key, s);
    }
  });

  // Group direct-link guest logs by normalized student name (so re-entering with same name combines all sessions)
  const guestSummaryByName = new Map<
    string,
    {
      latest: CloudGuestAccessLog;
      visitCount: number;
    }
  >();
  guestLogsList.forEach((log) => {
    const key = normalizeStudentNameKey(log.displayName) || log.sessionToken;
    const existing = guestSummaryByName.get(key);
    if (!existing) {
      guestSummaryByName.set(key, { latest: log, visitCount: 1 });
    } else {
      existing.visitCount += 1;
      if (getTimestampMillis(log.accessedAt) > getTimestampMillis(existing.latest.accessedAt)) {
        existing.latest = log;
      }
    }
  });

  const standingByKey = new Map(allChampionStandings.map((c) => [c.studentKey, c]));

  const unifiedVisitors: UnifiedVisitorRow[] = [
    ...usersList.map((u) => {
      const normName = normalizeStudentNameKey(u.displayName);
      const userAttempts = attemptsList.filter(
        (a) => a.uid === u.uid && (a.questionsAnswered > 0 || a.earnedPoints > 0)
      );
      const summary = summaryByName.get(normName);
      const champEntry = standingByKey.get(normName) || standingByKey.get(u.uid);

      const rawUserAttemptsSum = userAttempts.reduce((s, r) => s + (r.earnedPoints || 0), 0);
      const legacySum = Math.max(rawUserAttemptsSum, summary?.totalEarnedPoints ?? 0);
      const nonPuzzleBonus = Math.max(0, (u.totalScore || 0) - legacySum);
      const dailyPoints = champEntry
        ? champEntry.totalPoints
        : aggregateDailyBestSessions(
            userAttempts.map((a) => {
              const ms = Math.max(getTimestampMillis(a.updatedAt), getTimestampMillis(a.createdAt));
              return {
                id: a.id,
                earnedPoints: a.earnedPoints || 0,
                finalScorePercent: a.finalScorePercent || 0,
                correctAnswers: a.correctAnswers || 0,
                questionsAnswered: a.questionsAnswered || 0,
                dateKey: getLocalDateKeyFromTimestamp(ms || Date.now()),
                timestampMs: ms,
              };
            })
          ).totalPoints;

      return {
        rowKey: `google-${u.uid}`,
        source: 'google' as const,
        displayName: u.displayName,
        subtitle: u.email,
        grade: u.grade,
        age: u.age,
        photoURL: u.photoURL,
        deviceType: u.deviceType,
        userAgentSummary: u.userAgentSummary || u.deviceType,
        visitCount: u.loginCount,
        totalScore: dailyPoints + nonPuzzleBonus,
        puzzleAccessCount: champEntry ? champEntry.sessionsCount : u.puzzleAccessCount ?? 0,
        rawPuzzleAccessCount: champEntry
          ? champEntry.rawSessionsCount
          : Math.max(u.puzzleAccessCount ?? 0, userAttempts.length),
        lastPuzzlePoints: u.lastPuzzlePoints ?? summary?.recentSessions?.[0]?.earnedPoints ?? 0,
        lastPuzzleAnsweredCount: u.lastPuzzleAnsweredCount ?? summary?.latestAnsweredCount ?? 0,
        lastAccessedAt: u.lastLoginAt,
      };
    }),
    ...Array.from(guestSummaryByName.entries()).map(([normName, { latest, visitCount }]) => {
      const guestPuzzleRows = dedupedGuestAttempts.filter((p) => {
        const pNorm = normalizeStudentNameKey(p.displayName);
        return pNorm ? pNorm === normName : p.sessionToken === latest.sessionToken;
      });
      const playedGuestRows = guestPuzzleRows.filter(
        (r) => r.questionsAnswered > 0 || r.earnedPoints > 0
      );
      const latestPuzzle = guestPuzzleRows[0];
      const summary = summaryByName.get(normName);
      const champEntry = standingByKey.get(normName);

      const fallbackDailyAgg = aggregateDailyBestSessions(
        playedGuestRows.map((g) => {
          const ms = Math.max(getTimestampMillis(g.updatedAt), getTimestampMillis(g.createdAt));
          return {
            id: g.attemptClientId || g.id,
            earnedPoints: g.earnedPoints || 0,
            finalScorePercent: g.finalScorePercent || 0,
            correctAnswers: g.correctAnswers || 0,
            questionsAnswered: g.questionsAnswered || 0,
            dateKey: getLocalDateKeyFromTimestamp(ms || Date.now()),
            timestampMs: ms,
          };
        })
      );

      const totalScore = champEntry
        ? champEntry.totalPoints
        : fallbackDailyAgg.rawSessionsCount > 0
        ? fallbackDailyAgg.totalPoints
        : summary?.totalEarnedPoints ?? 0;

      const puzzleAccessCount = champEntry
        ? champEntry.sessionsCount
        : fallbackDailyAgg.rawSessionsCount > 0
        ? fallbackDailyAgg.countedDaysCount
        : summary?.sessionsCount ?? 0;

      const rawPuzzleAccessCount = champEntry
        ? champEntry.rawSessionsCount
        : Math.max(playedGuestRows.length, summary?.recentSessions?.length ?? 0);

      return {
        rowKey: `direct-${normName}`,
        source: 'direct' as const,
        displayName: latest.displayName,
        subtitle: `Masuk Langsung (${latest.gender})`,
        grade: latest.grade,
        age: latest.age,
        deviceType: latest.deviceType,
        userAgentSummary: latest.userAgentSummary || latest.deviceType,
        visitCount,
        totalScore,
        puzzleAccessCount,
        rawPuzzleAccessCount,
        lastPuzzlePoints: latestPuzzle?.earnedPoints ?? summary?.recentSessions?.[0]?.earnedPoints ?? 0,
        lastPuzzleAnsweredCount: latestPuzzle?.questionsAnswered ?? summary?.latestAnsweredCount ?? 0,
        lastAccessedAt: latest.accessedAt,
      };
    }),
  ].sort((a, b) => getTimestampMillis(b.lastAccessedAt) - getTimestampMillis(a.lastAccessedAt));

  const unifiedLogs: UnifiedAccessLogRow[] = [
    ...logsList.map((l) => ({
      rowKey: `glog-${l.id}`,
      source: 'google' as const,
      displayName: l.displayName,
      identityLabel: l.email,
      grade: l.grade,
      deviceType: l.deviceType,
      userAgentSummary: l.userAgentSummary,
      accessedAt: l.accessedAt,
    })),
    ...guestLogsList.map((g) => ({
      rowKey: `dlog-${g.id}`,
      source: 'direct' as const,
      displayName: g.displayName,
      identityLabel: `Tanpa Google · ${g.age} Thn`,
      grade: g.grade,
      deviceType: g.deviceType,
      userAgentSummary: g.userAgentSummary,
      accessedAt: g.accessedAt,
    })),
  ].sort((a, b) => getTimestampMillis(b.accessedAt) - getTimestampMillis(a.accessedAt));

  const mobileUsersCount = unifiedVisitors.filter((u) => u.deviceType === 'Mobile (HP)').length;
  const tabletUsersCount = unifiedVisitors.filter((u) => u.deviceType === 'Tablet').length;
  const desktopUsersCount = unifiedVisitors.filter((u) => u.deviceType === 'Desktop').length;
  const totalUsersDisplay = Math.max(unifiedVisitors.length, exactTotalUsers ?? 0);
  const totalSessionsCount = Math.max(unifiedLogs.length, exactTotalLogs ?? 0);

  const handleConfirmClearAll = async () => {
    setClearingLogs(true);
    setClearNotice(null);
    try {
      const deletedCount = await clearAllStudentAccessLogs();
      setUsersList([]);
      setGuestLogsList([]);
      setLogsList([]);
      setAttemptsList([]);
      setGuestAttemptsList([]);
      setStudentSummariesList([]);
      setExactTotalUsers(0);
      setExactTotalLogs(0);
      setConfirmClearOpen(false);
      setClearNotice(
        deletedCount > 0
          ? `Berhasil mengosongkan ${deletedCount} catatan akses lama. Pencatatan baru siap dimulai dari 0.`
          : 'Data akses masuk sudah kosong dan siap mencatat kunjungan baru.'
      );
      onLogsCleared?.();
    } catch {
      setClearNotice('Gagal mengosongkan data akses. Pastikan Anda masuk sebagai Operator resmi.');
    } finally {
      setClearingLogs(false);
    }
  };

  const matchesGrade = (gradeStr: string) =>
    gradeFilter === 'all' || gradeStr.toLowerCase().includes(gradeFilter.toLowerCase());

  const filteredVisitors = unifiedVisitors.filter((u) => {
    const matchDevice = deviceFilter === 'all' || u.deviceType === deviceFilter;
    const matchGradeOk = matchesGrade(u.grade);
    const q = searchQuery.toLowerCase();
    const matchText =
      !q ||
      u.displayName.toLowerCase().includes(q) ||
      u.subtitle.toLowerCase().includes(q) ||
      u.grade.toLowerCase().includes(q);
    return matchDevice && matchGradeOk && matchText;
  });

  const filteredLogs = unifiedLogs.filter((l) => {
    const matchDevice = deviceFilter === 'all' || l.deviceType === deviceFilter;
    const matchGradeOk = matchesGrade(l.grade);
    const q = searchQuery.toLowerCase();
    const matchText =
      !q ||
      l.displayName.toLowerCase().includes(q) ||
      l.identityLabel.toLowerCase().includes(q) ||
      l.grade.toLowerCase().includes(q);
    return matchDevice && matchGradeOk && matchText;
  });

  const filteredAttempts = unifiedAttempts.filter((a) => {
    const matchGradeOk = matchesGrade(a.grade);
    const q = searchQuery.toLowerCase();
    const matchText =
      !q ||
      a.displayName.toLowerCase().includes(q) ||
      a.identityLabel.toLowerCase().includes(q) ||
      a.grade.toLowerCase().includes(q);
    return matchGradeOk && matchText;
  });

  const filteredChampions = allChampionStandings.filter((c) => {
    const matchGradeOk = matchesGrade(c.grade);
    const q = searchQuery.toLowerCase();
    const matchText =
      !q ||
      c.displayName.toLowerCase().includes(q) ||
      c.grade.toLowerCase().includes(q);
    return matchGradeOk && matchText;
  });

  const handleExportCsv = () => {
    let csv = '';
    let filename = `daftar_akses_gigisehat_${new Date().toISOString().split('T')[0]}.csv`;

    if (activeView === 'champions') {
      const headers = [
        'Peringkat',
        'Nama Siswa',
        'Kelas',
        'Hari Valid (1x/Hari)',
        'Total Main Mentah',
        'Status 4x Sesi (4 Hari)',
        'Total Poin (1x Terbaik/Hari)',
        'Rata-rata Nilai (0-100)',
        'Nilai Terbaik',
        'Total Soal Terjawab (Rekap)',
        'Total Jawaban Benar (Rekap)',
      ];
      const rows = filteredChampions.map((c) => [
        c.rank,
        `"${(c.displayName || '').replace(/"/g, '""')}"`,
        `"${(c.grade || '').replace(/"/g, '""')}"`,
        c.sessionsCount,
        c.rawSessionsCount,
        c.qualified4x ? 'Terpenuhi (4+ Hari)' : 'Belum 4 Hari',
        c.totalPoints,
        c.averageScorePercent,
        c.bestScorePercent,
        c.totalAnswered,
        c.totalCorrect,
      ]);
      csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      filename = `peringkat_juara_gigisehat_${new Date().toISOString().split('T')[0]}.csv`;
    } else if (activeView === 'attempts') {
      const headers = [
        'Nama Siswa',
        'Jalur Masuk',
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
      const rows = filteredAttempts.map((a) => [
        `"${(a.displayName || '').replace(/"/g, '""')}"`,
        `"${(a.identityLabel || '').replace(/"/g, '""')}"`,
        `"${(a.grade || '').replace(/"/g, '""')}"`,
        a.accessNumber,
        `"Lv ${(a.levelsPlayed || []).join(', ')}"`,
        a.questionsAnswered,
        a.correctAnswers,
        a.totalQuestions,
        a.finalScorePercent,
        a.earnedPoints,
        `"${formatFirestoreDate(a.timestamp)}"`,
      ]);
      csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      filename = `poin_akses_puzzle_gigisehat_${new Date().toISOString().split('T')[0]}.csv`;
    } else {
      const headers = [
        'Nama',
        'Jalur Masuk / Email',
        'Kelas',
        'Umur',
        'Perangkat',
        'Browser/OS',
        'Total Masuk',
        'Akses Puzzle',
        'Poin Puzzle Terakhir',
        'Total Poin',
        'Terakhir Akses',
      ];
      const rows = filteredVisitors.map((u) => [
        `"${(u.displayName || '').replace(/"/g, '""')}"`,
        `"${(u.subtitle || '').replace(/"/g, '""')}"`,
        `"${(u.grade || '').replace(/"/g, '""')}"`,
        u.age,
        `"${u.deviceType}"`,
        `"${(u.userAgentSummary || '').replace(/"/g, '""')}"`,
        u.visitCount,
        u.puzzleAccessCount ?? 0,
        u.lastPuzzlePoints ?? 0,
        u.totalScore,
        `"${formatFirestoreDate(u.lastAccessedAt)}"`,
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
              <p className="text-[11px] text-slate-700 dark:text-slate-300 truncate flex items-center gap-1.5">
                <Database className="w-3 h-3 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>
                  Tersimpan real-time di Firestore (HP, Tablet, Laptop · Kelas 9A–9H)
                  {lastSyncedAt ? ` · Sinkron: ${lastSyncedAt}` : ''}
                </span>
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
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Total Pengakses</span>
            <span className="text-lg font-black text-slate-900 dark:text-white font-mono">
              {totalUsersDisplay}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Perangkat Masuk</span>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-bold font-mono">
              <span className="text-emerald-700 dark:text-emerald-400">HP: {mobileUsersCount}</span>
              <span className="text-violet-700 dark:text-violet-400">Tab: {tabletUsersCount}</span>
              <span className="text-amber-700 dark:text-amber-400">PC: {desktopUsersCount}</span>
            </div>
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
              {unifiedAttempts.length}x
            </span>
          </div>
        </div>

        {/* Sync Error Notice */}
        {syncError && (
          <div className="px-4 sm:px-6 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
            <span className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              {syncError}
            </span>
            <button
              type="button"
              onClick={handleManualSync}
              disabled={syncing}
              className="px-2.5 py-1 rounded-lg bg-amber-200 hover:bg-amber-300 text-slate-950 font-bold shrink-0 cursor-pointer disabled:opacity-60"
            >
              {syncing ? 'Menyinkronkan...' : 'Coba Lagi'}
            </button>
          </div>
        )}

        {/* Confirmation Banner for Clearing Access Logs */}
        {(confirmClearOpen || clearNotice) && (
          <div className="px-4 sm:px-6 py-3 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
            {confirmClearOpen ? (
              <>
                <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200 font-semibold">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    Hapus seluruh daftar akses masuk, riwayat perangkat, dan skor puzzle lama agar mulai bersih dari 0?
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmClearOpen(false)}
                    disabled={clearingLogs}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmClearAll}
                    disabled={clearingLogs}
                    className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {clearingLogs ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    <span>{clearingLogs ? 'Mengosongkan...' : 'Ya, Kosongkan Sekarang'}</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between w-full gap-2 text-emerald-800 dark:text-emerald-300 font-semibold">
                <span>{clearNotice}</span>
                <button
                  type="button"
                  onClick={() => setClearNotice(null)}
                  className="text-xs font-bold underline cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            )}
          </div>
        )}

        {/* Controls Bar */}
        <div className="p-4 sm:px-6 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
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
                <span>Daftar Pengakses ({unifiedVisitors.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('champions')}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeView === 'champions'
                    ? 'bg-amber-300 dark:bg-amber-400 text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Crown className="w-3.5 h-3.5 text-amber-700" />
                <span>Juara 1–3 (4x Sesi)</span>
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
                <span>Poin &amp; Akses Puzzle ({unifiedAttempts.length})</span>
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
                <span>Waktu Akses ({unifiedLogs.length})</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[160px] sm:w-44">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama / email / kelas..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <select
                value={gradeFilter}
                onChange={(e) => setGradeFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                aria-label="Filter Kelas"
              >
                {GRADE_FILTERS.map((g) => (
                  <option key={g} value={g}>
                    {g === 'all' ? 'Semua Kelas (9A–9H)' : `Kelas ${g}`}
                  </option>
                ))}
              </select>

              {(activeView === 'users' || activeView === 'logs') && (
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
                onClick={handleManualSync}
                disabled={syncing}
                className="px-3 py-1.5 rounded-xl bg-amber-200 hover:bg-amber-300 dark:bg-amber-400/90 dark:hover:bg-amber-300 text-slate-950 border border-amber-400 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
                title="Sinkronkan data akses terbaru dari HP, Tablet, dan Laptop"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Sinkron...' : 'Sinkronkan'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                title="Unduh rekap data sebagai CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Unduh CSV</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setClearNotice(null);
                  setConfirmClearOpen(true);
                }}
                disabled={clearingLogs}
                className="px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/70 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-800 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
                title="Kosongkan seluruh riwayat akses masuk siswa"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Kosongkan Akses</span>
              </button>
            </div>
          </div>
        </div>

        {/* List Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
          {/* Podium Juara 1, 2 & 3 Banner (Visible on Daftar Pengakses & dedicated Juara 1-3 tab) */}
          {!loading && (activeView === 'users' || activeView === 'champions') && (
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-amber-50 via-[#FFFDF6] to-emerald-50 dark:from-slate-800/80 dark:via-slate-900 dark:to-slate-800/70 border border-amber-300/90 dark:border-amber-700/60 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-300 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                    {podiumUnlocked ? <Crown className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-950 dark:text-white">
                      Juara 1, 2 &amp; 3 Siswa (1x Nilai Tertinggi/Hari · Target 4x Sesi)
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {podiumUnlocked
                        ? `Terbuka! Poin & nilai dibatasi 1x sesi nilai tertinggi per hari (${totalPlayedSessionsAll} sesi harian valid) agar kesempatan menang adil bagi semua siswa.`
                        : `Podium terbuka setelah 4x sesi harian valid selesai (${totalPlayedSessionsAll}/4 sesi · tertinggi ${maxStudentSessionsCount}/4 hari). Maks. 1x nilai tertinggi per hari.`}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-extrabold px-2.5 py-1 rounded-lg border shrink-0 font-mono ${
                    podiumUnlocked
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {podiumUnlocked
                    ? '✓ Terbuka (4+ Hari Valid)'
                    : `Progres: ${Math.min(4, Math.max(maxStudentSessionsCount, totalPlayedSessionsAll))}/4 Hari`}
                </span>
              </div>

              {podiumUnlocked ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[0, 1, 2].map((rankIdx) => {
                    const champ = top3Champions[rankIdx];
                    const rankNum = rankIdx + 1;
                    const rankStyle =
                      rankNum === 1
                        ? 'bg-gradient-to-br from-amber-100 to-yellow-50 dark:from-amber-950/50 dark:to-slate-900 border-amber-400 ring-2 ring-amber-300/60'
                        : rankNum === 2
                        ? 'bg-gradient-to-br from-slate-100 to-stone-50 dark:from-slate-800 dark:to-slate-900 border-slate-300 dark:border-slate-600'
                        : 'bg-gradient-to-br from-orange-100/80 to-amber-50/70 dark:from-orange-950/40 dark:to-slate-900 border-orange-300 dark:border-orange-800';

                    const badgeStyle =
                      rankNum === 1
                        ? 'bg-amber-400 text-slate-950'
                        : rankNum === 2
                        ? 'bg-slate-300 text-slate-950'
                        : 'bg-orange-300 text-slate-950';

                    return (
                      <div
                        key={rankNum}
                        className={`p-3.5 rounded-2xl border shadow-2xs flex flex-col justify-between gap-2 ${rankStyle}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[11px] font-black px-2.5 py-0.5 rounded-lg inline-flex items-center gap-1 ${badgeStyle}`}
                          >
                            {rankNum === 1 ? (
                              <Crown className="w-3.5 h-3.5" />
                            ) : rankNum === 2 ? (
                              <Medal className="w-3.5 h-3.5" />
                            ) : (
                              <Award className="w-3.5 h-3.5" />
                            )}
                            Juara {rankNum}
                          </span>
                          {champ && (
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border font-mono ${
                                champ.qualified4x
                                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                  : 'bg-white/80 text-slate-700 border-slate-300'
                              }`}
                            >
                              {champ.sessionsCount} Hari Valid
                            </span>
                          )}
                        </div>

                        {champ ? (
                          <>
                            <div className="min-w-0">
                              <p className="text-sm font-black text-slate-950 dark:text-white truncate">
                                {champ.displayName}
                              </p>
                              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate">
                                {champ.grade}
                                {champ.rawSessionsCount > champ.sessionsCount
                                  ? ` · (${champ.rawSessionsCount}x main)`
                                  : ''}
                              </p>
                            </div>
                            <div className="flex items-center justify-between pt-2 border-t border-black/10 dark:border-white/10 text-xs">
                              <span className="font-black text-emerald-700 dark:text-emerald-400 font-mono">
                                {champ.totalPoints} Poin
                              </span>
                              <span className="font-bold text-slate-700 dark:text-slate-300 font-mono">
                                Nilai: {champ.averageScorePercent}/100
                              </span>
                            </div>
                          </>
                        ) : (
                          <div className="py-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
                            Menunggu siswa ke-{rankNum} menyelesaikan permainan
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-full h-2.5 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-emerald-500 rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (Math.max(maxStudentSessionsCount, totalPlayedSessionsAll) / 4) * 100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  {allChampionStandings.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {allChampionStandings.slice(0, 5).map((s) => (
                        <span
                          key={s.studentKey}
                          className="text-[11px] font-semibold bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 px-2.5 py-1 rounded-xl text-slate-700 dark:text-slate-200"
                        >
                          {s.displayName}: <strong className="font-mono">{s.sessionsCount}/4 hari</strong> ({s.totalPoints} Poin)
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Memuat data akses pengguna secara real-time...
            </div>
          ) : activeView === 'champions' ? (
            filteredChampions.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Belum ada sesi kuis/puzzle siswa yang sesuai filter.
              </div>
            ) : (
              filteredChampions.map((row) => (
                <div
                  key={row.studentKey}
                  className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl font-black text-xs flex items-center justify-center shrink-0 font-mono ${
                        row.rank === 1
                          ? 'bg-amber-300 text-slate-950'
                          : row.rank === 2
                          ? 'bg-slate-300 text-slate-950'
                          : row.rank === 3
                          ? 'bg-orange-300 text-slate-950'
                          : 'bg-stone-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      #{row.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {row.displayName}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                          {row.grade}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border font-mono ${
                            row.qualified4x
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                              : 'bg-amber-50 text-amber-900 border-amber-200'
                          }`}
                        >
                          {row.sessionsCount} Hari Valid {row.qualified4x ? '✓' : '(/4)'}
                          {row.rawSessionsCount > row.sessionsCount ? ` · ${row.rawSessionsCount}x main` : ''}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Rekap 1x/hari · Terjawab: {row.totalAnswered} soal · Benar: {row.totalCorrect} · Terbaik: {row.bestScorePercent}/100
                      </p>
                    </div>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono block">
                      {row.totalPoints} Poin
                    </span>
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 font-mono">
                      Rata-rata Nilai: {row.averageScorePercent}/100
                    </span>
                  </div>
                </div>
              ))
            )
          ) : activeView === 'users' ? (
            filteredVisitors.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Belum ada data pengakses yang sesuai filter.
              </div>
            ) : (
              filteredVisitors.map((u) => (
                <div
                  key={u.rowKey}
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
                      <div
                        className={`w-10 h-10 rounded-xl text-white flex items-center justify-center font-bold text-sm shrink-0 ${
                          u.source === 'google' ? 'bg-emerald-600' : 'bg-amber-500'
                        }`}
                      >
                        {u.displayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {u.displayName}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${
                            u.source === 'google'
                              ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                              : 'bg-lime-50 dark:bg-lime-950/60 text-lime-800 dark:text-lime-300 border-lime-300 dark:border-lime-800'
                          }`}
                        >
                          {u.source === 'google' ? 'Akun Google' : 'Masuk Langsung'}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                          {u.grade} · {u.age} Thn
                        </span>
                        {((u.rawPuzzleAccessCount ?? u.puzzleAccessCount) > 0) && (
                          <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-md">
                            Puzzle: {u.puzzleAccessCount} Hari Valid
                            {(u.rawPuzzleAccessCount ?? 0) > u.puzzleAccessCount
                              ? ` (${u.rawPuzzleAccessCount}x main)`
                              : ''}{' '}
                            · Terakhir {u.lastPuzzlePoints ?? 0} Pts ({u.lastPuzzleAnsweredCount ?? 0}/23 soal)
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {u.source === 'google' ? (
                          <Mail className="w-3 h-3 shrink-0" />
                        ) : (
                          <UserCheck className="w-3 h-3 shrink-0 text-emerald-600" />
                        )}
                        <span className="truncate">{u.subtitle}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 sm:text-right text-[11px] shrink-0">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                      {renderDeviceIcon(u.deviceType)}
                      <span>{u.userAgentSummary}</span>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">
                        {u.visitCount}x Masuk · {u.totalScore} Poin
                      </span>
                      <span className="flex items-center gap-1 sm:justify-end">
                        <Clock className="w-3 h-3" />
                        {formatFirestoreDate(u.lastAccessedAt)}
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
                  key={att.rowKey}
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
                      {(att.questionsAnswered > 0 || att.earnedPoints > 0) && (
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${
                            att.isDailyWinner
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-stone-100 text-slate-600 border-stone-200 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {att.isDailyWinner ? '✓ Tertinggi Hari Ini (Masuk Juara)' : 'Cadangan Hari Sama'}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{att.identityLabel}</span>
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
                        {formatFirestoreDate(att.timestamp)}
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
                key={log.rowKey}
                className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {log.displayName}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      log.source === 'google'
                        ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'bg-lime-100 text-lime-800 dark:bg-lime-950/60 dark:text-lime-300'
                    }`}
                  >
                    {log.source === 'google' ? 'Google' : 'Langsung'}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    ({log.identityLabel}) · {log.grade}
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
