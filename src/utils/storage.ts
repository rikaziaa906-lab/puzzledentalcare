import {
  UserProfile,
  BrushingLog,
  BrushingScheduleSettings,
  AchievementBadge,
  CustomQuizQuestion,
  EducationalArticle,
  PuzzleAttemptRecord,
} from '../types';
import { DEFAULT_ACHIEVEMENTS, EDUCATIONAL_ARTICLES } from '../data/educationalContent';
import { RESEARCH_MULTIPLE_CHOICE_QUIZZES } from '../data/researchQuestionnaire';

const PROFILE_KEY = 'gigisehat_profile_v1';
const LOGS_KEY = 'gigisehat_brushing_logs_v1';
const SETTINGS_KEY = 'gigisehat_settings_v1';
const ACHIEVEMENTS_KEY = 'gigisehat_achievements_v1';
const LAST_SYNC_KEY = 'gigisehat_last_cloud_sync_v1';
const CUSTOM_QUIZZES_KEY = 'gigisehat_custom_quizzes_v2';
const LEGACY_CUSTOM_QUIZZES_KEY = 'gigisehat_custom_quizzes_v1';
const ARTICLES_KEY = 'gigisehat_articles_v1';
const PUZZLE_ATTEMPTS_KEY = 'gigisehat_puzzle_attempts_v1';
const ACTIVE_PUZZLE_SESSION_KEY = 'gigisehat_active_puzzle_session_v1';

const TGM_MODE_KEY = 'gigisehat_tgm_mode_v1';

export const INITIAL_CUSTOM_QUIZZES: CustomQuizQuestion[] = [
  ...RESEARCH_MULTIPLE_CHOICE_QUIZZES,
];

export function loadTgmMode(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(TGM_MODE_KEY) === 'true';
}

export function saveTgmMode(isTgm: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TGM_MODE_KEY, isTgm ? 'true' : 'false');
}

const RESEARCH_ANSWERS_KEY = 'gigisehat_research_answers_v1';

export function loadResearchAnswers(): Record<number, 'Ya' | 'Tidak'> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(RESEARCH_ANSWERS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveResearchAnswers(answers: Record<number, 'Ya' | 'Tidak'>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(RESEARCH_ANSWERS_KEY, JSON.stringify(answers));
    setLastCloudSync();
  } catch (err) {
    console.error('Failed to save research answers', err);
  }
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Siswa SMP',
  grade: 'Kelas 9A SMP',
  age: 14,
  school: 'SMPN 1 Purwasari',
  gender: 'Laki-laki',
  avatarId: 'tooth-hero',
  avatarLevel: 1,
  totalScore: 0,
  stars: 0,
  streakDays: 0,
  lastBrushedDate: getLocalDateString(),
  morningCheckedToday: false,
  nightCheckedToday: false,
};

// Calculate 6 months from now for dentist appointment
const next6Months = new Date();
next6Months.setMonth(next6Months.getMonth() + 6);
const defaultNextDentistDate = getLocalDateString(next6Months);

export const DEFAULT_SETTINGS: BrushingScheduleSettings = {
  morningReminderTime: '06:30',
  nightReminderTime: '21:00',
  minDurationSeconds: 120,
  inAppAlerts: true,
  browserNotifications: false,
  nextDentistCheckup: defaultNextDentistDate,
  dentistDoctorName: 'drg. Sarah Adistya, Sp.KGA',
};

export function loadUserProfile(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;
  try {
    const todayLocal = getLocalDateString();
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      const fresh = { ...DEFAULT_PROFILE, lastBrushedDate: todayLocal };
      saveUserProfile(fresh);
      return fresh;
    }
    const parsed = { ...DEFAULT_PROFILE, ...JSON.parse(raw) } as UserProfile;
    if (parsed.lastBrushedDate !== todayLocal) {
      const resetForNewDay: UserProfile = {
        ...parsed,
        lastBrushedDate: todayLocal,
        morningCheckedToday: false,
        nightCheckedToday: false,
      };
      saveUserProfile(resetForNewDay);
      return resetForNewDay;
    }
    return parsed;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveUserProfile(profile: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    setLastCloudSync();
  } catch (err) {
    console.error('Failed to save profile', err);
  }
}

