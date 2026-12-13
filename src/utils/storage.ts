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
const CUSTOM_QUIZZES_KEY = 'gigisehat_custom_quizzes_v1';
const ARTICLES_KEY = 'gigisehat_articles_v1';
const PUZZLE_ATTEMPTS_KEY = 'gigisehat_puzzle_attempts_v1';
const ACTIVE_PUZZLE_SESSION_KEY = 'gigisehat_active_puzzle_session_v1';

const TGM_MODE_KEY = 'gigisehat_tgm_mode_v1';

export const INITIAL_CUSTOM_QUIZZES: CustomQuizQuestion[] = [
  ...RESEARCH_MULTIPLE_CHOICE_QUIZZES,
  {
    id: 'cq-1',
    author: 'Ibu Guru IPA',
    category: 'Kebiasaan Sikat Gigi',
    createdAt: '2026-10-25',
    rewardPoints: 125,
    linkedLevelId: 2,
    question: 'Setelah selesai menyikat gigi dengan pasta berfluoride, mengapa kita tidak disarankan berkumur air terlalu banyak?',
    options: [
      'Agar sisa mineral Fluoride tetap menempel melindungi gigi',
      'Supaya mulut terasa pedas berjam-jam',
      'Agar pasta gigi bisa ditelan',
      'Tidak ada pengaruhnya sama sekali',
    ],
    correctIndex: 0,
    explanation: 'Cukup ludahkan busa pasta gigi dan berkumur ringan 1 kali saja. Jika berkumur air terlalu banyak, lapisan mineral fluoride pelindung gigi akan ikut larut hanyut!',
    hint: 'Fluoride butuh waktu untuk menempel dan melindungi lapisan luar gigi.',
    relatedMaterialTopic: 'Penggunaan Pasta Gigi Berfluoride & Cara Berkumur Tepat',
    materialSummary: 'Fluoride adalah mineral penting yang memperkuat kembali kristal hidroksiapatit pada enamel (remineralisasi). Berkumur berlebihan dengan air akan membilas lapisan fluoride sebelum sempat meresap.',
  },
  {
    id: 'cq-2',
    author: 'drg. Sarah Adistya',
    category: 'Alat Kesehatan Gigi',
    createdAt: '2026-10-25',
    rewardPoints: 100,
    linkedLevelId: 1,
    question: 'Apa tanda paling jelas bahwa sikat gigimu sudah harus segera diganti dengan yang baru?',
    options: [
      'Gagang sikatnya sudah bosan warnanya',
      'Bulu sikat mulai mekar dan ujungnya bengkok',
      'Pasta giginya sudah habis',
      'Bila sudah dipakai lebih dari 1 tahun',
    ],
    correctIndex: 1,
    explanation: 'Bulu sikat yang mekar dan bengkok sudah kehilangan daya lentur pembersihnya dan bisa menggores jaringan gusi. Ganti sikat maksimal tiap 3 bulan!',
    hint: 'Lihat kondisi bulu sikatnya, apakah masih tegak lurus atau sudah mekar keluar?',
    relatedMaterialTopic: 'Panduan Memilih & Mengganti Sikat Gigi Remaja',
    materialSummary: 'Sikat gigi wajib diganti setiap 3 bulan sekali atau segera setelah bulu sikat mekar. Bulu yang rusak menjadi sarang bakteri dan tidak mampu membersihkan sela-sela gigi.',
  },
  {
    id: 'cq-3',
    author: 'Kak Pembina UKS',
    category: 'Nutrisi & Makanan',
    createdAt: '2026-10-25',
    rewardPoints: 150,
    linkedLevelId: 3,
    question: 'Jika kamu baru saja minum jus jeruk yang asam atau soda, kapan waktu terbaik untuk menyikat gigi?',
    options: [
      'Langsung sikat gigi secepat-cepatnya dalam 5 detik',
      'Tunggu 30 menit sambil berkumur air putih terlebih dahulu',
      'Tidak perlu sikat gigi sama sekali selama seminggu',
      'Sikat gigi pakai sabun cuci muka',
    ],
    correctIndex: 1,
    explanation: 'Asam membuat enamel gigi melunak sementara. Jika langsung disikat kencang, enamel bisa terabrasi! Kumur air putih dulu, lalu sikat gigi setelah 30 menit saat pH mulut sudah netral.',
    hint: 'Beri waktu agar air liur menetralkan asam sebelum disikat.',
    relatedMaterialTopic: 'Efek Minuman Asam & Waktu Sikat Gigi yang Aman',
    materialSummary: 'Asam sitrat dan karbonasi menurunkan pH mulut di bawah 5.5 yang melunakkan enamel. Air liur membutuhkan waktu sekitar 30 menit untuk remineralisasi sebelum aman disikat.',
  },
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
      saveCustomQuizzes(INITIAL_CUSTOM_QUIZZES);
      return INITIAL_CUSTOM_QUIZZES;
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


