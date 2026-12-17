export interface UserProfile {
  name: string;
  grade: string; // e.g. "Kelas 9 SMP", "Kelas 9A SMP", "Kelas 9B SMP"
  age: number; // 12 - 15 (SMP Kelas 9 usually 14-15)
  school: string; // e.g. "SMPN 1 Purwasari"
  gender?: 'Laki-laki' | 'Perempuan';
  avatarId: string;
  avatarLevel: number;
  totalScore: number;
  stars: number;
  streakDays: number;
  lastBrushedDate: string;
  morningCheckedToday: boolean;
  nightCheckedToday: boolean;
  isTgm?: boolean; // True if logged in as TGM / Creator
}

export interface BrushingLog {
  id: string;
  date: string; // YYYY-MM-DD
  time: string;
  sessionType: 'morning' | 'night';
  durationSeconds: number;
  techniqueUsed: 'vertical' | 'horizontal' | 'combination';
  completedQuadrantCount: number;
}

export interface BrushingScheduleSettings {
  morningReminderTime: string; // "06:30"
  nightReminderTime: string; // "21:00"
  minDurationSeconds: number; // 120
  inAppAlerts: boolean;
  browserNotifications: boolean;
  nextDentistCheckup: string; // YYYY-MM-DD
  dentistDoctorName: string;
}

export interface PuzzleQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint: string;
  audioNarrationUrl?: string;
  relatedMaterialTopic?: string;
  materialSummary?: string;
}

export interface CustomQuizQuestion extends PuzzleQuizQuestion {
  author: string;
  category: string;
  createdAt: string;
  rewardPoints: number;
  linkedLevelId?: number | null; // 1, 2, 3 or null (umum)
  audioNarrationType?: 'recorded' | 'uploaded' | 'tts';
  relatedMaterialTopic?: string;
  materialSummary?: string;
}

export interface PuzzleLevelData {
  id: number;
  title: string;
  levelName: string;
  difficulty: 'Pemula (3x3)' | 'Menengah (4x4)' | 'Mahir (5x5)';
  gridSize: number; // 3, 4, 5
  imageSrc: string;
  description: string;
  rewardPoints: number;
  eduPopupTitle: string;
  eduPopupSummary: string;
  eduPopupKeyPoints: string[];
  eduPopupTakeaway: string;
  quizQuestion: PuzzleQuizQuestion;
}

export interface EducationalArticle {
  id: string;
  category: 'teknik' | 'alat' | 'makanan' | 'kebiasaan' | 'poster' | 'infografis' | 'umum';
  title: string;
  summary: string;
  readTime: string;
  content: string;
  audioDurationSec: number;
  keyTakeaways: string[];
  posterUrl?: string;
  author?: string;
  createdAt?: string;
  isCustom?: boolean;
}

export interface FoodItem {
  id: string;
  name: string;
  type: 'healthy' | 'harmful';
  icon: string;
  category: string;
  why: string;
  dentalFact: string;
}

export interface DentalToolRecommendation {
  id: string;
  userCondition: string; // e.g. "Gigi Normal", "Kawat Gigi (Behel)", "Gigi Sensitif / Mudah Ngilu", "Gusi Sering Berdarah / Radang"
  recommendedBrush: {
    type: string;
    bristle: string;
    headSize: string;
    features: string[];
  };
  recommendedPaste: {
    type: string;
    activeIngredients: string[];
    description: string;
  };
  extraTips: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  iconName: string;
  isUnlocked: boolean;
  unlockedAt?: string;
  category: 'brushing' | 'puzzle' | 'quiz' | 'streak';
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  grade: string;
  score: number;
  streak: number;
  isCurrentUser?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'dentist';
  senderName: string;
  text: string;
  timestamp: string;
}

export interface ResearchQuestionnaireItem {
  no: number;
  question: string;
  correctAnswer: 'Ya' | 'Tidak';
  category: 'Waktu & Frekuensi' | 'Alat & Bahan' | 'Teknik Menyikat' | 'Nutrisi & Makanan' | 'Pemeriksaan Rutin';
  cognitiveExplanation: string;
  relatedMaterialTopic: string;
  materialSummary: string;
  youtubeKeyword?: string;
  youtubeUrl?: string;
}

export interface EducationalVideo {
  id: string;
  title: string;
  channel: string;
  duration: string;
  description: string;
  youtubeUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
  category: 'teknik' | 'alat' | 'makanan' | 'kebiasaan';
  keyPoints: string[];
  sourceCitation?: string;
}

export interface EBookChapter {
  id: string;
  chapterNumber: number;
  title: string;
  subtitle: string;
  iconName: string;
  readTime: string;
  summary: string;
  sections: {
    heading: string;
    content: string;
    bulletPoints?: string[];
    highlightTip?: string;
  }[];
  cognitiveTakeaways: string[];
  scientificFact: string;
  youtubeVideoUrl?: string;
  sourceCitation?: string;
}

export interface PuzzleQuizAnswerRecord {
  questionId: string;
  levelId: number;
  selectedIndex: number;
  isCorrect: boolean;
  earnedPoints: number;
  answeredAt: string;
}

export interface PuzzleAttemptRecord {
  id: string;
  accessNumber: number;
  studentName: string;
  studentGrade: string;
  levelsPlayed: number[];
  questionsAnswered: number;
  correctAnswers: number;
  totalQuestions: number;
  earnedPoints: number;
  puzzleBonusPoints: number;
  finalScorePercent: number;
  answersByQuestionId: Record<string, PuzzleQuizAnswerRecord>;
  startedAt: string;
  updatedAt: string;
}

export interface StudentSessionSummaryItem {
  id: string;
  accessNumber: number;
  grade: string;
  levelsPlayed: number[];
  questionsAnswered: number;
  correctAnswers: number;
  totalQuestions: number;
  earnedPoints: number;
  finalScorePercent: number;
  updatedAtIso: string;
}

export interface StudentScoreSummary {
  studentKey: string;
  displayName: string;
  grade: string;
  sessionsCount: number;
  totalScore: number;
  totalEarnedPoints: number;
  bestScorePercent: number;
  latestScorePercent: number;
  latestAnsweredCount: number;
  latestCorrectCount: number;
  recentSessions: StudentSessionSummaryItem[];
}