export function loadBrushingLogs(): BrushingLog[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    if (!raw) {
      return [];
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveBrushingLogs(logs: BrushingLog[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
    setLastCloudSync();
  } catch (err) {
    console.error('Failed to save brushing logs', err);
  }
}

export function loadSettings(): BrushingScheduleSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      saveSettings(DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    }
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: BrushingScheduleSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    setLastCloudSync();
  } catch (err) {
    console.error('Failed to save settings', err);
  }
}

export function loadAchievements(): AchievementBadge[] {
  if (typeof window === 'undefined') return DEFAULT_ACHIEVEMENTS;
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_KEY);
    if (!raw) {
      saveAchievements(DEFAULT_ACHIEVEMENTS);
      return DEFAULT_ACHIEVEMENTS;
    }
    const saved = JSON.parse(raw) as AchievementBadge[];
    // Merge with any newly defined badges
    return DEFAULT_ACHIEVEMENTS.map((def) => {
      const match = saved.find((s) => s.id === def.id);
      return match ? { ...def, ...match } : def;
    });
  } catch {
    return DEFAULT_ACHIEVEMENTS;
  }
}

export function saveAchievements(achievements: AchievementBadge[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(achievements));
    setLastCloudSync();
  } catch (err) {
    console.error('Failed to save achievements', err);
  }
}

export function getLastCloudSync(): string {
  if (typeof window === 'undefined') return 'Barusan';
  return localStorage.getItem(LAST_SYNC_KEY) || 'Barusan';
}

export function setLastCloudSync(): void {
  if (typeof window === 'undefined') return;
  const now = new Date();
  const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  localStorage.setItem(LAST_SYNC_KEY, `Hari ini pukul ${timeStr}`);
}

export function loadCustomQuizzes(): CustomQuizQuestion[] {
  if (typeof window === 'undefined') return INITIAL_CUSTOM_QUIZZES;
  try {
    const raw = localStorage.getItem(CUSTOM_QUIZZES_KEY);
    if (!raw) {
      // Preserve any Operator-added custom quizzes from v1 while refreshing built-in 23 questionnaire items
      let userCreatedOnly: CustomQuizQuestion[] = [];
      try {
        const legacyRaw = localStorage.getItem(LEGACY_CUSTOM_QUIZZES_KEY);
        if (legacyRaw) {
          const legacyParsed = JSON.parse(legacyRaw) as CustomQuizQuestion[];
          userCreatedOnly = legacyParsed.filter(
            (q) =>
              q &&
              q.id &&
              !q.id.startsWith('res-mc-') &&
              q.id !== 'cq-1' &&
              q.id !== 'cq-2' &&
              q.id !== 'cq-3'
          );
        }
      } catch {
        // Ignore legacy parse errors
      }
      const migrated = [...INITIAL_CUSTOM_QUIZZES, ...userCreatedOnly];
      saveCustomQuizzes(migrated);
      return migrated;
    }
    const parsed = JSON.parse(raw) as CustomQuizQuestion[];
    const builtinMap = new Map(INITIAL_CUSTOM_QUIZZES.map((q) => [q.id, q]));
    const synced = parsed.map((item) => {
      const canonical = builtinMap.get(item.id);
      if (canonical) {
        return {
          ...item,
          linkedLevelId: canonical.linkedLevelId,
          rewardPoints: canonical.rewardPoints,
        };
      }
      return item;
    });
    const existingIds = new Set(synced.map((q) => q.id));
    const missingBuiltin = INITIAL_CUSTOM_QUIZZES.filter((rq) => !existingIds.has(rq.id));
    return [...synced, ...missingBuiltin];
  } catch {
    return INITIAL_CUSTOM_QUIZZES;
  }
}

export function saveCustomQuizzes(quizzes: CustomQuizQuestion[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CUSTOM_QUIZZES_KEY, JSON.stringify(quizzes));
    setLastCloudSync();
  } catch (err) {
    console.error('Failed to save custom quizzes', err);
  }
}

export function loadEducationalArticles(): EducationalArticle[] {
  if (typeof window === 'undefined') return EDUCATIONAL_ARTICLES;
  try {
    const raw = localStorage.getItem(ARTICLES_KEY);
    if (!raw) {
      saveEducationalArticles(EDUCATIONAL_ARTICLES);
      return EDUCATIONAL_ARTICLES;
    }
    const parsed = JSON.parse(raw) as EducationalArticle[];
    // Ensure all default articles exist
    const customOnly = parsed.filter((p) => p.isCustom);
    const existingDefaultIds = new Set(parsed.map((p) => p.id));
    const missingDefaults = EDUCATIONAL_ARTICLES.filter((d) => !existingDefaultIds.has(d.id));
    return [...parsed, ...missingDefaults];
  } catch {
    return EDUCATIONAL_ARTICLES;
  }
}

