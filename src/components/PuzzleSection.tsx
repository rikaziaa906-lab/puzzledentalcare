import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  UserProfile,
  CustomQuizQuestion,
  PuzzleAttemptRecord,
  PuzzleQuizAnswerRecord,
} from '../types';
import { PUZZLE_LEVELS } from '../data/educationalContent';
import { RESEARCH_MULTIPLE_CHOICE_QUIZZES } from '../data/researchQuestionnaire';
import { sounds } from '../utils/soundEffects';
import { triggerVictoryShower } from '../utils/confetti';
import { PostPuzzleQuizModal } from './PostPuzzleQuizModal';
import {
  loadPuzzleAttempts,
  savePuzzleAttempts,
  getActivePuzzleSessionId,
  setActivePuzzleSessionId,
  clearActivePuzzleSessionId,
} from '../utils/storage';
import { auth, syncPuzzleAttemptToCloud } from '../firebase';
import {
  RotateCcw,
  Eye,
  Hash,
  Timer,
  Footprints,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  History,
  RefreshCw,
} from 'lucide-react';
import cardPuzzleImg from '../assets/images/icon_card_puzzle_1796960472695.jpg';
import quizLogoImg from '../assets/images/icon_dental_quiz_1796960933213.jpg';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_1796960473246.jpg';
import mascotChampionImg from '../assets/images/mascot_tooth_champion_1792925489190.jpg';

interface PuzzleSectionProps {
  user: UserProfile;
  customQuizzes?: CustomQuizQuestion[];
  isOperator?: boolean;
  onUpdateScore: (points: number, stars: number) => void;
  onUnlockAchievement: (badgeId: string) => void;
  onOpenMaterial?: (topic: string) => void;
}

function getQuestionLevelId(q: CustomQuizQuestion): 1 | 2 | 3 {
  if (q.linkedLevelId === 1) return 1;
  if (q.linkedLevelId === 3) return 3;
  return 2;
}

function getQuestionRewardPoints(q: CustomQuizQuestion, levelId: number): number {
  if (typeof q.rewardPoints === 'number' && q.rewardPoints > 0) {
    return q.rewardPoints;
  }
  return levelId === 1 ? 100 : levelId === 2 ? 125 : 150;
}

