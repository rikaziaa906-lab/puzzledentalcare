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
  STUDY_TARGET_DATES,
  getJakartaDateKey,
  aggregateStudyCompetitionSessions,
  StudySessionCandidate,
  StudySessionSelectionReason,
  StudyDateBreakdown,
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
  Calendar,
  Layers,
} from 'lucide-react';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';

interface AccessMonitorModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOwnerAdmin: boolean;
  onLogsCleared?: () => void;
}

type DateFilterValue = 'all' | '2026-12-15' | '2026-12-17' | '2026-12-19' | '2026-12-20' | 'other';

interface UnifiedVisitorRow {
  rowKey: string;
  studentKey: string;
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
  puzzleFairPoints: number;
  puzzleAccessCount: number;
  rawPuzzleAccessCount: number;
  lastPuzzlePoints: number;
  lastPuzzleAnsweredCount: number;
  lastAccessedAt?: Timestamp | null;
  lastAccessedMs: number;
  activeDates: Set<string>;
  perDateBreakdown: StudyDateBreakdown<StudySessionCandidate>[];
}

interface UnifiedAccessLogRow {
  rowKey: string;
  studentKey: string;
  source: 'google' | 'direct';
  displayName: string;
  identityLabel: string;
  grade: string;
  deviceType: 'Mobile (HP)' | 'Tablet' | 'Desktop';
  userAgentSummary: string;
  accessedAt?: Timestamp | null;
  accessedMs: number;
  dateKey: string;
}

interface UnifiedPuzzleAttemptRow {
  rowKey: string;
  sessionId: string;
  studentKey: string;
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
  selectionReason: StudySessionSelectionReason;
  dateKey: string;
  startedMs: number;
  timestamp?: Timestamp | null;
  timestampMs: number;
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
  perDateBreakdown: StudyDateBreakdown<StudySessionCandidate>[];
}

interface DateScopedVisitorRow {
  rowKey: string;
  dateKey: string;
  studentKey: string;
  displayName: string;
  grade: string;
  source: 'google' | 'direct';
  subtitle: string;
  deviceType: 'Mobile (HP)' | 'Tablet' | 'Desktop';
  userAgentSummary: string;
  loginCountOnDate: number;
  firstAccessedMs: number;
  lastAccessedMs: number;
  playedOnDate: number;
  countedOnDate: number;
  usedAsMakeup: boolean;
  pointsOnDate: number;
  scorePercentOnDate: number;
  answeredOnDate: number;
}

const GRADE_FILTERS = ['all', '9A', '9B', '9C', '9D', '9E', '9F', '9G', '9H'];
const TARGET_DATE_SET = new Set<string>(STUDY_TARGET_DATES);

const DATE_META: Record<string, { short: string; full: string }> = {
  '2026-12-15': { short: '15 Des', full: 'Selasa, 15 Desember 2026' },
  '2026-12-17': { short: '17 Des', full: 'Kamis, 17 Desember 2026' },
  '2026-12-19': { short: '19 Des', full: 'Sabtu, 19 Desember 2026' },
  '2026-12-20': { short: '20 Des', full: 'Minggu, 20 Desember 2026' },
};

function formatStudyDateShort(dateKey: string): string {
  if (DATE_META[dateKey]) return DATE_META[dateKey].short;
  const parts = dateKey.split('-');
  if (parts.length === 3) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const mIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
    return `${Number(parts[2])} ${months[mIdx]}`;
  }
  return dateKey;
}

function formatStudyDateFull(dateKey: string): string {
  if (DATE_META[dateKey]) return DATE_META[dateKey].full;
  try {
    const d = new Date(`${dateKey}T12:00:00+07:00`);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
  } catch {
    // Fallback below
  }
  return dateKey;
}