export function saveEducationalArticles(articles: EducationalArticle[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ARTICLES_KEY, JSON.stringify(articles));
    setLastCloudSync();
  } catch (err) {
    console.error('Failed to save educational articles', err);
  }
}

export function exportBackupData(): string {
  const data = {
    profile: loadUserProfile(),
    logs: loadBrushingLogs(),
    settings: loadSettings(),
    achievements: loadAchievements(),
    customQuizzes: loadCustomQuizzes(),
    articles: loadEducationalArticles(),
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(data, null, 2);
}

export function importBackupData(jsonString: string): boolean {
  try {
    const parsed = JSON.parse(jsonString);
    if (parsed.profile) saveUserProfile(parsed.profile);
    if (parsed.logs) saveBrushingLogs(parsed.logs);
    if (parsed.settings) saveSettings(parsed.settings);
    if (parsed.achievements) saveAchievements(parsed.achievements);
    if (parsed.customQuizzes) saveCustomQuizzes(parsed.customQuizzes);
    if (parsed.articles) saveEducationalArticles(parsed.articles);
    setLastCloudSync();
    return true;
  } catch {
    return false;
  }
}

export interface GuestSession {
  sessionToken?: string;
  name: string;
  grade: string;
  age: number;
  gender: 'Laki-laki' | 'Perempuan';
  enteredAt: string;
}

const GUEST_SESSION_KEY = 'gigisehat_guest_session_v1';
const GUEST_DEVICE_TOKEN_KEY = 'gigisehat_guest_device_token_v1';

export function getOrCreateGuestSessionToken(): string {
  if (typeof window === 'undefined') return 'sess_server_default';
  try {
    const existing = localStorage.getItem(GUEST_DEVICE_TOKEN_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const created = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`.replace(/[^a-zA-Z0-9_-]/g, '');
    localStorage.setItem(GUEST_DEVICE_TOKEN_KEY, created);
    return created;
  } catch {
    return `sess_${Date.now()}`;
  }
}

export function loadGuestSession(): GuestSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(GUEST_SESSION_KEY);
    return raw ? (JSON.parse(raw) as GuestSession) : null;
  } catch {
    return null;
  }
}

export function saveGuestSession(session: GuestSession): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(session));
  } catch (err) {
    console.error('Failed to save guest session', err);
  }
}

export function clearGuestSession(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(GUEST_SESSION_KEY);
  } catch (err) {
    console.error('Failed to clear guest session', err);
  }
}

export interface PendingGuestAccessLog {
  logId: string;
  sessionToken: string;
  displayName: string;
  grade: string;
  age: number;
  gender: 'Laki-laki' | 'Perempuan';
}

const PENDING_GUEST_LOGS_KEY = 'gigisehat_pending_guest_logs_v1';

export function loadPendingGuestLogs(): PendingGuestAccessLog[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PENDING_GUEST_LOGS_KEY);
    return raw ? (JSON.parse(raw) as PendingGuestAccessLog[]) : [];
  } catch {
    return [];
  }
}

export function enqueuePendingGuestLog(item: PendingGuestAccessLog): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadPendingGuestLogs().filter((x) => x.logId !== item.logId);
    const updated = [item, ...existing].slice(0, 20);
    localStorage.setItem(PENDING_GUEST_LOGS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to enqueue pending guest log', err);
  }
}

export function removePendingGuestLog(logId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const updated = loadPendingGuestLogs().filter((x) => x.logId !== logId);
    localStorage.setItem(PENDING_GUEST_LOGS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to remove pending guest log', err);
  }
}

export function loadPuzzleAttempts(): PuzzleAttemptRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PUZZLE_ATTEMPTS_KEY);
    return raw ? (JSON.parse(raw) as PuzzleAttemptRecord[]) : [];
  } catch {
    return [];
  }
}

export function savePuzzleAttempts(attempts: PuzzleAttemptRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PUZZLE_ATTEMPTS_KEY, JSON.stringify(attempts.slice(0, 100)));
    setLastCloudSync();
  } catch (err) {
    console.error('Failed to save puzzle attempts', err);
  }
}

export function getActivePuzzleSessionId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return sessionStorage.getItem(ACTIVE_PUZZLE_SESSION_KEY);
  } catch {
    return null;
  }
}

export function setActivePuzzleSessionId(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(ACTIVE_PUZZLE_SESSION_KEY, id);
  } catch {
    // Ignore sessionStorage restrictions
  }
}

export function clearActivePuzzleSessionId(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(ACTIVE_PUZZLE_SESSION_KEY);
  } catch {
    // Ignore sessionStorage restrictions
  }
}

export function normalizeStudentNameKey(name: string): string {
  return (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function buildStudentKey(name: string): string {
  const normalized = normalizeStudentNameKey(name) || 'siswa_smp';
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hexHash = (hash >>> 0).toString(36);
  const slug =
    normalized
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'siswa';
  return `stu_${slug}_${hexHash}`;
}

export interface StudentLocalArchiveEntry {
  studentKey: string;
  displayName: string;
  totalScore: number;
  stars: number;
  streakDays: number;
  avatarLevel: number;
  grade: string;
  age: number;
  gender?: 'Laki-laki' | 'Perempuan';
  puzzleAttempts: PuzzleAttemptRecord[];
  updatedAt: string;
}

const STUDENT_ARCHIVE_KEY = 'gigisehat_student_archive_v1';

function readStudentArchiveMap(): Record<string, StudentLocalArchiveEntry> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STUDENT_ARCHIVE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, StudentLocalArchiveEntry>) : {};
  } catch {
    return {};
  }
}

export function mergePuzzleAttemptLists(
  primary: PuzzleAttemptRecord[],
  secondary: PuzzleAttemptRecord[]
): PuzzleAttemptRecord[] {
  const map = new Map<string, PuzzleAttemptRecord>();
  const upsert = (rec: PuzzleAttemptRecord) => {
    if (!rec || !rec.id) return;
    const existing = map.get(rec.id);
    if (!existing) {
      map.set(rec.id, rec);
      return;
    }
    const useIncoming =
      (rec.questionsAnswered || 0) > (existing.questionsAnswered || 0) ||
      (rec.earnedPoints || 0) > (existing.earnedPoints || 0) ||
      ((rec.questionsAnswered || 0) === (existing.questionsAnswered || 0) &&
        new Date(rec.updatedAt || 0).getTime() > new Date(existing.updatedAt || 0).getTime());

    if (useIncoming) {
      map.set(rec.id, {
        ...existing,
        ...rec,
        answersByQuestionId:
          Object.keys(rec.answersByQuestionId || {}).length >=
          Object.keys(existing.answersByQuestionId || {}).length
            ? rec.answersByQuestionId
            : existing.answersByQuestionId,
      });
    }
  };

  primary.forEach(upsert);
  secondary.forEach(upsert);

  return Array.from(map.values())
    .sort((a, b) => {
      const diffAcc = (b.accessNumber || 0) - (a.accessNumber || 0);
      if (diffAcc !== 0) return diffAcc;
      return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
    })
    .slice(0, 100);
}

export function saveStudentArchive(
  profile: UserProfile,
  attempts: PuzzleAttemptRecord[]
): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizeStudentNameKey(profile.name);
  if (!normalized || normalized === 'siswa smp') return;

  try {
    const key = buildStudentKey(profile.name);
    const map = readStudentArchiveMap();
    const existing = map[key];
    const matchingAttempts = attempts.filter(
      (a) =>
        !a.studentName ||
        normalizeStudentNameKey(a.studentName) === normalized ||
        normalizeStudentNameKey(a.studentName) === 'siswa smp'
    );
    const mergedAttempts = mergePuzzleAttemptLists(
      matchingAttempts,
      existing?.puzzleAttempts || []
    );

    map[key] = {
      studentKey: key,
      displayName: profile.name.trim(),
      totalScore: profile.totalScore > 0 ? profile.totalScore : existing?.totalScore || 0,
      stars: Math.max(profile.stars || 0, existing?.stars || 0),
      streakDays: Math.max(profile.streakDays || 0, existing?.streakDays || 0),
      avatarLevel: Math.max(profile.avatarLevel || 1, existing?.avatarLevel || 1),
      grade: profile.grade || existing?.grade || 'Kelas 9 SMP',
      age: profile.age || existing?.age || 14,
      gender: profile.gender || existing?.gender,
      puzzleAttempts: mergedAttempts,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(STUDENT_ARCHIVE_KEY, JSON.stringify(map));
  } catch (err) {
    console.error('Failed to save student archive', err);
  }
}

export function loadStudentArchive(name: string): StudentLocalArchiveEntry | null {
  if (typeof window === 'undefined') return null;
  const normalized = normalizeStudentNameKey(name);
  if (!normalized || normalized === 'siswa smp') return null;
  try {
    const key = buildStudentKey(name);
    const map = readStudentArchiveMap();
    return map[key] || null;
  } catch {
    return null;
  }
}

export interface PendingGuestPuzzleSync {
  attempt: PuzzleAttemptRecord;
  sessionToken: string;
}

const PENDING_PUZZLE_SYNC_KEY = 'gigisehat_pending_puzzle_syncs_v1';

export function loadPendingGuestPuzzleSyncs(): PendingGuestPuzzleSync[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PENDING_PUZZLE_SYNC_KEY);
    return raw ? (JSON.parse(raw) as PendingGuestPuzzleSync[]) : [];
  } catch {
    return [];
  }
}

export function enqueuePendingGuestPuzzleSync(item: PendingGuestPuzzleSync): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadPendingGuestPuzzleSyncs().filter(
      (x) => x.attempt.id !== item.attempt.id
    );
    const updated = [item, ...existing].slice(0, 30);
    localStorage.setItem(PENDING_PUZZLE_SYNC_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to enqueue pending puzzle sync', err);
  }
}

export function removePendingGuestPuzzleSync(attemptId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const updated = loadPendingGuestPuzzleSyncs().filter(
      (x) => x.attempt.id !== attemptId
    );
    localStorage.setItem(PENDING_PUZZLE_SYNC_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to remove pending puzzle sync', err);
  }
}

export interface DailySessionCandidate {
  id: string;
  earnedPoints: number;
  finalScorePercent: number;
  correctAnswers: number;
  questionsAnswered: number;
  dateKey: string;
  timestampMs: number;
}

export interface DailyBestAggregation<T extends DailySessionCandidate> {
  dailyWinners: T[];
  winnerIds: Set<string>;
  winnerByDate: Map<string, T>;
  countedDaysCount: number;
  rawSessionsCount: number;
  totalPoints: number;
  averageScorePercent: number;
  bestScorePercent: number;
  totalCorrect: number;
  totalAnswered: number;
}

export function getLocalDateKeyFromTimestamp(input?: string | number | Date | null): string {
  if (input === null || input === undefined || input === '') {
    return getLocalDateString(new Date());
  }
  const parsed = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    return getLocalDateString(new Date());
  }
  return getLocalDateString(parsed);
}

function isBetterDailyCandidate(
  candidate: DailySessionCandidate,
  currentBest: DailySessionCandidate
): boolean {
  if (candidate.finalScorePercent !== currentBest.finalScorePercent) {
    return candidate.finalScorePercent > currentBest.finalScorePercent;
  }
  if (candidate.earnedPoints !== currentBest.earnedPoints) {
    return candidate.earnedPoints > currentBest.earnedPoints;
  }
  if (candidate.correctAnswers !== currentBest.correctAnswers) {
    return candidate.correctAnswers > currentBest.correctAnswers;
  }
  if (candidate.questionsAnswered !== currentBest.questionsAnswered) {
    return candidate.questionsAnswered > currentBest.questionsAnswered;
  }
  return candidate.timestampMs > currentBest.timestampMs;
}

/**
 * Selects only 1 session per calendar day (the highest score/points on that day)
 * so replaying multiple times in a single day does not inflate total points or Juara 1-3 rank.
 */
export function aggregateDailyBestSessions<T extends DailySessionCandidate>(
  sessions: T[]
): DailyBestAggregation<T> {
  const dedupedById = new Map<string, T>();
  for (const s of sessions) {
    if (!s || !s.id) continue;
    if ((s.questionsAnswered || 0) <= 0 && (s.earnedPoints || 0) <= 0) continue;
    const prev = dedupedById.get(s.id);
    if (!prev || isBetterDailyCandidate(s, prev)) {
      dedupedById.set(s.id, s);
    }
  }

  const rawList = Array.from(dedupedById.values());
  const winnerByDate = new Map<string, T>();

  for (const item of rawList) {
    const dayKey = item.dateKey || getLocalDateString(new Date(item.timestampMs || Date.now()));
    const current = winnerByDate.get(dayKey);
    if (!current || isBetterDailyCandidate(item, current)) {
      winnerByDate.set(dayKey, item);
    }
  }

  const dailyWinners = Array.from(winnerByDate.values()).sort(
    (a, b) => b.timestampMs - a.timestampMs
  );
  const winnerIds = new Set(dailyWinners.map((w) => w.id));

  const totalPoints = dailyWinners.reduce((sum, s) => sum + (s.earnedPoints || 0), 0);
  const averageScorePercent =
    dailyWinners.length > 0
      ? Math.round(
          dailyWinners.reduce((sum, s) => sum + (s.finalScorePercent || 0), 0) /
            dailyWinners.length
        )
      : 0;
  const bestScorePercent = dailyWinners.reduce(
    (max, s) => Math.max(max, s.finalScorePercent || 0),
    0
  );
  const totalCorrect = dailyWinners.reduce((sum, s) => sum + (s.correctAnswers || 0), 0);
  const totalAnswered = dailyWinners.reduce((sum, s) => sum + (s.questionsAnswered || 0), 0);

  return {
    dailyWinners,
    winnerIds,
    winnerByDate,
    countedDaysCount: dailyWinners.length,
    rawSessionsCount: rawList.length,
    totalPoints,
    averageScorePercent,
    bestScorePercent,
    totalCorrect,
    totalAnswered,
  };
}

export function aggregatePuzzleAttemptsDaily(attempts: PuzzleAttemptRecord[]) {
  const candidates = (attempts || []).map((a) => {
    const tsIso = a.updatedAt || a.startedAt;
    const ms = tsIso ? new Date(tsIso).getTime() : 0;
    return {
      id: a.id,
      earnedPoints: (a.earnedPoints || 0) + (a.puzzleBonusPoints || 0),
      finalScorePercent: a.finalScorePercent || 0,
      correctAnswers: a.correctAnswers || 0,
      questionsAnswered: a.questionsAnswered || 0,
      dateKey: getLocalDateKeyFromTimestamp(tsIso || Date.now()),
      timestampMs: Number.isNaN(ms) ? 0 : ms,
    };
  });
  return aggregateDailyBestSessions(candidates);
}

export const STUDY_TARGET_DATES = [
  '2026-12-15',
  '2026-12-17',
  '2026-12-19',
  '2026-12-20',
] as const;

export function getJakartaDateKey(input?: string | number | Date | null): string {
  if (input === null || input === undefined || input === '') {
    return getJakartaDateKey(new Date());
  }
  const parsed = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    return getLocalDateString(new Date());
  }
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(parsed);
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return formatted;
    }
  } catch {
    // Fallback to browser local date if Intl timeZone is unavailable
  }
  return getLocalDateString(parsed);
}

export interface StudySessionCandidate extends DailySessionCandidate {
  startedMs: number;
  accessNumber?: number;
}

export type StudySessionSelectionReason = 'first' | 'makeup' | 'extra_ignored' | 'outside_dates';

export interface StudyDateBreakdown<T extends StudySessionCandidate> {
  dateKey: string;
  playedCount: number;
  countedSessions: T[];
  ignoredSessions: T[];
  usedAsMakeup: boolean;
}

export interface StudyCompetitionAggregation<T extends StudySessionCandidate> {
  selectedSessions: T[];
  selectedIds: Set<string>;
  reasonById: Map<string, StudySessionSelectionReason>;
  perDate: StudyDateBreakdown<T>[];
  countedSessionsCount: number;
  rawTargetSessionsCount: number;
  rawAllSessionsCount: number;
  totalPoints: number;
  averageScorePercent: number;
  bestScorePercent: number;
  totalCorrect: number;
  totalAnswered: number;
}

/**
 * Fair 4-date scoring rule for study dates (15, 17, 19, 20 Desember):
 * - On each study date, sessions are ordered chronologically from the earliest access ("Akses 1").
 * - Normally only 1 session (the FIRST access on that date) counts per study date (max 4x total).
 * - If a student missed an earlier study date (0 sessions), subsequent study date(s) count up to
 *   2 sessions (1st + 2nd access, or remaining missed quota) until the student reaches 4x sessions total.
 */
export function aggregateStudyCompetitionSessions<T extends StudySessionCandidate>(
  sessions: T[],
  targetDates: readonly string[] = STUDY_TARGET_DATES
): StudyCompetitionAggregation<T> {
  const dedupedById = new Map<string, T>();
  for (const s of sessions) {
    if (!s || !s.id) continue;
    if ((s.questionsAnswered || 0) <= 0 && (s.earnedPoints || 0) <= 0) continue;
    const prev = dedupedById.get(s.id);
    if (!prev) {
      dedupedById.set(s.id, s);
      continue;
    }
    const better = isBetterDailyCandidate(s, prev);
    const earliestStartedMs =
      prev.startedMs > 0 && s.startedMs > 0
        ? Math.min(prev.startedMs, s.startedMs)
        : prev.startedMs || s.startedMs;
    if (better) {
      dedupedById.set(s.id, { ...s, startedMs: earliestStartedMs });
    } else if (earliestStartedMs !== prev.startedMs) {
      dedupedById.set(s.id, { ...prev, startedMs: earliestStartedMs });
    }
  }

  const rawAll = Array.from(dedupedById.values());
  const byDate = new Map<string, T[]>();
  const targetSet = new Set<string>(targetDates);
  const reasonById = new Map<string, StudySessionSelectionReason>();

  for (const item of rawAll) {
    if (!targetSet.has(item.dateKey)) {
      reasonById.set(item.id, 'outside_dates');
      continue;
    }
    const bucket = byDate.get(item.dateKey) || [];
    bucket.push(item);
    byDate.set(item.dateKey, bucket);
  }

  const selectedSessions: T[] = [];
  const selectedIds = new Set<string>();
  const perDate: StudyDateBreakdown<T>[] = [];
  let countedSoFar = 0;
  let rawTargetSessionsCount = 0;

  targetDates.forEach((dateKey, idx) => {
    const dayList = [...(byDate.get(dateKey) || [])].sort((a, b) => {
      const aStart = a.startedMs || a.timestampMs || 0;
      const bStart = b.startedMs || b.timestampMs || 0;
      if (aStart !== bStart) return aStart - bStart;
      const accDiff = (a.accessNumber || 0) - (b.accessNumber || 0);
      if (accDiff !== 0) return accDiff;
      return a.timestampMs - b.timestampMs;
    });

    rawTargetSessionsCount += dayList.length;

    const cumulativeTarget = Math.min(4, idx + 1);
    const slotsAvailable = Math.max(0, cumulativeTarget - countedSoFar);
    const takeCount = Math.min(dayList.length, slotsAvailable);

    const countedSessions = dayList.slice(0, takeCount);
    const ignoredSessions = dayList.slice(takeCount);

    countedSessions.forEach((sess, pickIdx) => {
      selectedSessions.push(sess);
      selectedIds.add(sess.id);
      reasonById.set(sess.id, pickIdx === 0 ? 'first' : 'makeup');
    });

    ignoredSessions.forEach((sess) => {
      reasonById.set(sess.id, 'extra_ignored');
    });

    countedSoFar += countedSessions.length;

    perDate.push({
      dateKey,
      playedCount: dayList.length,
      countedSessions,
      ignoredSessions,
      usedAsMakeup: countedSessions.length > 1,
    });
  });

  const totalPoints = selectedSessions.reduce((sum, s) => sum + (s.earnedPoints || 0), 0);
  const averageScorePercent =
    selectedSessions.length > 0
      ? Math.round(
          selectedSessions.reduce((sum, s) => sum + (s.finalScorePercent || 0), 0) /
            selectedSessions.length
        )
      : 0;
  const bestScorePercent = selectedSessions.reduce(
    (max, s) => Math.max(max, s.finalScorePercent || 0),
    0
  );
  const totalCorrect = selectedSessions.reduce((sum, s) => sum + (s.correctAnswers || 0), 0);
  const totalAnswered = selectedSessions.reduce((sum, s) => sum + (s.questionsAnswered || 0), 0);

  return {
    selectedSessions,
    selectedIds,
    reasonById,
    perDate,
    countedSessionsCount: selectedSessions.length,
    rawTargetSessionsCount,
    rawAllSessionsCount: rawAll.length,
    totalPoints,
    averageScorePercent,
    bestScorePercent,
    totalCorrect,
    totalAnswered,
  };
}