function createFreshAttempt(
  accessNumber: number,
  user: UserProfile,
  totalQuestions: number,
  initialLevelId: number
): PuzzleAttemptRecord {
  const nowIso = new Date().toISOString();
  return {
    id: `attempt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    accessNumber,
    studentName: user.name || 'Siswa SMP',
    studentGrade: user.grade || 'Kelas 9 SMP',
    levelsPlayed: [initialLevelId],
    questionsAnswered: 0,
    correctAnswers: 0,
    totalQuestions: Math.max(1, totalQuestions),
    earnedPoints: 0,
    puzzleBonusPoints: 0,
    finalScorePercent: 0,
    answersByQuestionId: {},
    startedAt: nowIso,
    updatedAt: nowIso,
  };
}

function formatAttemptDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Baru saja';
  }
}

export const PuzzleSection: React.FC<PuzzleSectionProps> = ({
  user,
  customQuizzes = [],
  isOperator = false,
  onUpdateScore,
  onUnlockAchievement,
  onOpenMaterial,
}) => {
  const [selectedLevelId, setSelectedLevelId] = useState<number>(1);
  const currentLevel = PUZZLE_LEVELS.find((l) => l.id === selectedLevelId) || PUZZLE_LEVELS[0];

  // Full question pool grouped cleanly from easiest (Level 1) to hardest (Level 3)
  const allPuzzleQuizzes = useMemo<CustomQuizQuestion[]>(
    () => (customQuizzes.length > 0 ? customQuizzes : RESEARCH_MULTIPLE_CHOICE_QUIZZES),
    [customQuizzes]
  );

  const levelBuckets = useMemo(() => {
    const level1 = allPuzzleQuizzes.filter((q) => getQuestionLevelId(q) === 1);
    const level2 = allPuzzleQuizzes.filter((q) => getQuestionLevelId(q) === 2);
    const level3 = allPuzzleQuizzes.filter((q) => getQuestionLevelId(q) === 3);
    return { 1: level1, 2: level2, 3: level3 } as Record<number, CustomQuizQuestion[]>;
  }, [allPuzzleQuizzes]);

  const totalPoolCount = allPuzzleQuizzes.length;
  const levelQuestions = useMemo(() => {
    const matched = levelBuckets[selectedLevelId] || [];
    return matched.length > 0 ? matched : allPuzzleQuizzes;
  }, [levelBuckets, selectedLevelId, allPuzzleQuizzes]);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);

  // Per-access point tracking & history
  const [attempts, setAttempts] = useState<PuzzleAttemptRecord[]>(() => loadPuzzleAttempts());
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(() =>
    getActivePuzzleSessionId()
  );
  const [showHistoryPanel, setShowHistoryPanel] = useState<boolean>(false);

  // Initialize or restore active puzzle access session
  useEffect(() => {
    const stored = loadPuzzleAttempts();
    const sessionId = getActivePuzzleSessionId();
    const found = sessionId ? stored.find((a) => a.id === sessionId) : undefined;

    if (found) {
      setAttempts(stored);
      setActiveAttemptId(found.id);
      return;
    }

    const maxAccessNum = stored.reduce((max, item) => Math.max(max, item.accessNumber || 0), 0);
    const fresh = createFreshAttempt(maxAccessNum + 1, user, totalPoolCount, 1);
    const updatedList = [fresh, ...stored];
    savePuzzleAttempts(updatedList);
    setActivePuzzleSessionId(fresh.id);
    setAttempts(updatedList);
    setActiveAttemptId(fresh.id);

    if (auth.currentUser?.emailVerified) {
      syncPuzzleAttemptToCloud(fresh, updatedList.length).catch((err) => {
        console.error('Puzzle session cloud sync error:', err);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeAttempt = useMemo<PuzzleAttemptRecord>(() => {
    const match = attempts.find((a) => a.id === activeAttemptId);
    if (match) return match;
    if (attempts.length > 0) return attempts[0];
    return createFreshAttempt(1, user, totalPoolCount, selectedLevelId);
  }, [attempts, activeAttemptId, user, totalPoolCount, selectedLevelId]);

  const activeQuizQuestion =
    levelQuestions[currentQuestionIndex] || levelQuestions[0] || currentLevel.quizQuestion;

  const gridSize = currentLevel.gridSize; // 3, 4, 5
  const totalTiles = gridSize * gridSize;

  // Board state: array of original indices [0, 1, 2, ..., N-1] shuffled
  const [tiles, setTiles] = useState<number[]>([]);
  const [selectedTileIndex, setSelectedTileIndex] = useState<number | null>(null);
  const [moves, setMoves] = useState<number>(0);
  const [seconds, setSeconds] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isSolved, setIsSolved] = useState<boolean>(false);
  const [showNumbers, setShowNumbers] = useState<boolean>(true);
  const [showOriginalPreview, setShowOriginalPreview] = useState<boolean>(false);
  const [quizModalOpen, setQuizModalOpen] = useState<boolean>(false);

  // Initialize or shuffle puzzle
  const shuffleTiles = useCallback(() => {
    const original = Array.from({ length: totalTiles }, (_, i) => i);
    const shuffled = [...original];

    let isSame = true;
    while (isSame) {
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      isSame = shuffled.every((val, idx) => val === idx);
    }

    setTiles(shuffled);
    setSelectedTileIndex(null);
    setMoves(0);
    setSeconds(0);
    setIsSolved(false);
    setIsPlaying(true);
  }, [totalTiles]);

  // When level changes, reshuffle & select the first unanswered question in that level
  useEffect(() => {
    shuffleTiles();
    const firstUnansweredIdx = levelQuestions.findIndex(
      (q) => !activeAttempt.answersByQuestionId[q.id]
    );
    setCurrentQuestionIndex(firstUnansweredIdx >= 0 ? firstUnansweredIdx : 0);
    // Intentionally reset question pointer only when switching levels or question pool changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shuffleTiles, selectedLevelId, levelQuestions.length]);

  const handleSelectLevel = (levelId: number) => {
    setSelectedLevelId(levelId);
    // Record that student accessed/played this level in current access session
    setAttempts((prev) => {
      const target = prev.find((a) => a.id === activeAttempt.id);
      if (!target || target.levelsPlayed.includes(levelId)) return prev;
      const updatedAttempt: PuzzleAttemptRecord = {
        ...target,
        levelsPlayed: Array.from(new Set([...target.levelsPlayed, levelId])).sort((a, b) => a - b),
        updatedAt: new Date().toISOString(),
      };
      const nextList = prev.map((a) => (a.id === updatedAttempt.id ? updatedAttempt : a));
      savePuzzleAttempts(nextList);
      return nextList;
    });
  };

  const handleNextQuestion = () => {
    if (levelQuestions.length === 0) return;
    const nextIdx = (currentQuestionIndex + 1) % levelQuestions.length;
    setCurrentQuestionIndex(nextIdx);
  };

  // Timer interval
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isPlaying && !isSolved) {
      interval = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, isSolved]);

  // Handle tile click (Two-tap swap mechanic)
  const handleTileClick = (index: number) => {
    if (isSolved) return;

    if (selectedTileIndex === null) {
      setSelectedTileIndex(index);
      sounds.playMoveSound();
    } else if (selectedTileIndex === index) {
      setSelectedTileIndex(null);
    } else {
      const nextTiles = [...tiles];
      const temp = nextTiles[selectedTileIndex];
      nextTiles[selectedTileIndex] = nextTiles[index];
      nextTiles[index] = temp;

      setTiles(nextTiles);
      setSelectedTileIndex(null);
      setMoves((m) => m + 1);
      sounds.playMoveSound();

      const won = nextTiles.every((val, idx) => val === idx);
      if (won) {
        setIsSolved(true);
        setIsPlaying(false);
        sounds.playVictorySound();
        triggerVictoryShower();
        onUnlockAchievement('ach-first-puzzle');
        if (selectedLevelId === 3) {
          onUnlockAchievement('ach-all-levels');
        }
        // Jump to first unanswered question in this level before opening quiz modal
        const firstUnansweredIdx = levelQuestions.findIndex(
          (q) => !activeAttempt.answersByQuestionId[q.id]
        );
        if (firstUnansweredIdx >= 0) {
          setCurrentQuestionIndex(firstUnansweredIdx);
        }
        setTimeout(() => {
          setQuizModalOpen(true);
        }, 1200);
      }
    }
  };

  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remaining = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  const handleRecordAnswer = (selectedIndex: number, isCorrect: boolean, pointsAwarded: number) => {
    const qId = activeQuizQuestion.id;
    // Prevent double scoring if already answered in this access session
    if (activeAttempt.answersByQuestionId[qId]) return;

    const answerRec: PuzzleQuizAnswerRecord = {
      questionId: qId,
      levelId: selectedLevelId,
      selectedIndex,
      isCorrect,
      earnedPoints: pointsAwarded,
      answeredAt: new Date().toISOString(),
    };

    const nextAnswers = {
      ...activeAttempt.answersByQuestionId,
      [qId]: answerRec,
    };
    const answerList = Object.values(nextAnswers);
    const questionsAnswered = answerList.length;
    const correctAnswers = answerList.filter((r) => r.isCorrect).length;
    const earnedPoints = answerList.reduce((sum, r) => sum + (r.earnedPoints || 0), 0);
    const finalScorePercent =
      totalPoolCount > 0 ? Math.min(100, Math.round((correctAnswers / totalPoolCount) * 100)) : 0;

    const updatedAttempt: PuzzleAttemptRecord = {
      ...activeAttempt,
      studentName: user.name || activeAttempt.studentName,
      studentGrade: user.grade || activeAttempt.studentGrade,
      levelsPlayed: Array.from(new Set([...activeAttempt.levelsPlayed, selectedLevelId])).sort(
        (a, b) => a - b
      ),
      questionsAnswered,
      correctAnswers,
      totalQuestions: totalPoolCount,
      earnedPoints,
      finalScorePercent,
      answersByQuestionId: nextAnswers,
      updatedAt: new Date().toISOString(),
    };

    const nextAttempts = attempts.some((a) => a.id === updatedAttempt.id)
      ? attempts.map((a) => (a.id === updatedAttempt.id ? updatedAttempt : a))
      : [updatedAttempt, ...attempts];

    setAttempts(nextAttempts);
    savePuzzleAttempts(nextAttempts);

    if (isCorrect && pointsAwarded > 0) {
      onUpdateScore(pointsAwarded, Math.max(1, Math.floor(pointsAwarded / 50)));
      onUnlockAchievement('ach-quiz-master');
    }

    if (auth.currentUser?.emailVerified) {
      syncPuzzleAttemptToCloud(updatedAttempt, nextAttempts.length).catch((err) => {
        console.error('Failed to sync puzzle attempt to cloud:', err);
      });
    }
  };

  const handleStartNewAccessSession = () => {
    clearActivePuzzleSessionId();
    const maxAccessNum = attempts.reduce((max, item) => Math.max(max, item.accessNumber || 0), 0);
    const fresh = createFreshAttempt(maxAccessNum + 1, user, totalPoolCount, selectedLevelId);
    const updatedList = [fresh, ...attempts];
    savePuzzleAttempts(updatedList);
    setActivePuzzleSessionId(fresh.id);
    setAttempts(updatedList);
    setActiveAttemptId(fresh.id);
    setCurrentQuestionIndex(0);
    shuffleTiles();

    if (auth.currentUser?.emailVerified) {
      syncPuzzleAttemptToCloud(fresh, updatedList.length).catch((err) => {
        console.error('Failed to sync new puzzle session to cloud:', err);
      });
    }
  };

  const completedCount = tiles.filter((v, i) => v === i).length;
  const activeQuestionReward = getQuestionRewardPoints(
    activeQuizQuestion as CustomQuizQuestion,
    selectedLevelId
  );
  const existingAnswerForCurrent = activeAttempt.answersByQuestionId[activeQuizQuestion.id] || null;
  const progressPercent =
    totalPoolCount > 0 ? Math.min(100, Math.round((activeAttempt.questionsAnswered / totalPoolCount) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Level Selection Deck */}
      <div className="bg-white/95 dark:bg-slate-900/95 rounded-3xl p-5 sm:p-6 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl overflow-hidden border border-sky-200 dark:border-slate-700 bg-sky-50 shadow-xs shrink-0">
              <img
                src={cardPuzzleImg}
                alt="Logo Permainan Puzzle Gigi"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 space-y-0.5">
              <span className="text-base sm:text-lg font-extrabold text-teal-600 dark:text-teal-400 block leading-snug">
                01. Pilihan Level Gambar &amp; Soal Bertingkat (23 Soal)
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                Pilih Level Puzzle (Termudah ke Tersulit)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 pt-0.5">
                Setiap level memiliki soal kuis berbeda! Level 1 termudah (7 soal), Level 2 menengah (8 soal), dan Level 3 tersulit (8 soal).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-xs sm:text-sm font-extrabold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800">
              Akses Ke-#{activeAttempt.accessNumber} · Total {attempts.length}x Akses
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-slate-800 px-3.5 py-1.5 rounded-xl border border-sky-200 dark:border-slate-700">
              Keping Cocok: <span className="font-mono text-emerald-600 dark:text-emerald-400">{completedCount}</span> / {totalTiles}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {PUZZLE_LEVELS.map((level) => {
            const isSelected = selectedLevelId === level.id;
            const qInLevel = levelBuckets[level.id] || [];
            const answeredInLevel = qInLevel.filter(
              (q) => Boolean(activeAttempt.answersByQuestionId[q.id])
            ).length;
            const tierLabel =
              level.id === 1 ? 'Termudah' : level.id === 2 ? 'Menengah' : 'Tersulit';

            return (
              <button
                key={level.id}
                type="button"
                onClick={() => handleSelectLevel(level.id)}
                className={`p-4 rounded-2xl border text-left transition-all relative overflow-hidden group flex items-center gap-3.5 cursor-pointer ${
                  isSelected
                    ? 'border-teal-500 bg-gradient-to-br from-sky-50 to-teal-50/70 dark:from-sky-950/50 dark:to-teal-950/40 shadow-xs ring-2 ring-teal-400/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-teal-300 bg-white dark:bg-slate-800/60'
                }`}
              >
                <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-sky-200 shadow-2xs">
                  <img
                    src={level.imageSrc}
                    alt={level.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                      {level.levelName}
                    </span>
                    <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-md shrink-0">
                      +{level.rewardPoints} Pts/soal
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 line-clamp-1">
                    {level.title}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-xs font-extrabold">
                    <span className="text-teal-600 dark:text-teal-400">{tierLabel}</span>
                    <span
                      className={
                        answeredInLevel >= qInLevel.length && qInLevel.length > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }
                    >
                      Soal: {answeredInLevel}/{qInLevel.length}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Puzzle Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Interactive Animated Puzzle Board */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-sky-200 dark:border-slate-800 shadow-xs flex flex-col items-center">
          {/* Top Bar inside Playground */}
          <div className="w-full flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sky-100 dark:border-slate-800 mb-4">
            <div className="flex items-center gap-2 sm:gap-3 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span className="flex items-center gap-1.5 bg-sky-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-sky-200 dark:border-slate-700">
                <Timer className="w-3.5 h-3.5 text-sky-500" />
                <span className="font-mono tabular-nums">{formatTime(seconds)}</span>
              </span>
              <span className="flex items-center gap-1.5 bg-sky-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-sky-200 dark:border-slate-700">
                <Footprints className="w-3.5 h-3.5 text-sky-500" />
                <span className="font-mono tabular-nums">{moves} Kali Tukar</span>
              </span>
            </div>

            {/* Quick Action Toggles */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowNumbers(!showNumbers)}
                title="Tampilkan nomor urutan keping"
                className={`px-2.5 py-1.5 text-xs rounded-xl border flex items-center gap-1 transition-all cursor-pointer ${
                  showNumbers
                    ? 'border-sky-400 bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
                }`}
              >
                <Hash className="w-3.5 h-3.5" />
                <span>Bantuan Angka</span>
              </button>

              <button
                type="button"
                onClick={() => setShowOriginalPreview(!showOriginalPreview)}
                title="Lihat contoh gambar animasi asli"
                className={`px-2.5 py-1.5 text-xs rounded-xl border flex items-center gap-1 transition-all cursor-pointer ${
                  showOriginalPreview
                    ? 'border-sky-400 bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Lihat Gambar Asli</span>
              </button>

              <button
                type="button"
                onClick={shuffleTiles}
                className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 font-bold transition-all cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Acak Lagi</span>
              </button>
            </div>
          </div>

          {/* Interactive Puzzle Grid with Animated Slices */}
          <div className="relative w-full max-w-[460px] aspect-square rounded-2xl overflow-hidden bg-sky-100 dark:bg-slate-800 border-4 border-sky-300 dark:border-sky-700 shadow-md">
            {showOriginalPreview ? (
              <div className="relative w-full h-full">
                <img
                  src={currentLevel.imageSrc}
                  alt={currentLevel.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4">
                  <div className="bg-white/95 dark:bg-slate-900/95 p-4 rounded-2xl text-center shadow-2xl border border-sky-300 max-w-xs space-y-2">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Contoh Gambar Utuh Animasi
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Ingat posisi gambar ini untuk memudahkanmu menyusun kepingan puzzle!
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowOriginalPreview(false)}
                      className="py-1.5 px-3 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      Kembali Menyusun Puzzle
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="grid w-full h-full gap-1 p-1 bg-sky-300/80 dark:bg-slate-800"
                style={{
                  gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
                }}
              >
                {tiles.map((tileOrigIndex, currentPositionIndex) => {
                  const isSelected = selectedTileIndex === currentPositionIndex;
                  const isCorrectPos = tileOrigIndex === currentPositionIndex;

                  const origRow = Math.floor(tileOrigIndex / gridSize);
                  const origCol = tileOrigIndex % gridSize;
                  const bgX = (origCol / (gridSize - 1)) * 100;
                  const bgY = (origRow / (gridSize - 1)) * 100;

                  return (
                    <button
                      key={currentPositionIndex}
                      type="button"
                      onClick={() => handleTileClick(currentPositionIndex)}
                      className={`relative w-full h-full rounded-lg sm:rounded-xl overflow-hidden transition-all duration-150 focus:outline-hidden select-none active:scale-95 shadow-2xs cursor-pointer ${
                        isSelected
                          ? 'ring-4 ring-amber-400 scale-102 z-10 shadow-xl brightness-110'
                          : isCorrectPos
                          ? 'border-2 border-emerald-400 shadow-xs'
                          : 'border border-white/60 hover:brightness-105'
                      }`}
                      style={{
                        backgroundImage: `url(${currentLevel.imageSrc})`,
                        backgroundSize: `${gridSize * 100}% ${gridSize * 100}%`,
                        backgroundPosition: `${bgX}% ${bgY}%`,
                        backgroundRepeat: 'no-repeat',
                      }}
                    >
                      {showNumbers && (
                        <div
                          className={`absolute top-1 left-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold font-mono shadow-xs backdrop-blur-xs ${
                            isCorrectPos
                              ? 'bg-emerald-600/95 text-white'
                              : 'bg-black/60 text-white'
                          }`}
                        >
                          {tileOrigIndex + 1}
                        </div>
                      )}

                      {isCorrectPos && (
                        <div className="absolute bottom-1 right-1 bg-emerald-500 text-white p-0.5 rounded-full shadow-xs">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Solved Overlay */}
            {isSolved && (
              <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white animate-in zoom-in-95 duration-300">
                <div className="w-20 h-20 rounded-3xl overflow-hidden border-2 border-amber-300 mb-3 shadow-xl shadow-amber-400/30 bg-white">
                  <img
                    src={mascotChampionImg}
                    alt="Maskot Gigi Juara Puzzle"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <h4 className="text-2xl font-black text-white">Hore! Puzzle Selesai! 🎉</h4>
                <p className="text-xs sm:text-sm text-sky-100 mt-1 max-w-xs">
                  Kamu berhasil menyusun {currentLevel.levelName} dalam waktu{' '}
                  <span className="font-bold text-amber-300">{formatTime(seconds)}</span> dengan{' '}
                  <span className="font-bold text-amber-300">{moves} kali tukar</span>!
                </p>
                <button
                  type="button"
                  onClick={() => setQuizModalOpen(true)}
                  className="mt-4 py-3 px-6 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-white font-extrabold text-sm rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  Jawab Soal {currentLevel.levelName} ({levelQuestions.length} Soal)
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 p-3.5 rounded-2xl bg-sky-50 dark:bg-slate-800/60 border border-sky-200 dark:border-slate-700 w-full max-w-[460px] text-center">
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              💡 <strong>Cara Main Mudah:</strong> Klik keping gambar pertama yang ingin kamu pindahkan, lalu klik keping kedua untuk saling menukar posisi. Ulangi sampai semua keping rapi!
            </p>
          </div>
        </div>

        {/* Right Zone: Progress Scorecard, Level Quiz Info, Tips (with 23-Question Guide) & Access History */}
        <div className="lg:col-span-5 space-y-4">
          {/* Student 23-Question Scorecard & Access Counter */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-teal-400/70 bg-teal-900 shrink-0 shadow-xs">
                  <img
                    src={quizLogoImg}
                    alt="Logo Penilaian Kuis Gigi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.16]"
                  />
                </div>
                <div className="min-w-0">
                  <span className="text-base sm:text-lg font-extrabold text-teal-600 dark:text-teal-400 block leading-snug">
                    02. Penilaian &amp; Poin Akhir
                  </span>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                    Akses Puzzle Ke-#{activeAttempt.accessNumber}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartNewAccessSession}
                className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-slate-700 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                title="Simpan nilai saat ini dan mulai akses ulang dari 0/23 soal"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Akses Baru</span>
              </button>
            </div>

            {/* Progress Bar X / 23 */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="text-slate-600 dark:text-slate-300">
                  Soal Dikerjakan:{' '}
                  <span className="text-sky-600 dark:text-sky-400 font-mono">
                    {activeAttempt.questionsAnswered} / {totalPoolCount}
                  </span>
                </span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">
                  {progressPercent}%
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* 3 Compact Metrics */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-2xl bg-sky-50/70 dark:bg-slate-800 border border-sky-100 dark:border-slate-700">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block">
                  Benar / Salah
                </span>
                <span className="text-xs font-extrabold text-slate-900 dark:text-white font-mono">
                  <span className="text-emerald-600">{activeAttempt.correctAnswers}</span> /{' '}
                  <span className="text-rose-500">
                    {Math.max(0, activeAttempt.questionsAnswered - activeAttempt.correctAnswers)}
                  </span>
                </span>
              </div>
              <div className="p-2.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                <span className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 block">
                  Nilai Skor Akhir
                </span>
                <span className="text-sm font-black text-amber-600 dark:text-amber-400 font-mono">
                  {activeAttempt.finalScorePercent}
                  <span className="text-[10px] font-normal">/100</span>
                </span>
              </div>
              <div className="p-2.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 block">
                  Poin Akhir Soal
                </span>
                <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  +{activeAttempt.earnedPoints}
                </span>
              </div>
            </div>

            {/* History Toggle */}
            <button
              type="button"
              onClick={() => setShowHistoryPanel(!showHistoryPanel)}
              className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-between cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-sky-500" />
                <span>Riwayat Poin Setiap Akses ({attempts.length}x)</span>
              </span>
              <span className="text-[11px] text-sky-600 dark:text-sky-400">
                {showHistoryPanel ? 'Tutup' : 'Lihat Detail'}
              </span>
            </button>

            {showHistoryPanel && (
              <div className="space-y-2 max-h-48 overflow-y-auto pt-1">
                {attempts.map((att) => (
                  <div
                    key={att.id}
                    className={`p-2.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
                      att.id === activeAttempt.id
                        ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-700'
                        : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-extrabold text-slate-900 dark:text-white block">
                        Akses Ke-#{att.accessNumber}{' '}
                        {att.id === activeAttempt.id && (
                          <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400">
                            (Aktif)
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {formatAttemptDate(att.updatedAt)} · {att.questionsAnswered}/{att.totalQuestions} soal (Benar {att.correctAnswers})
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono block">
                        +{att.earnedPoints} Pts
                      </span>
                      <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                        Nilai: {att.finalScorePercent}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quiz Preview Card for Active Level */}
          <div className="bg-gradient-to-br from-sky-50 to-teal-50/70 dark:from-slate-800/70 dark:to-slate-900 p-5 rounded-3xl border border-slate-200/90 dark:border-slate-700 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full overflow-hidden border border-sky-300 dark:border-slate-600 bg-teal-900 shrink-0 shadow-2xs">
                  <img
                    src={quizLogoImg}
                    alt="Ikon Soal Level Puzzle"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.16]"
                  />
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                  03. Soal {currentLevel.levelName} ({levelQuestions.length} Soal)
                </h3>
              </div>
              <span className="text-xs font-extrabold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-2.5 py-1 rounded-full shrink-0">
                +{activeQuestionReward} Pts
              </span>
            </div>

            {/* Numbered Question Selector for Current Level (shows answered state without revealing key) */}
            <div className="flex flex-wrap gap-1.5">
              {levelQuestions.map((q, idx) => {
                const ans = activeAttempt.answersByQuestionId[q.id];
                const isActive = idx === currentQuestionIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentQuestionIndex(idx)}
                    className={`w-8 h-8 rounded-lg text-xs font-extrabold font-mono transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-gradient-to-r from-sky-600 to-teal-600 text-white border-teal-600 shadow-xs scale-105'
                        : ans
                        ? ans.isCorrect
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700'
                          : 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-700'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                    }`}
                    title={`Soal ${idx + 1} (${currentLevel.levelName})`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-700">
              <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 italic">
                &ldquo;{activeQuizQuestion.question}&rdquo;
              </p>
            </div>

            <button
              type="button"
              onClick={() => setQuizModalOpen(true)}
              className="w-full py-3 px-4 text-xs sm:text-sm font-extrabold text-white bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <span>
                {existingAnswerForCurrent
                  ? `Lihat Pembahasan Soal ${currentQuestionIndex + 1}`
                  : `Jawab Soal ${currentQuestionIndex + 1} (${currentLevel.levelName})`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Tip Card + Detailed 23-Question Guide Underneath */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/90 dark:border-slate-800 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 bg-sky-100 border border-sky-200 shadow-2xs">
                <img
                  src={currentLevel.imageSrc}
                  alt="Mini Preview Puzzle"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                  04. Tips Mudah Menyusun:
                </h4>
                <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed">
                  Cari kepingan yang ada gambar wajah atau sikat gigi terlebih dahulu agar lebih cepat jadi!
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-sky-50/90 dark:bg-slate-800/80 border border-sky-200 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-teal-200 dark:border-slate-600 bg-white shrink-0">
                  <img
                    src={brandLogoImg}
                    alt="Logo Ketentuan 23 Soal GigiSehat"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <h5 className="text-base sm:text-lg font-extrabold text-teal-800 dark:text-teal-300 leading-snug">
                  Ketentuan 23 Soal Kuis Puzzle Siswa
                </h5>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                Ada total <strong>{totalPoolCount} soal</strong> yang wajib diakses dan diselesaikan oleh siswa dari Level 1 sampai Level 3 dengan susunan soal yang berbeda dan berurutan dari termudah hingga tersulit:
              </p>
              <ul className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 space-y-1 pl-4 list-disc">
                <li>
                  <strong>Level 1 (Termudah):</strong> {levelBuckets[1]?.length || 7} soal dasar kebersihan gigi (+100 Pts/soal).
                </li>
                <li>
                  <strong>Level 2 (Menengah):</strong> {levelBuckets[2]?.length || 8} soal kebiasaan &amp; alat sikat gigi (+125 Pts/soal).
                </li>
                <li>
                  <strong>Level 3 (Tersulit):</strong> {levelBuckets[3]?.length || 8} soal analisis plak, asam &amp; pencegahan karies (+150 Pts/soal).
                </li>
              </ul>
              <p className="text-xs text-teal-700 dark:text-teal-400 font-bold pt-0.5">
                Setiap jawaban langsung dinilai otomatis dan jumlah poin akhirmu tersimpan pada riwayat akses permainan puzzle ini.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Post-Puzzle Quiz Modal with Level-Grouped Progressive Questions */}
      <PostPuzzleQuizModal
        isOpen={quizModalOpen}
        question={activeQuizQuestion}
        levelId={selectedLevelId}
        levelName={currentLevel.levelName}
        levelTitle={currentLevel.title}
        rewardPoints={activeQuestionReward}
        questionIndex={currentQuestionIndex}
        totalQuestions={levelQuestions.length}
        answeredInAttemptCount={activeAttempt.questionsAnswered}
        totalPoolCount={totalPoolCount}
        correctInAttemptCount={activeAttempt.correctAnswers}
        earnedQuizPointsTotal={activeAttempt.earnedPoints}
        existingAnswer={existingAnswerForCurrent}
        isOperator={isOperator}
        onNextQuestion={handleNextQuestion}
        onRecordAnswer={handleRecordAnswer}
        onOpenMaterial={onOpenMaterial}
        onClose={() => setQuizModalOpen(false)}
      />
    </div>
  );
};