function formatFirestoreDate(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Baru saja';
  try {
    return ts.toDate().toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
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

function formatMillisTimeWib(ms: number): string {
  if (!ms) return '-';
  try {
    return (
      new Date(ms).toLocaleTimeString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' WIB'
    );
  } catch {
    return '-';
  }
}

function formatMillisDateTimeWib(ms: number): string {
  if (!ms) return 'Baru saja';
  try {
    return new Date(ms).toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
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

function getCanonicalAttemptId(rawId: string, uid?: string): string {
  if (uid) {
    const prefix = `${uid.slice(0, 20)}_`;
    if (rawId.startsWith(prefix)) {
      return rawId.slice(prefix.length);
    }
  }
  return rawId;
}

function matchesDateFilter(dateKey: string, filter: DateFilterValue): boolean {
  if (filter === 'all') return true;
  if (filter === 'other') return !TARGET_DATE_SET.has(dateKey);
  return dateKey === filter;
}

function sortDateKeys(keys: string[]): string[] {
  return [...keys].sort((a, b) => {
    const idxA = STUDY_TARGET_DATES.indexOf(a as (typeof STUDY_TARGET_DATES)[number]);
    const idxB = STUDY_TARGET_DATES.indexOf(b as (typeof STUDY_TARGET_DATES)[number]);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return b.localeCompare(a);
  });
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
  const [visitorGroupMode, setVisitorGroupMode] = useState<'by-date' | 'unified'>('by-date');
  const [dateFilter, setDateFilter] = useState<DateFilterValue>('all');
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
  const [exactTotalLogs, setExactTotalLogs] = useState<number | null>(null);

  const stampSyncTime = () => {
    try {
      setLastSyncedAt(
        new Date().toLocaleTimeString('id-ID', {
          timeZone: 'Asia/Jakarta',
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

    // Index-free queries with sufficient limits for 86+ students across 4 study dates
    const usersQ = query(collection(db, 'users'), limit(500));
    const logsQ = query(collection(db, 'access_logs'), limit(2500));
    const guestLogsQ = query(collection(db, 'guest_access_logs'), limit(2500));
    const attemptsQ = query(collection(db, 'puzzle_attempts'), limit(2500));
    const guestAttemptsQ = query(collection(db, 'guest_puzzle_attempts'), limit(2500));
    const summariesQ = query(collection(db, 'student_score_summaries'), limit(500));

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

  // Deduplicate direct-link puzzle attempts by attemptClientId (keeping highest progress/points & earliest start)
  const dedupedGuestAttemptsMap = new Map<string, CloudGuestPuzzleAttempt>();
  guestAttemptsList.forEach((g) => {
    const existing = dedupedGuestAttemptsMap.get(g.attemptClientId);
    if (!existing) {
      dedupedGuestAttemptsMap.set(g.attemptClientId, g);
      return;
    }
    const gStart = getTimestampMillis(g.createdAt) || getTimestampMillis(g.updatedAt);
    const eStart = getTimestampMillis(existing.createdAt) || getTimestampMillis(existing.updatedAt);
    const isBetter =
      g.questionsAnswered > existing.questionsAnswered ||
      g.earnedPoints > existing.earnedPoints;
    if (isBetter) {
      dedupedGuestAttemptsMap.set(g.attemptClientId, {
        ...g,
        createdAt: eStart > 0 && (gStart === 0 || eStart < gStart) ? existing.createdAt : g.createdAt,
      });
    }
  });
  const dedupedGuestAttempts = Array.from(dedupedGuestAttemptsMap.values()).sort(
    (a, b) =>
      Math.max(getTimestampMillis(b.updatedAt), getTimestampMillis(b.createdAt)) -
      Math.max(getTimestampMillis(a.updatedAt), getTimestampMillis(a.createdAt))
  );

  // Build Champion Standings using exact 4-Date First-Access + Make-Up 2x rule (Dec 15, 17, 19, 20)
  const championMap = new Map<
    string,
    {
      displayName: string;
      grade: string;
      source: 'google' | 'direct';
      sessionsById: Map<string, StudySessionCandidate>;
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
    map: Map<string, StudySessionCandidate>,
    candidate: StudySessionCandidate,
    hasExactCreatedAt: boolean
  ) => {
    const existing = map.get(candidate.id);
    if (!existing) {
      map.set(candidate.id, candidate);
      return;
    }
    const earliestStartedMs =
      existing.startedMs > 0 && candidate.startedMs > 0
        ? Math.min(existing.startedMs, candidate.startedMs)
        : existing.startedMs || candidate.startedMs;
    const isBetterStats =
      candidate.questionsAnswered > existing.questionsAnswered ||
      candidate.earnedPoints > existing.earnedPoints ||
      candidate.finalScorePercent > existing.finalScorePercent;

    map.set(candidate.id, {
      ...(isBetterStats ? candidate : existing),
      startedMs: earliestStartedMs,
      dateKey: hasExactCreatedAt ? candidate.dateKey : existing.dateKey,
      accessNumber: existing.accessNumber || candidate.accessNumber,
    });
  };

  attemptsList.forEach((a) => {
    if ((a.questionsAnswered || 0) <= 0 && (a.earnedPoints || 0) <= 0) return;
    const key = normalizeStudentNameKey(a.displayName) || a.uid;
    const entry = ensureChampionEntry(key, a.displayName, a.grade, 'google');
    const createdMs = getTimestampMillis(a.createdAt);
    const updatedMs = getTimestampMillis(a.updatedAt);
    const startedMs = createdMs || updatedMs;
    const canonicalId = getCanonicalAttemptId(a.id, a.uid);
    upsertSessionCandidate(
      entry.sessionsById,
      {
        id: canonicalId,
        earnedPoints: a.earnedPoints || 0,
        finalScorePercent: a.finalScorePercent || 0,
        correctAnswers: a.correctAnswers || 0,
        questionsAnswered: a.questionsAnswered || 0,
        dateKey: getJakartaDateKey(startedMs || Date.now()),
        startedMs,
        timestampMs: Math.max(updatedMs, createdMs),
        accessNumber: a.accessNumber,
      },
      Boolean(createdMs)
    );
  });

  dedupedGuestAttempts.forEach((g) => {
    if ((g.questionsAnswered || 0) <= 0 && (g.earnedPoints || 0) <= 0) return;
    const key = normalizeStudentNameKey(g.displayName) || g.sessionToken;
    const entry = ensureChampionEntry(key, g.displayName, g.grade, 'direct');
    const createdMs = getTimestampMillis(g.createdAt);
    const updatedMs = getTimestampMillis(g.updatedAt);
    const startedMs = createdMs || updatedMs;
    const sid = g.attemptClientId || g.id;
    upsertSessionCandidate(
      entry.sessionsById,
      {
        id: sid,
        earnedPoints: g.earnedPoints || 0,
        finalScorePercent: g.finalScorePercent || 0,
        correctAnswers: g.correctAnswers || 0,
        questionsAnswered: g.questionsAnswered || 0,
        dateKey: getJakartaDateKey(startedMs || Date.now()),
        startedMs,
        timestampMs: Math.max(updatedMs, createdMs),
        accessNumber: g.accessNumber,
      },
      Boolean(createdMs)
    );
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
      const safeMs = Number.isNaN(ms) ? 0 : ms;
      upsertSessionCandidate(
        entry.sessionsById,
        {
          id: rs.id,
          earnedPoints: rs.earnedPoints || 0,
          finalScorePercent: rs.finalScorePercent || 0,
          correctAnswers: rs.correctAnswers || 0,
          questionsAnswered: rs.questionsAnswered || 0,
          dateKey: getJakartaDateKey(rs.updatedAtIso || Date.now()),
          startedMs: safeMs,
          timestampMs: safeMs,
          accessNumber: rs.accessNumber,
        },
        false
      );
    });
  });

  const sessionReasonByCompositeKey = new Map<string, StudySessionSelectionReason>();
  const sessionReasonById = new Map<string, StudySessionSelectionReason>();

  const allChampionStandings: ChampionStandingRow[] = Array.from(championMap.entries())
    .map(([studentKey, entry]) => {
      const candidates = Array.from(entry.sessionsById.values());
      const studyAgg = aggregateStudyCompetitionSessions(candidates, STUDY_TARGET_DATES);
      studyAgg.reasonById.forEach((reason, sessionId) => {
        sessionReasonByCompositeKey.set(`${studentKey}::${sessionId}`, reason);
        sessionReasonById.set(sessionId, reason);
      });

      const hasSessionDetails = studyAgg.rawAllSessionsCount > 0;
      const sessionsCount = hasSessionDetails
        ? studyAgg.countedSessionsCount
        : Math.min(4, entry.summarySessionsCount);
      const rawSessionsCount = hasSessionDetails
        ? studyAgg.rawAllSessionsCount
        : entry.summarySessionsCount;
      const totalPoints = hasSessionDetails ? studyAgg.totalPoints : entry.summaryTotalPoints;

      return {
        rank: 0,
        studentKey,
        displayName: entry.displayName,
        grade: entry.grade,
        source: entry.source,
        sessionsCount,
        rawSessionsCount,
        totalPoints,
        averageScorePercent: studyAgg.averageScorePercent,
        bestScorePercent: studyAgg.bestScorePercent,
        totalCorrect: studyAgg.totalCorrect,
        totalAnswered: studyAgg.totalAnswered,
        qualified4x: sessionsCount >= 4,
        perDateBreakdown: studyAgg.perDate,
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

  const standingByKey = new Map(allChampionStandings.map((c) => [c.studentKey, c]));
  const qualified4xCount = allChampionStandings.filter((c) => c.qualified4x).length;
  const maxStudentSessionsCount = allChampionStandings.reduce(
    (m, r) => Math.max(m, r.sessionsCount),
    0
  );
  const totalPlayedSessionsAll = allChampionStandings.reduce((s, r) => s + r.sessionsCount, 0);
  const podiumUnlocked = maxStudentSessionsCount >= 4 || totalPlayedSessionsAll >= 4;
  const top3Champions = podiumUnlocked ? allChampionStandings.slice(0, 3) : [];

  // Build unified puzzle attempts list with exact selection reason ('first' | 'makeup' | 'extra_ignored' | 'outside_dates')
  const unifiedAttempts: UnifiedPuzzleAttemptRow[] = [
    ...attemptsList.map((a) => {
      const studentKey = normalizeStudentNameKey(a.displayName) || a.uid;
      const canonicalId = getCanonicalAttemptId(a.id, a.uid);
      const createdMs = getTimestampMillis(a.createdAt);
      const updatedMs = getTimestampMillis(a.updatedAt);
      const startedMs = createdMs || updatedMs;
      const dateKey = getJakartaDateKey(startedMs || Date.now());
      const reason =
        sessionReasonByCompositeKey.get(`${studentKey}::${canonicalId}`) ||
        sessionReasonById.get(canonicalId) ||
        (TARGET_DATE_SET.has(dateKey) ? 'extra_ignored' : 'outside_dates');
      return {
        rowKey: `google-${a.id}`,
        sessionId: canonicalId,
        studentKey,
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
        selectionReason: reason,
        dateKey,
        startedMs,
        timestamp: a.createdAt || a.updatedAt,
        timestampMs: Math.max(updatedMs, createdMs),
      };
    }),
    ...dedupedGuestAttempts.map((g) => {
      const studentKey = normalizeStudentNameKey(g.displayName) || g.sessionToken;
      const sid = g.attemptClientId || g.id;
      const createdMs = getTimestampMillis(g.createdAt);
      const updatedMs = getTimestampMillis(g.updatedAt);
      const startedMs = createdMs || updatedMs;
      const dateKey = getJakartaDateKey(startedMs || Date.now());
      const reason =
        sessionReasonByCompositeKey.get(`${studentKey}::${sid}`) ||
        sessionReasonById.get(sid) ||
        (TARGET_DATE_SET.has(dateKey) ? 'extra_ignored' : 'outside_dates');
      return {
        rowKey: `direct-${g.id}`,
        sessionId: sid,
        studentKey,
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
        selectionReason: reason,
        dateKey,
        startedMs,
        timestamp: g.createdAt || g.updatedAt,
        timestampMs: Math.max(updatedMs, createdMs),
      };
    }),
  ].sort((a, b) => (a.startedMs || a.timestampMs) - (b.startedMs || b.timestampMs));

  // Build unified access logs list with WIB date key
  const unifiedLogs: UnifiedAccessLogRow[] = [
    ...logsList.map((l) => {
      const ms = getTimestampMillis(l.accessedAt);
      return {
        rowKey: `glog-${l.id}`,
        studentKey: normalizeStudentNameKey(l.displayName) || l.uid,
        source: 'google' as const,
        displayName: l.displayName,
        identityLabel: l.email,
        grade: l.grade,
        deviceType: l.deviceType,
        userAgentSummary: l.userAgentSummary,
        accessedAt: l.accessedAt,
        accessedMs: ms,
        dateKey: getJakartaDateKey(ms || Date.now()),
      };
    }),
    ...guestLogsList.map((g) => {
      const ms = getTimestampMillis(g.accessedAt);
      return {
        rowKey: `dlog-${g.id}`,
        studentKey: normalizeStudentNameKey(g.displayName) || g.sessionToken,
        source: 'direct' as const,
        displayName: g.displayName,
        identityLabel: `Tanpa Google · ${g.age} Thn`,
        grade: g.grade,
        deviceType: g.deviceType,
        userAgentSummary: g.userAgentSummary,
        accessedAt: g.accessedAt,
        accessedMs: ms,
        dateKey: getJakartaDateKey(ms || Date.now()),
      };
    }),
  ].sort((a, b) => b.accessedMs - a.accessedMs);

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

  // Group direct-link guest logs by normalized student name
  const guestSummaryByName = new Map<
    string,
    {
      latest: CloudGuestAccessLog;
      visitCount: number;
      activeDates: Set<string>;
    }
  >();
  guestLogsList.forEach((log) => {
    const key = normalizeStudentNameKey(log.displayName) || log.sessionToken;
    const logMs = getTimestampMillis(log.accessedAt);
    const dateKey = getJakartaDateKey(logMs || Date.now());
    const existing = guestSummaryByName.get(key);
    if (!existing) {
      guestSummaryByName.set(key, {
        latest: log,
        visitCount: 1,
        activeDates: new Set([dateKey]),
      });
    } else {
      existing.visitCount += 1;
      existing.activeDates.add(dateKey);
      if (logMs > getTimestampMillis(existing.latest.accessedAt)) {
        existing.latest = log;
      }
    }
  });

  // Track activeDates per student across both login logs and puzzle attempts
  const allActiveDatesByStudent = new Map<string, Set<string>>();
  unifiedLogs.forEach((l) => {
    const set = allActiveDatesByStudent.get(l.studentKey) || new Set<string>();
    set.add(l.dateKey);
    allActiveDatesByStudent.set(l.studentKey, set);
  });
  unifiedAttempts.forEach((a) => {
    const set = allActiveDatesByStudent.get(a.studentKey) || new Set<string>();
    set.add(a.dateKey);
    allActiveDatesByStudent.set(a.studentKey, set);
  });

  const googleNormKeys = new Set(
    usersList.map((u) => normalizeStudentNameKey(u.displayName) || u.uid)
  );
  const visitorKeysIncluded = new Set<string>();

  const defaultPerDate: StudyDateBreakdown<StudySessionCandidate>[] = STUDY_TARGET_DATES.map(
    (dateKey) => ({
      dateKey,
      playedCount: 0,
      countedSessions: [],
      ignoredSessions: [],
      usedAsMakeup: false,
    })
  );

  const unifiedVisitorsBase: UnifiedVisitorRow[] = [
    ...usersList.map((u) => {
      const normName = normalizeStudentNameKey(u.displayName) || u.uid;
      visitorKeysIncluded.add(normName);
      const summary = summaryByName.get(normName);
      const champEntry = standingByKey.get(normName) || standingByKey.get(u.uid);
      const activeDates = allActiveDatesByStudent.get(normName) || new Set<string>();
      const loginMs = getTimestampMillis(u.lastLoginAt);
      if (loginMs > 0) activeDates.add(getJakartaDateKey(loginMs));

      const fairPoints = champEntry ? champEntry.totalPoints : 0;

      return {
        rowKey: `google-${u.uid}`,
        studentKey: normName,
        source: 'google' as const,
        displayName: u.displayName,
        subtitle: u.email,
        grade: u.grade,
        age: u.age,
        photoURL: u.photoURL,
        deviceType: u.deviceType,
        userAgentSummary: u.userAgentSummary || u.deviceType,
        visitCount: u.loginCount,
        totalScore: fairPoints,
        puzzleFairPoints: fairPoints,
        puzzleAccessCount: champEntry ? champEntry.sessionsCount : 0,
        rawPuzzleAccessCount: champEntry ? champEntry.rawSessionsCount : 0,
        lastPuzzlePoints: u.lastPuzzlePoints ?? summary?.recentSessions?.[0]?.earnedPoints ?? 0,
        lastPuzzleAnsweredCount: u.lastPuzzleAnsweredCount ?? summary?.latestAnsweredCount ?? 0,
        lastAccessedAt: u.lastLoginAt,
        lastAccessedMs: loginMs,
        activeDates,
        perDateBreakdown: champEntry?.perDateBreakdown || defaultPerDate,
      };
    }),
    ...Array.from(guestSummaryByName.entries()).map(
      ([normName, { latest, visitCount, activeDates: logDates }]) => {
        visitorKeysIncluded.add(normName);
        const guestPuzzleRows = dedupedGuestAttempts.filter((p) => {
          const pNorm = normalizeStudentNameKey(p.displayName);
          return pNorm ? pNorm === normName : p.sessionToken === latest.sessionToken;
        });
        const latestPuzzle = guestPuzzleRows[0];
        const summary = summaryByName.get(normName);
        const champEntry = standingByKey.get(normName);

        const activeDates = new Set(logDates);
        (allActiveDatesByStudent.get(normName) || new Set<string>()).forEach((d) =>
          activeDates.add(d)
        );

        const fairPoints = champEntry ? champEntry.totalPoints : summary?.totalEarnedPoints ?? 0;

        return {
          rowKey: `direct-${normName}`,
          studentKey: normName,
          source: 'direct' as const,
          displayName: latest.displayName,
          subtitle: `Masuk Langsung (${latest.gender})`,
          grade: latest.grade,
          age: latest.age,
          deviceType: latest.deviceType,
          userAgentSummary: latest.userAgentSummary || latest.deviceType,
          visitCount,
          totalScore: fairPoints,
          puzzleFairPoints: fairPoints,
          puzzleAccessCount: champEntry ? champEntry.sessionsCount : summary?.sessionsCount ?? 0,
          rawPuzzleAccessCount: champEntry
            ? champEntry.rawSessionsCount
            : guestPuzzleRows.length,
          lastPuzzlePoints:
            latestPuzzle?.earnedPoints ?? summary?.recentSessions?.[0]?.earnedPoints ?? 0,
          lastPuzzleAnsweredCount:
            latestPuzzle?.questionsAnswered ?? summary?.latestAnsweredCount ?? 0,
          lastAccessedAt: latest.accessedAt,
          lastAccessedMs: getTimestampMillis(latest.accessedAt),
          activeDates,
          perDateBreakdown: champEntry?.perDateBreakdown || defaultPerDate,
        };
      }
    ),
  ];

  // Include any student present in puzzle attempts/summaries whose guest access log was missing
  allChampionStandings.forEach((c) => {
    if (visitorKeysIncluded.has(c.studentKey) || googleNormKeys.has(c.studentKey)) return;
    visitorKeysIncluded.add(c.studentKey);
    const activeDates = allActiveDatesByStudent.get(c.studentKey) || new Set<string>();
    const latestAtt = unifiedAttempts.find((a) => a.studentKey === c.studentKey);
    unifiedVisitorsBase.push({
      rowKey: `puzzleonly-${c.studentKey}`,
      studentKey: c.studentKey,
      source: c.source,
      displayName: c.displayName,
      subtitle: 'Tercatat dari Sesi Puzzle',
      grade: c.grade,
      age: 14,
      deviceType: 'Mobile (HP)',
      userAgentSummary: 'Tersinkron dari Sesi Puzzle',
      visitCount: Math.max(1, c.rawSessionsCount),
      totalScore: c.totalPoints,
      puzzleFairPoints: c.totalPoints,
      puzzleAccessCount: c.sessionsCount,
      rawPuzzleAccessCount: c.rawSessionsCount,
      lastPuzzlePoints: latestAtt?.earnedPoints ?? 0,
      lastPuzzleAnsweredCount: latestAtt?.questionsAnswered ?? 0,
      lastAccessedAt: latestAtt?.timestamp ?? null,
      lastAccessedMs: latestAtt?.timestampMs ?? 0,
      activeDates,
      perDateBreakdown: c.perDateBreakdown,
    });
  });

  const unifiedVisitors = unifiedVisitorsBase.sort((a, b) => b.lastAccessedMs - a.lastAccessedMs);
  const visitorByKey = new Map(unifiedVisitors.map((v) => [v.studentKey, v]));

  // Build per-date unique student roster across all dates (so each date 15, 17, 19, 20 Des is cleanly separated)
  const dateScopedMap = new Map<string, DateScopedVisitorRow>();

  const ensureDateVisitor = (
    dateKey: string,
    studentKey: string,
    fallback: {
      displayName: string;
      grade: string;
      source: 'google' | 'direct';
      subtitle: string;
      deviceType: 'Mobile (HP)' | 'Tablet' | 'Desktop';
      userAgentSummary: string;
    }
  ): DateScopedVisitorRow => {
    const compositeKey = `${dateKey}::${studentKey}`;
    let row = dateScopedMap.get(compositeKey);
    if (!row) {
      const visitor = visitorByKey.get(studentKey);
      const standing = standingByKey.get(studentKey);
      const dayBreakdown = standing?.perDateBreakdown.find((d) => d.dateKey === dateKey);
      const counted = dayBreakdown?.countedSessions || [];
      const pointsOnDate = counted.reduce((sum, s) => sum + (s.earnedPoints || 0), 0);
      const scorePercentOnDate =
        counted.length > 0
          ? Math.round(
              counted.reduce((sum, s) => sum + (s.finalScorePercent || 0), 0) / counted.length
            )
          : 0;
      const answeredOnDate = counted.reduce((sum, s) => sum + (s.questionsAnswered || 0), 0);

      row = {
        rowKey: compositeKey,
        dateKey,
        studentKey,
        displayName: visitor?.displayName || fallback.displayName,
        grade: visitor?.grade || fallback.grade,
        source: visitor?.source || fallback.source,
        subtitle: visitor?.subtitle || fallback.subtitle,
        deviceType: fallback.deviceType,
        userAgentSummary: fallback.userAgentSummary,
        loginCountOnDate: 0,
        firstAccessedMs: 0,
        lastAccessedMs: 0,
        playedOnDate: dayBreakdown?.playedCount ?? 0,
        countedOnDate: counted.length,
        usedAsMakeup: Boolean(dayBreakdown?.usedAsMakeup),
        pointsOnDate,
        scorePercentOnDate,
        answeredOnDate,
      };
      dateScopedMap.set(compositeKey, row);
    }
    return row;
  };

  unifiedLogs.forEach((l) => {
    const row = ensureDateVisitor(l.dateKey, l.studentKey, {
      displayName: l.displayName,
      grade: l.grade,
      source: l.source,
      subtitle: l.identityLabel,
      deviceType: l.deviceType,
      userAgentSummary: l.userAgentSummary,
    });
    row.loginCountOnDate += 1;
    if (l.accessedMs > 0) {
      row.firstAccessedMs =
        row.firstAccessedMs === 0 ? l.accessedMs : Math.min(row.firstAccessedMs, l.accessedMs);
      if (l.accessedMs >= row.lastAccessedMs) {
        row.lastAccessedMs = l.accessedMs;
        row.deviceType = l.deviceType;
        row.userAgentSummary = l.userAgentSummary;
      }
    }
  });

  unifiedAttempts.forEach((a) => {
    const row = ensureDateVisitor(a.dateKey, a.studentKey, {
      displayName: a.displayName,
      grade: a.grade,
      source: a.source,
      subtitle: a.identityLabel,
      deviceType: 'Mobile (HP)',
      userAgentSummary: 'Sesi Puzzle',
    });
    const t = a.startedMs || a.timestampMs;
    if (t > 0) {
      row.firstAccessedMs = row.firstAccessedMs === 0 ? t : Math.min(row.firstAccessedMs, t);
      row.lastAccessedMs = Math.max(row.lastAccessedMs, t);
    }
    // If outside target dates, still show actual points on that date for clarity
    if (!TARGET_DATE_SET.has(a.dateKey) && row.pointsOnDate === 0 && (a.earnedPoints > 0 || a.questionsAnswered > 0)) {
      row.pointsOnDate += a.earnedPoints;
      row.answeredOnDate += a.questionsAnswered;
      row.scorePercentOnDate = Math.max(row.scorePercentOnDate, a.finalScorePercent);
      row.playedOnDate += 1;
    }
  });

  const dateScopedRows = Array.from(dateScopedMap.values()).sort(
    (a, b) => b.lastAccessedMs - a.lastAccessedMs
  );

  // Per-date unique student counts for Date Filter Pills
  const uniqueStudentsCountByDate = new Map<string, Set<string>>();
  STUDY_TARGET_DATES.forEach((d) => uniqueStudentsCountByDate.set(d, new Set()));
  const otherDateStudents = new Set<string>();

  dateScopedRows.forEach((r) => {
    if (TARGET_DATE_SET.has(r.dateKey)) {
      uniqueStudentsCountByDate.get(r.dateKey)?.add(r.studentKey);
    } else {
      otherDateStudents.add(r.studentKey);
    }
  });

  const mobileUsersCount = unifiedVisitors.filter((u) => u.deviceType === 'Mobile (HP)').length;
  const tabletUsersCount = unifiedVisitors.filter((u) => u.deviceType === 'Tablet').length;
  const desktopUsersCount = unifiedVisitors.filter((u) => u.deviceType === 'Desktop').length;
  const totalUsersDisplay = unifiedVisitors.length;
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

  const q = searchQuery.trim().toLowerCase();

  const filteredVisitors = unifiedVisitors.filter((u) => {
    const matchDevice = deviceFilter === 'all' || u.deviceType === deviceFilter;
    const matchGradeOk = matchesGrade(u.grade);
    const matchDate =
      dateFilter === 'all' ||
      (dateFilter === 'other'
        ? Array.from(u.activeDates).some((d) => !TARGET_DATE_SET.has(d))
        : u.activeDates.has(dateFilter));
    const matchText =
      !q ||
      u.displayName.toLowerCase().includes(q) ||
      u.subtitle.toLowerCase().includes(q) ||
      u.grade.toLowerCase().includes(q);
    return matchDevice && matchGradeOk && matchDate && matchText;
  });

  const filteredDateScopedVisitors = dateScopedRows.filter((r) => {
    const matchDevice = deviceFilter === 'all' || r.deviceType === deviceFilter;
    const matchGradeOk = matchesGrade(r.grade);
    const matchDate = matchesDateFilter(r.dateKey, dateFilter);
    const matchText =
      !q ||
      r.displayName.toLowerCase().includes(q) ||
      r.subtitle.toLowerCase().includes(q) ||
      r.grade.toLowerCase().includes(q);
    return matchDevice && matchGradeOk && matchDate && matchText;
  });

  const filteredLogs = unifiedLogs.filter((l) => {
    const matchDevice = deviceFilter === 'all' || l.deviceType === deviceFilter;
    const matchGradeOk = matchesGrade(l.grade);
    const matchDate = matchesDateFilter(l.dateKey, dateFilter);
    const matchText =
      !q ||
      l.displayName.toLowerCase().includes(q) ||
      l.identityLabel.toLowerCase().includes(q) ||
      l.grade.toLowerCase().includes(q);
    return matchDevice && matchGradeOk && matchDate && matchText;
  });

  const filteredAttempts = unifiedAttempts.filter((a) => {
    const matchGradeOk = matchesGrade(a.grade);
    const matchDate = matchesDateFilter(a.dateKey, dateFilter);
    const matchText =
      !q ||
      a.displayName.toLowerCase().includes(q) ||
      a.identityLabel.toLowerCase().includes(q) ||
      a.grade.toLowerCase().includes(q);
    return matchGradeOk && matchDate && matchText;
  });

  const filteredChampions = allChampionStandings.filter((c) => {
    const matchGradeOk = matchesGrade(c.grade);
    const matchText =
      !q ||
      c.displayName.toLowerCase().includes(q) ||
      c.grade.toLowerCase().includes(q);
    return matchGradeOk && matchText;
  });

  // Group rows cleanly by dateKey
  const groupByDate = <T extends { dateKey: string }>(items: T[]) => {
    const map = new Map<string, T[]>();
    items.forEach((item) => {
      const list = map.get(item.dateKey) || [];
      list.push(item);
      map.set(item.dateKey, list);
    });
    const orderedKeys = sortDateKeys(Array.from(map.keys()));
    return orderedKeys.map((dateKey) => ({
      dateKey,
      items: map.get(dateKey) || [],
    }));
  };

  const groupedDateVisitors = groupByDate(filteredDateScopedVisitors);
  const groupedAttempts = groupByDate(filteredAttempts);
  const groupedLogs = groupByDate(filteredLogs);

  const handleExportCsv = () => {
    let csv = '';
    const dateSuffix = dateFilter === 'all' ? 'semua_tgl' : dateFilter;
    let filename = `daftar_akses_gigisehat_${dateSuffix}_${new Date().toISOString().split('T')[0]}.csv`;

    const reasonLabel = (r: StudySessionSelectionReason) =>
      r === 'first'
        ? 'Diambil (Akses ke-1)'
        : r === 'makeup'
        ? 'Diambil (Susulan 2x)'
        : r === 'extra_ignored'
        ? 'Cadangan (Tidak Dihitung)'
        : 'Di Luar 4 Tgl';

    if (activeView === 'champions') {
      const headers = [
        'Peringkat',
        'Nama Siswa',
        'Kelas',
        'Total Sesi Fair (/4)',
        'Status 4x Sesi',
        '15 Des (Sesi & Poin)',
        '17 Des (Sesi & Poin)',
        '19 Des (Sesi & Poin)',
        '20 Des (Sesi & Poin)',
        'Total Poin Fair (4x)',
        'Rata-rata Nilai (0-100)',
        'Nilai Terbaik',
        'Total Soal Terjawab',
        'Total Benar',
      ];
      const rows = filteredChampions.map((c) => {
        const dayCells = STUDY_TARGET_DATES.map((dk) => {
          const d = c.perDateBreakdown.find((x) => x.dateKey === dk);
          if (!d || d.countedSessions.length === 0) return `"0x (0 Pts)"`;
          const pts = d.countedSessions.reduce((s, item) => s + (item.earnedPoints || 0), 0);
          return `"${d.countedSessions.length}x${d.usedAsMakeup ? ' Susulan' : ''} (${pts} Pts)"`;
        });
        return [
          c.rank,
          `"${(c.displayName || '').replace(/"/g, '""')}"`,
          `"${(c.grade || '').replace(/"/g, '""')}"`,
          c.sessionsCount,
          c.qualified4x ? 'Tuntas 4x' : `Belum (${c.sessionsCount}/4)`,
          ...dayCells,
          c.totalPoints,
          c.averageScorePercent,
          c.bestScorePercent,
          c.totalAnswered,
          c.totalCorrect,
        ];
      });
      csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      filename = `peringkat_juara_4tgl_gigisehat_${new Date().toISOString().split('T')[0]}.csv`;
    } else if (activeView === 'attempts') {
      const headers = [
        'Tanggal',
        'Status Perhitungan',
        'Nama Siswa',
        'Jalur Masuk',
        'Kelas',
        'Akses Puzzle Ke',
        'Soal Dikerjakan',
        'Jawaban Benar',
        'Total Soal',
        'Nilai (0-100)',
        'Poin',
        'Waktu WIB',
      ];
      const rows = filteredAttempts.map((a) => [
        `"${formatStudyDateShort(a.dateKey)}"`,
        `"${reasonLabel(a.selectionReason)}"`,
        `"${(a.displayName || '').replace(/"/g, '""')}"`,
        `"${(a.identityLabel || '').replace(/"/g, '""')}"`,
        `"${(a.grade || '').replace(/"/g, '""')}"`,
        a.accessNumber,
        a.questionsAnswered,
        a.correctAnswers,
        a.totalQuestions,
        a.finalScorePercent,
        a.earnedPoints,
        `"${formatMillisDateTimeWib(a.startedMs || a.timestampMs)}"`,
      ]);
      csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      filename = `poin_puzzle_pertanggal_${dateSuffix}_${new Date().toISOString().split('T')[0]}.csv`;
    } else if (activeView === 'logs') {
      const headers = [
        'Tanggal Masuk',
        'Waktu Masuk WIB',
        'Nama Siswa',
        'Kelas',
        'Jalur Masuk',
        'Perangkat',
        'Browser/OS',
      ];
      const rows = filteredLogs.map((l) => [
        `"${formatStudyDateShort(l.dateKey)}"`,
        `"${formatMillisDateTimeWib(l.accessedMs)}"`,
        `"${(l.displayName || '').replace(/"/g, '""')}"`,
        `"${(l.grade || '').replace(/"/g, '""')}"`,
        `"${l.source === 'google' ? 'Google' : 'Masuk Langsung'}"`,
        `"${l.deviceType}"`,
        `"${(l.userAgentSummary || '').replace(/"/g, '""')}"`,
      ]);
      csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      filename = `waktu_akses_pertanggal_${dateSuffix}_${new Date().toISOString().split('T')[0]}.csv`;
    } else if (visitorGroupMode === 'by-date' || dateFilter !== 'all') {
      const headers = [
        'Tanggal Masuk',
        'Nama Siswa',
        'Kelas',
        'Perangkat',
        'Jumlah Masuk Hari Ini',
        'Sesi Dihitung',
        'Keterangan Sesi',
        'Soal Terjawab',
        'Nilai (0-100)',
        'Poin Diambil',
        'Jam Masuk WIB',
      ];
      const rows = filteredDateScopedVisitors.map((r) => [
        `"${formatStudyDateShort(r.dateKey)}"`,
        `"${(r.displayName || '').replace(/"/g, '""')}"`,
        `"${(r.grade || '').replace(/"/g, '""')}"`,
        `"${r.deviceType}"`,
        Math.max(1, r.loginCountOnDate),
        r.countedOnDate,
        r.usedAsMakeup
          ? '"Susulan 2x"'
          : r.countedOnDate === 1
          ? '"Akses ke-1"'
          : '"Hanya Login / Belum Jawab"',
        r.answeredOnDate,
        r.scorePercentOnDate,
        r.pointsOnDate,
        `"${formatMillisTimeWib(r.firstAccessedMs || r.lastAccessedMs)}"`,
      ]);
      csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      filename = `akses_siswa_pertanggal_${dateSuffix}_${new Date().toISOString().split('T')[0]}.csv`;
    } else {
      const headers = [
        'Nama Siswa',
        'Kelas',
        '15 Des',
        '17 Des',
        '19 Des',
        '20 Des',
        'Total Sesi Fair (/4)',
        'Total Poin Fair (4x)',
        'Perangkat Terakhir',
        'Terakhir Akses WIB',
      ];
      const rows = filteredVisitors.map((u) => {
        const dayCells = STUDY_TARGET_DATES.map((dk) => {
          const d = u.perDateBreakdown.find((x) => x.dateKey === dk);
          if (!d || d.countedSessions.length === 0) {
            return u.activeDates.has(dk) ? '"Hadir (0 Pts)"' : '"Tidak Akses"';
          }
          const pts = d.countedSessions.reduce((s, item) => s + (item.earnedPoints || 0), 0);
          return `"${d.countedSessions.length}x${d.usedAsMakeup ? ' Susulan' : ''} (${pts} Pts)"`;
        });
        return [
          `"${(u.displayName || '').replace(/"/g, '""')}"`,
          `"${(u.grade || '').replace(/"/g, '""')}"`,
          ...dayCells,
          u.puzzleAccessCount,
          u.puzzleFairPoints,
          `"${u.deviceType}"`,
          `"${formatFirestoreDate(u.lastAccessedAt)}"`,
        ];
      });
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

  const renderSelectionBadge = (reason: StudySessionSelectionReason) => {
    if (reason === 'first') {
      return (
        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md border bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300">
          ✓ Diambil (Akses ke-1)
        </span>
      );
    }
    if (reason === 'makeup') {
      return (
        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md border bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/60 dark:text-sky-300">
          ✓ Diambil (Susulan 2x)
        </span>
      );
    }
    if (reason === 'outside_dates') {
      return (
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300">
          Di Luar Tgl 15, 17, 19, 20 Des
        </span>
      );
    }
    return (
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border bg-stone-100 text-slate-600 border-stone-200 dark:bg-slate-800 dark:text-slate-400">
        Cadangan (Akses Ulang Dihiraukan)
      </span>
    );
  };

  const dateFilterButtons: { key: DateFilterValue; label: string; count: number }[] = [
    { key: 'all', label: 'Semua (4 Tanggal)', count: totalUsersDisplay },
    { key: '2026-12-15', label: '15 Des', count: uniqueStudentsCountByDate.get('2026-12-15')?.size ?? 0 },
    { key: '2026-12-17', label: '17 Des', count: uniqueStudentsCountByDate.get('2026-12-17')?.size ?? 0 },
    { key: '2026-12-19', label: '19 Des', count: uniqueStudentsCountByDate.get('2026-12-19')?.size ?? 0 },
    { key: '2026-12-20', label: '20 Des', count: uniqueStudentsCountByDate.get('2026-12-20')?.size ?? 0 },
  ];
  if (otherDateStudents.size > 0) {
    dateFilterButtons.push({
      key: 'other',
      label: 'Tgl Lain',
      count: otherDateStudents.size,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="relative w-full max-w-4xl bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl border border-amber-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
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
                  15, 17, 19 &amp; 20 Des 2026 · Akses Ke-1/Tanggal + Susulan 2x (Maks 4x)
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
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 sm:px-6 bg-stone-50/90 dark:bg-slate-800/50 border-b border-amber-100 dark:border-slate-800">
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Total Siswa Unik</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-black text-slate-900 dark:text-white font-mono">
                {totalUsersDisplay}
              </span>
              <span className="text-[10px] font-semibold text-slate-500">
                ({totalSessionsCount}x masuk)
              </span>
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Perangkat Siswa</span>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-bold font-mono">
              <span className="text-emerald-700 dark:text-emerald-400">HP: {mobileUsersCount}</span>
              <span className="text-violet-700 dark:text-violet-400">Tab: {tabletUsersCount}</span>
              <span className="text-amber-700 dark:text-amber-400">PC: {desktopUsersCount}</span>
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Tuntas 4x Sesi</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-black text-emerald-700 dark:text-emerald-400 font-mono">
                {qualified4xCount}
              </span>
              <span className="text-[10px] font-semibold text-slate-500">
                / {totalUsersDisplay} Siswa
              </span>
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-orange-200 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">Siswa / Tanggal</span>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 mt-0.5 text-[10px] font-bold font-mono text-slate-700 dark:text-slate-300">
              <span>15 Des: {uniqueStudentsCountByDate.get('2026-12-15')?.size ?? 0}</span>
              <span>17 Des: {uniqueStudentsCountByDate.get('2026-12-17')?.size ?? 0}</span>
              <span>19 Des: {uniqueStudentsCountByDate.get('2026-12-19')?.size ?? 0}</span>
              <span>20 Des: {uniqueStudentsCountByDate.get('2026-12-20')?.size ?? 0}</span>
            </div>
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
        <div className="p-3.5 sm:px-6 border-b border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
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
                <span>Juara 1–3 (4x Fair)</span>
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
              <div className="relative flex-1 min-w-[150px] sm:w-44">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama / kelas..."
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
                title="Sinkronkan data akses terbaru"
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
                <span className="hidden sm:inline">Kosongkan</span>
              </button>
            </div>
          </div>

          {/* Date Separation Filter Bar (15, 17, 19, 20 Desember) */}
          {activeView !== 'champions' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 mr-1">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  Tanggal Masuk:
                </span>
                {dateFilterButtons.map((btn) => (
                  <button
                    key={btn.key}
                    type="button"
                    onClick={() => setDateFilter(btn.key)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                      dateFilter === btn.key
                        ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-stone-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {btn.label}{' '}
                    <span className="opacity-80 font-mono">({btn.count})</span>
                  </button>
                ))}
              </div>

              {activeView === 'users' && (
                <div className="flex items-center gap-1 p-0.5 rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setVisitorGroupMode('by-date')}
                    className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                      visitorGroupMode === 'by-date'
                        ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Calendar className="w-3 h-3" />
                    <span>Dipisah Per Tanggal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisitorGroupMode('unified')}
                    className={`px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                      visitorGroupMode === 'unified'
                        ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Layers className="w-3 h-3" />
                    <span>Gabungan ({totalUsersDisplay} Siswa)</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* List Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
          {/* Podium Juara 1, 2 & 3 Banner */}
          {!loading && (activeView === 'users' || activeView === 'champions') && (
            <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-amber-50 via-[#FFFDF6] to-emerald-50 dark:from-slate-800/80 dark:via-slate-900 dark:to-slate-800/70 border border-amber-300/90 dark:border-amber-700/60 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-300 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                    {podiumUnlocked ? <Crown className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-950 dark:text-white">
                      Juara 1, 2 &amp; 3 Siswa (15, 17, 19 &amp; 20 Des · Akses Ke-1/Hari · 4x Sesi)
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      Hanya nilai akses permainan ke-1 (yang pertama) di setiap tanggal yang dihitung. Jika tidak mengakses di suatu tanggal, tanggal berikutnya dihitung 2x hingga genap 4x sesi per siswa.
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
                    ? `✓ Terbuka (${qualified4xCount} Siswa 4x)`
                    : `Progres: ${Math.min(4, maxStudentSessionsCount)}/4 Sesi`}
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
                              {champ.sessionsCount}/4 Sesi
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
                          Math.round((Math.max(maxStudentSessionsCount, totalPlayedSessionsAll) / 4) * 100)
                        )}%`,
                      }}
                    />
                  </div>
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
                  <div className="flex items-start gap-3 min-w-0">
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
                    <div className="min-w-0 space-y-1.5">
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
                          {row.sessionsCount}/4 Sesi {row.qualified4x ? '✓' : ''}
                          {row.rawSessionsCount > row.sessionsCount ? ` · ${row.rawSessionsCount}x main` : ''}
                        </span>
                      </div>

                      {/* 4-Date Breakdown Strip */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {row.perDateBreakdown.map((d) => {
                          const pts = d.countedSessions.reduce((s, x) => s + (x.earnedPoints || 0), 0);
                          return (
                            <span
                              key={d.dateKey}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border font-mono ${
                                d.countedSessions.length > 0
                                  ? d.usedAsMakeup
                                    ? 'bg-sky-50 text-sky-900 border-sky-300 dark:bg-sky-950/50 dark:text-sky-300'
                                    : 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300'
                                  : 'bg-stone-50 text-slate-400 border-stone-200 dark:bg-slate-800 dark:text-slate-500'
                              }`}
                            >
                              {formatStudyDateShort(d.dateKey)}:{' '}
                              {d.countedSessions.length > 0
                                ? `${d.countedSessions.length}x${d.usedAsMakeup ? ' Susulan' : ''} (${pts})`
                                : '—'}
                            </span>
                          );
                        })}
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Terjawab: {row.totalAnswered} soal · Benar: {row.totalCorrect} · Nilai Terbaik: {row.bestScorePercent}/100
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
            visitorGroupMode === 'by-date' ? (
              groupedDateVisitors.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Belum ada data pengakses siswa pada tanggal yang dipilih.
                </div>
              ) : (
                groupedDateVisitors.map((group) => {
                  const totalPointsGroup = group.items.reduce((s, r) => s + r.pointsOnDate, 0);
                  const playedCountGroup = group.items.filter((r) => r.playedOnDate > 0).length;
                  return (
                    <div key={group.dateKey} className="space-y-2.5">
                      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-emerald-100/95 via-amber-50/95 to-orange-50/95 dark:from-slate-800 dark:to-slate-800 border border-emerald-200 dark:border-slate-700 shadow-2xs backdrop-blur-xs">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                          <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                            {formatStudyDateFull(group.dateKey)}
                          </span>
                          {!TARGET_DATE_SET.has(group.dateKey) && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-200 text-slate-900">
                              Di Luar 4 Tgl Utama
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold font-mono">
                          <span className="px-2 py-0.5 rounded-lg bg-white/90 dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-slate-700">
                            {group.items.length} Siswa Masuk
                          </span>
                          <span className="px-2 py-0.5 rounded-lg bg-white/90 dark:bg-slate-900 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-slate-700">
                            {playedCountGroup} Jawab Puzzle · {totalPointsGroup} Pts
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 pl-0 sm:pl-2">
                        {group.items.map((r, idx) => (
                          <div
                            key={r.rowKey}
                            className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="w-7 h-7 rounded-lg bg-stone-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                                    {r.displayName}
                                  </span>
                                  <span className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                                    {r.grade}
                                  </span>
                                  {r.countedOnDate > 0 ? (
                                    <span
                                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${
                                        r.usedAsMakeup
                                          ? 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/60 dark:text-sky-300'
                                          : 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      }`}
                                    >
                                      {r.usedAsMakeup
                                        ? '✓ Susulan 2x Dihitung'
                                        : '✓ Akses ke-1 Dihitung'}
                                      {r.playedOnDate > r.countedOnDate
                                        ? ` (${r.playedOnDate}x main)`
                                        : ''}
                                    </span>
                                  ) : r.playedOnDate > 0 ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-stone-100 text-slate-600 border border-stone-200">
                                      {r.playedOnDate}x main
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-stone-100 text-slate-500">
                                      Hanya Login (0 Kuis)
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex-wrap">
                                  <span className="flex items-center gap-1">
                                    {renderDeviceIcon(r.deviceType)}
                                    {r.userAgentSummary}
                                  </span>
                                  <span>·</span>
                                  <span>{Math.max(1, r.loginCountOnDate)}x akses hari ini</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 sm:text-right shrink-0">
                              {r.countedOnDate > 0 || r.playedOnDate > 0 ? (
                                <div className="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 text-[11px]">
                                  <span className="font-black text-emerald-700 dark:text-emerald-400 font-mono block">
                                    +{r.pointsOnDate} Poin
                                  </span>
                                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 font-mono">
                                    Nilai {r.scorePercentOnDate} · {r.answeredOnDate} soal
                                  </span>
                                </div>
                              ) : null}
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatMillisTimeWib(r.firstAccessedMs || r.lastAccessedMs)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )
            ) : filteredVisitors.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Belum ada data pengakses yang sesuai filter.
              </div>
            ) : (
              filteredVisitors.map((u) => (
                <div
                  key={u.rowKey}
                  className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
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
                    <div className="min-w-0 space-y-1.5">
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
                        <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-md font-mono">
                          Sesi Fair: {u.puzzleAccessCount}/4
                          {u.rawPuzzleAccessCount > u.puzzleAccessCount
                            ? ` (${u.rawPuzzleAccessCount}x main)`
                            : ''}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {u.perDateBreakdown.map((d) => {
                          const pts = d.countedSessions.reduce((s, x) => s + (x.earnedPoints || 0), 0);
                          const attended = u.activeDates.has(d.dateKey);
                          return (
                            <span
                              key={d.dateKey}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border font-mono ${
                                d.countedSessions.length > 0
                                  ? d.usedAsMakeup
                                    ? 'bg-sky-50 text-sky-900 border-sky-300'
                                    : 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                  : attended
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : 'bg-stone-50 text-slate-400 border-stone-200'
                              }`}
                            >
                              {formatStudyDateShort(d.dateKey)}:{' '}
                              {d.countedSessions.length > 0
                                ? `${d.countedSessions.length}x (${pts})`
                                : attended
                                ? 'Hadir'
                                : '—'}
                            </span>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 truncate">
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
                      <span className="font-bold text-slate-800 dark:text-slate-200 block font-mono">
                        {u.visitCount}x Masuk · {u.puzzleFairPoints} Poin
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
            groupedAttempts.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Belum ada riwayat poin akses puzzle siswa yang tercatat.
              </div>
            ) : (
              groupedAttempts.map((group) => {
                const countedInGroup = group.items.filter(
                  (a) => a.selectionReason === 'first' || a.selectionReason === 'makeup'
                ).length;
                return (
                  <div key={group.dateKey} className="space-y-2.5">
                    <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-amber-100/95 via-orange-50/95 to-emerald-50/95 dark:from-slate-800 dark:to-slate-800 border border-amber-200 dark:border-slate-700 shadow-2xs backdrop-blur-xs">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                        <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                          {formatStudyDateFull(group.dateKey)}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold font-mono px-2 py-0.5 rounded-lg bg-white/90 dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-slate-700">
                        {countedInGroup} Sesi Diambil · {group.items.length} Total Main
                      </span>
                    </div>

                    <div className="space-y-2 pl-0 sm:pl-2">
                      {group.items.map((att) => (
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
                              {renderSelectionBadge(att.selectionReason)}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                              <span>{att.identityLabel}</span>
                              <span>·</span>
                              <span>Level: {(att.levelsPlayed || [1]).map((l) => `Lv.${l}`).join(', ')}</span>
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
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 sm:justify-end font-mono">
                                <Clock className="w-3 h-3" />
                                {formatMillisDateTimeWib(att.startedMs || att.timestampMs)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )
          ) : groupedLogs.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Belum ada riwayat log akses yang sesuai filter.
            </div>
          ) : (
            groupedLogs.map((group) => {
              const uniqueInGroup = new Set(group.items.map((i) => i.studentKey)).size;
              return (
                <div key={group.dateKey} className="space-y-2">
                  <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-violet-100/95 via-sky-50/95 to-emerald-50/95 dark:from-slate-800 dark:to-slate-800 border border-violet-200 dark:border-slate-700 shadow-2xs backdrop-blur-xs">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-violet-700 dark:text-violet-400 shrink-0" />
                      <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                        {formatStudyDateFull(group.dateKey)}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold font-mono px-2 py-0.5 rounded-lg bg-white/90 dark:bg-slate-900 text-violet-800 dark:text-violet-300 border border-violet-200 dark:border-slate-700">
                      {uniqueInGroup} Siswa Unik · {group.items.length}x Log Masuk
                    </span>
                  </div>

                  <div className="space-y-1.5 pl-0 sm:pl-2">
                    {group.items.map((log) => (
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
                          <span className="font-mono">{formatMillisDateTimeWib(log.accessedMs)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
