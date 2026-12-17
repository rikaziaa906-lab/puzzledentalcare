import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  UserProfile,
  CustomQuizQuestion,
  PuzzleAttemptRecord,
  PuzzleQuizAnswerRecord,
} from '../types';
import {
  PUZZLE_LEVELS,
  LEVEL_QUIZ_POINTS,
  getLevelQuizPoints,
} from '../data/educationalContent';
import { RESEARCH_MULTIPLE_CHOICE_QUIZZES } from '../data/researchQuestionnaire';
import { sounds } from '../utils/soundEffects';
import { triggerVictoryShower } from '../utils/confetti';
import { PostPuzzleQuizModal } from './PostPuzzleQuizModal';
import {
  loadPuzzleAttempts,
  savePuzzleAttempts,
  saveStudentArchive,
  getActivePuzzleSessionId,
  setActivePuzzleSessionId,
  clearActivePuzzleSessionId,
  getOrCreateGuestSessionToken,
  aggregatePuzzleAttemptsDaily,
} from '../utils/storage';
import {
  auth,
  syncPuzzleAttemptToCloud,
  recordGuestPuzzleAttemptSnapshot,
  syncStudentScoreSummary,
} from '../firebase';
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
  Info,
  Lock,
  Unlock,
  X,
  Lightbulb,
  Trophy,
  BookOpen,
} from 'lucide-react';
import cardPuzzleImg from '../assets/images/icon_card_puzzle_mint_1796963845641.jpg';
import quizLogoImg from '../assets/images/icon_dental_quiz_coral_1796963848094.jpg';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';
import teenMascotImg from '../assets/images/teen_mascot_smile_flat_1796962674715.jpg';

interface PuzzleSectionProps {
  user: UserProfile;
  customQuizzes?: CustomQuizQuestion[];
  isOperator?: boolean;
  onUpdateScore: (points: number, stars: number) => void;
  onUnlockAchievement: (badgeId: string) => void;
  onOpenMaterial?: (topic: string) => void;
  onAttemptsUpdated?: (attempts: PuzzleAttemptRecord[]) => void;
}

function getQuestionLevelId(q: CustomQuizQuestion): 1 | 2 | 3 {
  if (q.linkedLevelId === 1) return 1;
  if (q.linkedLevelId === 3) return 3;
  return 2;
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
  onAttemptsUpdated,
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
  const [showHistoryPanel, setShowHistoryPanel] = useState<boolean>(() =>
    loadPuzzleAttempts().some((a) => a.questionsAnswered > 0 || a.earnedPoints > 0)
  );
  const [guideModalOpen, setGuideModalOpen] = useState<boolean>(false);

  // Initialize or restore active puzzle access session
  useEffect(() => {
    const stored = loadPuzzleAttempts();
    const sessionId = getActivePuzzleSessionId();
    const found = sessionId ? stored.find((a) => a.id === sessionId) : undefined;

    if (found) {
      setAttempts(stored);
      setActiveAttemptId(found.id);
      onAttemptsUpdated?.(stored);
      return;
    }

    const maxAccessNum = stored.reduce((max, item) => Math.max(max, item.accessNumber || 0), 0);
    const fresh = createFreshAttempt(maxAccessNum + 1, user, totalPoolCount, 1);
    const updatedList = [fresh, ...stored];
    savePuzzleAttempts(updatedList);
    saveStudentArchive(user, updatedList);
    setActivePuzzleSessionId(fresh.id);
    setAttempts(updatedList);
    setActiveAttemptId(fresh.id);
    onAttemptsUpdated?.(updatedList);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeAttempt = useMemo<PuzzleAttemptRecord>(() => {
    const match = attempts.find((a) => a.id === activeAttemptId);
    if (match) return match;
    if (attempts.length > 0) return attempts[0];
    return createFreshAttempt(1, user, totalPoolCount, selectedLevelId);
  }, [attempts, activeAttemptId, user, totalPoolCount, selectedLevelId]);

  const dailyAgg = useMemo(() => aggregatePuzzleAttemptsDaily(attempts), [attempts]);

  const activeQuizQuestion =
    levelQuestions[currentQuestionIndex] || levelQuestions[0] || currentLevel.quizQuestion;

  const gridSize = currentLevel.gridSize; // 3, 4, 5
  const totalTiles = gridSize * gridSize;

  // Board state: array of original indices [0, 1, 2, ..., N-1] shuffled with Sattolo derangement
  const [tiles, setTiles] = useState<number[]>([]);
  const [selectedTileIndex, setSelectedTileIndex] = useState<number | null>(null);
  const [moves, setMoves] = useState<number>(0);
  const [seconds, setSeconds] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isSolved, setIsSolved] = useState<boolean>(false);
  const [showNumbers, setShowNumbers] = useState<boolean>(true);
  const [showOriginalPreview, setShowOriginalPreview] = useState<boolean>(false);
  const [eduPopupOpen, setEduPopupOpen] = useState<boolean>(false);
  const [quizModalOpen, setQuizModalOpen] = useState<boolean>(false);

  // Micro-interaction & unlock notice state
  const [justMatchedIndices, setJustMatchedIndices] = useState<number[]>([]);
  const [unlockNotice, setUnlockNotice] = useState<string | null>(null);
  const matchFlashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unlockNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevUnlockedRef = useRef<number>(0);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (matchFlashTimerRef.current) clearTimeout(matchFlashTimerRef.current);
      if (unlockNoticeTimerRef.current) clearTimeout(unlockNoticeTimerRef.current);
    };
  }, []);

  // Initialize or shuffle puzzle using Sattolo's algorithm (derangement: 0 tiles start matched)
  const shuffleTiles = useCallback(() => {
    const original = Array.from({ length: totalTiles }, (_, i) => i);
    const shuffled = [...original];

    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * i); // strictly < i guarantees zero fixed points
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    prevUnlockedRef.current = 0;
    setTiles(shuffled);
    setSelectedTileIndex(null);
    setJustMatchedIndices([]);
    setUnlockNotice(null);
    setMoves(0);
    setSeconds(0);
    setIsSolved(false);
    setEduPopupOpen(false);
    setIsPlaying(true);
  }, [totalTiles]);

  // When level changes, reshuffle & select the first unanswered question in that level
  useEffect(() => {
    shuffleTiles();
    const firstUnansweredIdx = levelQuestions.findIndex(
      (q) => !activeAttempt.answersByQuestionId[q.id]
    );
    setCurrentQuestionIndex(firstUnansweredIdx >= 0 ? firstUnansweredIdx : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shuffleTiles, selectedLevelId, levelQuestions.length]);

  const handleSelectLevel = (levelId: number) => {
    setSelectedLevelId(levelId);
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

  const completedCount = useMemo(
    () => tiles.filter((v, i) => v === i).length,
    [tiles]
  );

  const completedRowsCount = useMemo(() => {
    if (tiles.length !== totalTiles) return 0;
    let rows = 0;
    for (let r = 0; r < gridSize; r++) {
      let rowComplete = true;
      for (let c = 0; c < gridSize; c++) {
        const pos = r * gridSize + c;
        if (tiles[pos] !== pos) {
          rowComplete = false;
          break;
        }
      }
      if (rowComplete) rows++;
    }
    return rows;
  }, [tiles, totalTiles, gridSize]);

  // Reward-Gating: progressive sequential unlocking based on matched tiles & completed rows
  const { unlockedQuestionsCount, nextUnlockHint } = useMemo(() => {
    const total = levelQuestions.length;
    if (total === 0) return { unlockedQuestionsCount: 0, nextUnlockHint: '' };
    if (isSolved) {
      return {
        unlockedQuestionsCount: total,
        nextUnlockHint: 'Semua soal level ini sudah terbuka!',
      };
    }

    let unlocked = 0;
    let hint = '';

    if (gridSize === 3) {
      if (completedCount >= 6 || completedRowsCount >= 2) {
        unlocked = Math.min(total, 6);
        hint = 'Tuntaskan seluruh puzzle (9 keping) untuk membuka soal terakhir.';
      } else if (completedCount >= 4) {
        unlocked = Math.min(total, 4);
        hint = `Cocokkan ${Math.max(1, 6 - completedCount)} keping lagi atau 2 baris untuk buka soal 5–6.`;
      } else if (completedCount >= 2 || completedRowsCount >= 1) {
        unlocked = Math.min(total, 2);
        hint = `Cocokkan ${Math.max(1, 4 - completedCount)} keping lagi untuk buka soal 3–4.`;
      } else {
        unlocked = 0;
        hint = `Cocokkan ${Math.max(1, 2 - completedCount)} keping atau 1 baris penuh untuk membuka 2 soal pertama.`;
      }
    } else if (gridSize === 4) {
      if (completedCount >= 11 || completedRowsCount >= 3) {
        unlocked = Math.min(total, 6);
        hint = 'Tuntaskan seluruh puzzle (16 keping) untuk membuka soal 7–8.';
      } else if (completedCount >= 7 || completedRowsCount >= 2) {
        unlocked = Math.min(total, 4);
        hint = `Cocokkan ${Math.max(1, 11 - completedCount)} keping lagi atau 3 baris untuk buka soal 5–6.`;
      } else if (completedCount >= 3 || completedRowsCount >= 1) {
        unlocked = Math.min(total, 2);
        hint = `Cocokkan ${Math.max(1, 7 - completedCount)} keping lagi atau 2 baris untuk buka soal 3–4.`;
      } else {
        unlocked = 0;
        hint = `Cocokkan ${Math.max(1, 3 - completedCount)} keping atau 1 baris penuh untuk membuka 2 soal pertama.`;
      }
    } else {
      // 5x5 grid
      if (completedCount >= 14 || completedRowsCount >= 3) {
        unlocked = Math.min(total, 6);
        hint = 'Tuntaskan seluruh puzzle (25 keping) untuk membuka soal 7–8.';
      } else if (completedCount >= 9 || completedRowsCount >= 2) {
        unlocked = Math.min(total, 4);
        hint = `Cocokkan ${Math.max(1, 14 - completedCount)} keping lagi atau 3 baris untuk buka soal 5–6.`;
      } else if (completedCount >= 4 || completedRowsCount >= 1) {
        unlocked = Math.min(total, 2);
        hint = `Cocokkan ${Math.max(1, 9 - completedCount)} keping lagi atau 2 baris untuk buka soal 3–4.`;
      } else {
        unlocked = 0;
        hint = `Cocokkan ${Math.max(1, 4 - completedCount)} keping atau 1 baris penuh untuk membuka 2 soal pertama.`;
      }
    }

    return { unlockedQuestionsCount: unlocked, nextUnlockHint: hint };
  }, [levelQuestions.length, isSolved, gridSize, completedCount, completedRowsCount]);

  // Detect milestone unlocks during play -> chime, notice pill, focus newly unlocked question
  useEffect(() => {
    const prev = prevUnlockedRef.current;
    if (unlockedQuestionsCount > prev) {
      const gained = unlockedQuestionsCount - prev;
      sounds.playQuizUnlockSound();
      const msg = isSolved
        ? `Puzzle tuntas! Seluruh ${unlockedQuestionsCount} soal ${currentLevel.levelName} terbuka.`
        : `${gained} soal kuis baru terbuka! (${unlockedQuestionsCount}/${levelQuestions.length} soal siap dijawab)`;
      setUnlockNotice(msg);

      if (unlockNoticeTimerRef.current) clearTimeout(unlockNoticeTimerRef.current);
      unlockNoticeTimerRef.current = setTimeout(() => setUnlockNotice(null), 4000);

      // If current question was locked or already answered, jump to first unlocked unanswered question
      const currentLocked =
        currentQuestionIndex >= unlockedQuestionsCount &&
        !activeAttempt.answersByQuestionId[levelQuestions[currentQuestionIndex]?.id || ''];
      if (currentLocked) {
        const firstUnlockedUnanswered = levelQuestions.findIndex(
          (q, idx) => idx < unlockedQuestionsCount && !activeAttempt.answersByQuestionId[q.id]
        );
        if (firstUnlockedUnanswered >= 0) {
          setCurrentQuestionIndex(firstUnlockedUnanswered);
        } else {
          setCurrentQuestionIndex(Math.max(0, unlockedQuestionsCount - 1));
        }
      }
    }
    prevUnlockedRef.current = unlockedQuestionsCount;
  }, [
    unlockedQuestionsCount,
    isSolved,
    currentLevel.levelName,
    levelQuestions,
    currentQuestionIndex,
    activeAttempt.answersByQuestionId,
  ]);

  const isQuestionAccessible = useCallback(
    (idx: number) => {
      const q = levelQuestions[idx];
      if (!q) return false;
      return idx < unlockedQuestionsCount || Boolean(activeAttempt.answersByQuestionId[q.id]);
    },
    [levelQuestions, unlockedQuestionsCount, activeAttempt.answersByQuestionId]
  );

  const handleNextQuestion = () => {
    if (levelQuestions.length === 0) return;
    const nextIdx = currentQuestionIndex + 1;
    if (nextIdx < levelQuestions.length && isQuestionAccessible(nextIdx)) {
      setCurrentQuestionIndex(nextIdx);
    }
  };

  // Handle tile click (Two-tap swap mechanic with locked correct tiles)
  const handleTileClick = (index: number) => {
    // Locked tiles (already at exact coordinate) or solved board cannot be moved
    if (isSolved || tiles[index] === index) return;

    if (selectedTileIndex === null) {
      setSelectedTileIndex(index);
      sounds.playMoveSound();
    } else if (selectedTileIndex === index) {
      setSelectedTileIndex(null);
    } else {
      // Safety check so locked tile cannot be swapped
      if (tiles[selectedTileIndex] === selectedTileIndex) {
        setSelectedTileIndex(null);
        return;
      }

      const nextTiles = [...tiles];
      const temp = nextTiles[selectedTileIndex];
      nextTiles[selectedTileIndex] = nextTiles[index];
      nextTiles[index] = temp;

      const newlyMatched = [selectedTileIndex, index].filter((pos) => nextTiles[pos] === pos);

      setTiles(nextTiles);
      setSelectedTileIndex(null);
      setMoves((m) => m + 1);

      if (newlyMatched.length > 0) {
        setJustMatchedIndices(newlyMatched);
        if (matchFlashTimerRef.current) clearTimeout(matchFlashTimerRef.current);
        matchFlashTimerRef.current = setTimeout(() => {
          setJustMatchedIndices([]);
        }, 750);
        sounds.playTileLockSound();
      } else {
        sounds.playMoveSound();
      }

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
        const completedAttempt: PuzzleAttemptRecord = {
          ...activeAttempt,
          studentName: user.name || activeAttempt.studentName,
          studentGrade: user.grade || activeAttempt.studentGrade,
          levelsPlayed: Array.from(new Set([...activeAttempt.levelsPlayed, selectedLevelId])).sort(
            (a, b) => a - b
          ),
          updatedAt: new Date().toISOString(),
        };
        if (auth.currentUser?.emailVerified) {
          syncPuzzleAttemptToCloud(completedAttempt, attempts.length).catch((err) => {
            console.error('Failed to sync Google puzzle completion:', err);
          });
        } else {
          recordGuestPuzzleAttemptSnapshot(
            completedAttempt,
            getOrCreateGuestSessionToken()
          ).catch((err) => {
            console.error('Failed to sync guest puzzle completion:', err);
          });
        }
        const firstUnansweredIdx = levelQuestions.findIndex(
          (q) => !activeAttempt.answersByQuestionId[q.id]
        );
        if (firstUnansweredIdx >= 0) {
          setCurrentQuestionIndex(firstUnansweredIdx);
        }
        setTimeout(() => {
          setEduPopupOpen(true);
        }, 900);
      }
    }
  };

  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remaining = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  // Canonical points per question synced across entire UI
  const activeQuestionReward = getLevelQuizPoints(selectedLevelId);

  const handleRecordAnswer = (selectedIndex: number, isCorrect: boolean, pointsAwarded: number) => {
    const qId = activeQuizQuestion.id;
    if (activeAttempt.answersByQuestionId[qId]) return;

    const syncedPoints = isCorrect ? getLevelQuizPoints(selectedLevelId) : 0;
    const finalAwarded = pointsAwarded > 0 ? syncedPoints : 0;

    const answerRec: PuzzleQuizAnswerRecord = {
      questionId: qId,
      levelId: selectedLevelId,
      selectedIndex,
      isCorrect,
      earnedPoints: finalAwarded,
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

    const prevDailyPoints = aggregatePuzzleAttemptsDaily(attempts).totalPoints;
    const nextDailyPoints = aggregatePuzzleAttemptsDaily(nextAttempts).totalPoints;
    const deltaDailyPoints = Math.max(0, nextDailyPoints - prevDailyPoints);

    setAttempts(nextAttempts);
    savePuzzleAttempts(nextAttempts);
    onAttemptsUpdated?.(nextAttempts);

    const nextTotalScore = user.totalScore + deltaDailyPoints;
    saveStudentArchive({ ...user, totalScore: nextTotalScore }, nextAttempts);

    if (deltaDailyPoints > 0) {
      onUpdateScore(deltaDailyPoints, Math.max(1, Math.floor(deltaDailyPoints / 50)));
      onUnlockAchievement('ach-quiz-master');
    } else if (isCorrect && finalAwarded > 0) {
      onUnlockAchievement('ach-quiz-master');
    }

    const playedCount = nextAttempts.filter(
      (a) => a.questionsAnswered > 0 || a.earnedPoints > 0
    ).length;

    if (auth.currentUser?.emailVerified) {
      syncPuzzleAttemptToCloud(updatedAttempt, Math.max(1, playedCount)).catch((err) => {
        console.error('Failed to sync puzzle attempt to cloud:', err);
      });
    } else {
      recordGuestPuzzleAttemptSnapshot(updatedAttempt, getOrCreateGuestSessionToken()).catch(
        (err) => {
          console.error('Failed to sync guest puzzle attempt:', err);
        }
      );
    }

    syncStudentScoreSummary({
      displayName: user.name || updatedAttempt.studentName,
      grade: user.grade || updatedAttempt.studentGrade,
      totalScore: nextTotalScore,
      attempts: nextAttempts,
    }).catch((err) => {
      console.error('Failed to sync per-name student summary:', err);
    });
  };

  const handleStartNewAccessSession = () => {
    if (activeAttempt.questionsAnswered > 0 || activeAttempt.earnedPoints > 0) {
      if (auth.currentUser?.emailVerified) {
        syncPuzzleAttemptToCloud(activeAttempt, attempts.length).catch(() => {});
      } else {
        recordGuestPuzzleAttemptSnapshot(activeAttempt, getOrCreateGuestSessionToken()).catch(
          () => {}
        );
      }
      syncStudentScoreSummary({
        displayName: user.name || activeAttempt.studentName,
        grade: user.grade || activeAttempt.studentGrade,
        totalScore: user.totalScore,
        attempts,
      }).catch(() => {});
    }
    clearActivePuzzleSessionId();
    const maxAccessNum = attempts.reduce((max, item) => Math.max(max, item.accessNumber || 0), 0);
    const fresh = createFreshAttempt(maxAccessNum + 1, user, totalPoolCount, selectedLevelId);
    const updatedList = [fresh, ...attempts];
    savePuzzleAttempts(updatedList);
    saveStudentArchive(user, updatedList);
    setActivePuzzleSessionId(fresh.id);
    setAttempts(updatedList);
    setActiveAttemptId(fresh.id);
    onAttemptsUpdated?.(updatedList);
    setCurrentQuestionIndex(0);
    shuffleTiles();
  };

  const existingAnswerForCurrent = activeAttempt.answersByQuestionId[activeQuizQuestion.id] || null;
  const canAnswerCurrent = isQuestionAccessible(currentQuestionIndex);
  const progressPercent =
    totalPoolCount > 0 ? Math.min(100, Math.round((activeAttempt.questionsAnswered / totalPoolCount) * 100)) : 0;

  return (
    <div className="space-y-5">
      {/* Compact Teen-Friendly Level Selection Deck */}
      <div className="bg-[#FFFDF9]/95 dark:bg-slate-900/95 rounded-3xl p-4 sm:p-5 border border-amber-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3.5 mb-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 p-1 rounded-2xl border-2 border-orange-400 dark:border-slate-700 bg-orange-200 shadow-xs shrink-0">
              <div className="w-full h-full rounded-xl overflow-hidden">
                <img
                  src={cardPuzzleImg}
                  alt="Logo Permainan Puzzle Gigi"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="min-w-0">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                01. Tantangan Puzzle &amp; 23 Soal Kuis
              </span>
              <h2 className="font-display text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight">
                Pilih Level Puzzle Remaja (3x3 → 5x5)
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-xs font-extrabold text-amber-900 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/50 px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-800 tabular-nums">
              Akses #{activeAttempt.accessNumber} · {attempts.length}x Main
            </span>
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 bg-stone-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700 tabular-nums">
              Cocok: <span className="font-mono text-emerald-700 dark:text-emerald-400">{completedCount}</span>/{totalTiles}
            </span>
            <button
              type="button"
              onClick={() => setGuideModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              title="Buka Panduan Cara Memainkan Puzzle, Langkah-Langkah & Ketentuan Kuis"
            >
              <Info className="w-4 h-4" />
              <span>Panduan</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {PUZZLE_LEVELS.map((level) => {
            const isSelected = selectedLevelId === level.id;
            const qInLevel = levelBuckets[level.id] || [];
            const answeredInLevel = qInLevel.filter(
              (q) => Boolean(activeAttempt.answersByQuestionId[q.id])
            ).length;
            const tierLabel =
              level.id === 1 ? 'Termudah' : level.id === 2 ? 'Menengah' : 'Tersulit';
            const levelPoints = getLevelQuizPoints(level.id);

            const selectedStyle =
              level.id === 1
                ? 'border-amber-500 bg-amber-200 dark:bg-amber-300 shadow-xs ring-2 ring-amber-400/50'
                : level.id === 2
                ? 'border-emerald-500 bg-emerald-200 dark:bg-emerald-300 shadow-xs ring-2 ring-emerald-400/50'
                : 'border-violet-500 bg-violet-200 dark:bg-violet-300 shadow-xs ring-2 ring-violet-400/50';

            const unselectedHover =
              level.id === 1
                ? 'border-amber-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/60 hover:bg-amber-100 hover:border-amber-400 active:bg-amber-200'
                : level.id === 2
                ? 'border-emerald-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/60 hover:bg-emerald-100 hover:border-emerald-400 active:bg-emerald-200'
                : 'border-violet-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/60 hover:bg-violet-100 hover:border-violet-400 active:bg-violet-200';

            return (
              <button
                key={level.id}
                type="button"
                onClick={() => handleSelectLevel(level.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all relative overflow-hidden group flex items-center gap-3 cursor-pointer ${
                  isSelected ? selectedStyle : unselectedHover
                }`}
              >
                <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-slate-300 dark:border-slate-700 shadow-2xs">
                  <img
                    src={level.imageSrc}
                    alt={level.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span
                      className={`text-sm font-extrabold truncate ${
                        isSelected
                          ? 'text-slate-950'
                          : 'text-slate-900 dark:text-white group-hover:text-slate-950'
                      }`}
                    >
                      {level.levelName}
                    </span>
                    <span
                      className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md border shrink-0 font-mono tabular-nums ${
                        isSelected
                          ? 'bg-white/85 text-slate-950 border-slate-900/20'
                          : 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-200/70 dark:border-amber-800/60'
                      }`}
                    >
                      +{levelPoints} Pts/soal
                    </span>
                  </div>
                  <p
                    className={`text-xs font-semibold line-clamp-1 ${
                      isSelected
                        ? 'text-slate-900'
                        : 'text-slate-600 dark:text-slate-300 group-hover:text-slate-900'
                    }`}
                  >
                    {level.title}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-[11px] font-extrabold">
                    <span
                      className={
                        isSelected
                          ? 'text-slate-950'
                          : 'text-emerald-700 dark:text-emerald-400 group-hover:text-slate-950'
                      }
                    >
                      {tierLabel}
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        isSelected
                          ? 'text-slate-950'
                          : answeredInLevel >= qInLevel.length && qInLevel.length > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-700 dark:text-slate-300 group-hover:text-slate-950'
                      }`}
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

      {/* Main Split-Screen Puzzle Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Zone: Interactive Puzzle Board */}
        <div className="lg:col-span-7 bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-amber-200/90 dark:border-slate-800 shadow-xs flex flex-col items-center">
          {/* Top Action Bar */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-amber-100 dark:border-slate-800 mb-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
              <span className="flex items-center gap-1.5 bg-stone-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700">
                <Timer className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="font-mono tabular-nums">{formatTime(seconds)}</span>
              </span>
              <span className="flex items-center gap-1.5 bg-stone-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-slate-700">
                <Footprints className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span className="font-mono tabular-nums">{moves} Tukar</span>
              </span>
            </div>

            {/* Cognitive Assistance Controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowNumbers(!showNumbers)}
                title="Tampilkan nomor urutan keping"
                className={`px-2.5 py-1.5 text-xs rounded-xl border flex items-center gap-1 transition-all cursor-pointer ${
                  showNumbers
                    ? 'border-amber-500 bg-amber-200 text-slate-950 dark:bg-amber-300 dark:text-slate-950 font-extrabold shadow-2xs'
                    : 'border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-amber-100 hover:text-slate-950 active:bg-amber-200 font-semibold'
                }`}
              >
                <Hash className="w-3.5 h-3.5" />
                <span>Angka</span>
              </button>

              <button
                type="button"
                onClick={() => setShowOriginalPreview(!showOriginalPreview)}
                title="Lihat contoh gambar asli"
                className={`px-2.5 py-1.5 text-xs rounded-xl border flex items-center gap-1 transition-all cursor-pointer ${
                  showOriginalPreview
                    ? 'border-emerald-500 bg-emerald-200 text-slate-950 dark:bg-emerald-300 dark:text-slate-950 font-extrabold shadow-2xs'
                    : 'border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-emerald-100 hover:text-slate-950 active:bg-emerald-200 font-semibold'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Contoh</span>
              </button>

              <button
                type="button"
                onClick={shuffleTiles}
                className="px-2.5 py-1.5 text-xs rounded-xl border border-stone-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-violet-100 hover:text-slate-950 hover:border-violet-400 active:bg-violet-200 active:text-slate-950 flex items-center gap-1 font-bold transition-all cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Acak Lagi</span>
              </button>
            </div>
          </div>

          {/* Interactive Puzzle Grid with Locked Tiles & Micro-Interactions */}
          <div className="relative w-full max-w-[440px] aspect-square rounded-2xl overflow-hidden bg-stone-200 dark:bg-slate-800 border-4 border-emerald-500/80 dark:border-emerald-700 shadow-md">
            {showOriginalPreview ? (
              <div className="relative w-full h-full">
                <img
                  src={currentLevel.imageSrc}
                  alt={currentLevel.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4">
                  <div className="bg-[#FFFDF9]/95 dark:bg-slate-900/95 p-4 rounded-2xl text-center shadow-2xl border border-emerald-400 max-w-xs space-y-2">
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Referensi Gambar Utuh
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      Hafalkan letak detailnya lalu kembali menyusun kepingan!
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowOriginalPreview(false)}
                      className="py-1.5 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      Lanjut Susun Puzzle
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="grid w-full h-full gap-1 p-1 bg-slate-300 dark:bg-slate-800"
                style={{
                  gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
                }}
              >
                {tiles.map((tileOrigIndex, currentPositionIndex) => {
                  const isSelected = selectedTileIndex === currentPositionIndex;
                  const isCorrectPos = tileOrigIndex === currentPositionIndex;
                  const isJustMatched = justMatchedIndices.includes(currentPositionIndex);

                  const origRow = Math.floor(tileOrigIndex / gridSize);
                  const origCol = tileOrigIndex % gridSize;
                  const bgX = (origCol / (gridSize - 1)) * 100;
                  const bgY = (origRow / (gridSize - 1)) * 100;

                  return (
                    <button
                      key={currentPositionIndex}
                      type="button"
                      disabled={isSolved || isCorrectPos}
                      onClick={() => handleTileClick(currentPositionIndex)}
                      title={
                        isCorrectPos
                          ? 'Keping sudah tepat & terkunci aman'
                          : 'Klik untuk memilih / menukar posisi keping'
                      }
                      className={`relative w-full h-full rounded-lg sm:rounded-xl overflow-hidden transition-all duration-150 focus:outline-hidden select-none shadow-2xs ${
                        isSelected
                          ? 'ring-4 ring-amber-400 scale-[1.03] z-10 shadow-xl brightness-110 cursor-pointer'
                          : isJustMatched
                          ? 'animate-tile-lock border-2 border-emerald-400 ring-4 ring-emerald-400/70 shadow-[0_0_20px_rgba(16,185,129,0.75)] brightness-110 z-10 cursor-default'
                          : isCorrectPos
                          ? 'border-2 border-emerald-500 ring-1 ring-emerald-400/40 shadow-xs cursor-default'
                          : 'border border-white/70 hover:brightness-105 active:scale-95 cursor-pointer'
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
                              : 'bg-slate-900/70 text-white'
                          }`}
                        >
                          {tileOrigIndex + 1}
                        </div>
                      )}

                      {isCorrectPos && (
                        <div className="absolute bottom-1 right-1 bg-emerald-600/95 text-white px-1 py-0.5 rounded-md shadow-xs flex items-center gap-0.5">
                          <Lock className="w-2.5 h-2.5" />
                          <CheckCircle2 className="w-3 h-3" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Solved Overlay */}
            {isSolved && (
              <div className="absolute inset-0 bg-slate-900/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white animate-in zoom-in-95 duration-300">
                <div className="w-20 h-20 rounded-3xl overflow-hidden border-2 border-emerald-400 mb-3 shadow-xl shadow-emerald-500/30 bg-white">
                  <img
                    src={teenMascotImg}
                    alt="Pelajar Remaja Juara GigiSehat"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <h4 className="font-display text-2xl font-black text-white">
                  Mantap! Puzzle Selesai!
                </h4>
                <p className="text-xs sm:text-sm text-amber-100 mt-1 max-w-xs">
                  {currentLevel.levelName} selesai dalam{' '}
                  <span className="font-bold text-amber-300 font-mono tabular-nums">{formatTime(seconds)}</span>{' '}
                  dengan <span className="font-bold text-amber-300 font-mono tabular-nums">{moves} tukar</span>!
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEduPopupOpen(true)}
                    className="py-3 px-5 bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 text-slate-950 font-extrabold text-sm rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-slate-950" />
                    <span>Baca Info Edukasi Gambar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizModalOpen(true)}
                    className="py-3 px-5 bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-500 hover:to-lime-500 text-white font-extrabold text-sm rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Lanjut ke Kuis ({levelQuestions.length} Soal)</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 text-center max-w-[440px]">
            Tap 2 keping untuk bertukar posisi. Keping tepat bertanda{' '}
            <span className="font-bold text-emerald-600 dark:text-emerald-400">hijau + gembok</span>{' '}
            otomatis terkunci &amp; membuka soal kuis!
          </p>
        </div>

        {/* Right Zone: Streamlined Zero-Scroll Panel (Progress + Active Reward-Gated Quiz) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Card 1: Compact Progress Scorecard & Access History */}
          <div className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-amber-200/90 dark:border-slate-800 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-12 h-12 p-0.5 rounded-full border-2 border-emerald-400 bg-emerald-200 shrink-0 shadow-xs">
                  <div className="w-full h-full rounded-full overflow-hidden">
                    <img
                      src={quizLogoImg}
                      alt="Logo Penilaian Kuis Gigi"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-[1.16]"
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                    02. Statistik Progres
                  </span>
                  <h3 className="font-display text-base font-black text-slate-900 dark:text-white leading-tight truncate">
                    Akses Ke-#{activeAttempt.accessNumber}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartNewAccessSession}
                className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-200 border border-amber-300 dark:border-slate-700 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                title="Simpan nilai saat ini dan mulai akses ulang dari 0/23 soal"
              >
                <RefreshCw className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Akses Baru</span>
              </button>
            </div>

            {/* Progress Bar X / 23 */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="text-slate-700 dark:text-slate-300">
                  Progres Kuis:{' '}
                  <span className="text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                    {activeAttempt.questionsAnswered} / {totalPoolCount}
                  </span>
                </span>
                <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {progressPercent}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-emerald-500 to-lime-500 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* 3 Compact Metrics */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 block">
                  Benar / Salah
                </span>
                <span className="text-xs font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {activeAttempt.correctAnswers}
                  </span>{' '}
                  /{' '}
                  <span className="text-rose-500">
                    {Math.max(0, activeAttempt.questionsAnswered - activeAttempt.correctAnswers)}
                  </span>
                </span>
              </div>
              <div className="p-2 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                <span className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 block">
                  Skor Akhir
                </span>
                <span className="text-sm font-black text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                  {activeAttempt.finalScorePercent}
                  <span className="text-[10px] font-normal">/100</span>
                </span>
              </div>
              <div className="p-2 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 block">
                  Poin Soal
                </span>
                <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                  +{activeAttempt.earnedPoints}
                </span>
              </div>
            </div>

            {/* Daily Fairness Notice */}
            <div className="px-3 py-2 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-[11px] font-semibold text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
              <span>Rekap Juara 1–3: 1x nilai tertinggi/hari</span>
              <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                {dailyAgg.countedDaysCount} Hari ({dailyAgg.totalPoints} Pts)
              </span>
            </div>

            {/* Compact History Toggle */}
            <button
              type="button"
              onClick={() => setShowHistoryPanel(!showHistoryPanel)}
              className="w-full py-1.5 px-3 rounded-xl bg-stone-50 hover:bg-amber-50 dark:bg-slate-800/70 dark:hover:bg-slate-800 border border-stone-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>Riwayat Poin ({attempts.length}x Sesi · {user.name.split(' ')[0]})</span>
              </span>
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                {showHistoryPanel ? 'Tutup' : 'Detail'}
              </span>
            </button>

            {showHistoryPanel && (
              <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1">
                {attempts.map((att) => {
                  const isPlayed = att.questionsAnswered > 0 || att.earnedPoints > 0;
                  const isDailyWinner = isPlayed && dailyAgg.winnerIds.has(att.id);
                  return (
                    <div
                      key={att.id}
                      className={`p-2 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
                        att.id === activeAttempt.id
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700'
                          : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            Akses #{att.accessNumber}{' '}
                            {att.id === activeAttempt.id && (
                              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                                (Aktif)
                              </span>
                            )}
                          </span>
                          {isPlayed && (
                            <span
                              className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border ${
                                isDailyWinner
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-stone-100 text-slate-500 border-stone-200 dark:bg-slate-800 dark:text-slate-400'
                              }`}
                            >
                              {isDailyWinner ? '✓ Tertinggi Hari Ini' : 'Cadangan Hari Sama'}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400">
                          {formatAttemptDate(att.updatedAt)} · {att.questionsAnswered}/{att.totalQuestions} soal
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-black text-emerald-600 dark:text-emerald-400 font-mono tabular-nums block">
                          +{att.earnedPoints} Pts
                        </span>
                        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                          Nilai: {att.finalScorePercent}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 2: Reward-Gated Active Quiz Box */}
          <div className="bg-gradient-to-br from-emerald-50/80 via-[#FFFDF9] to-lime-50/70 dark:from-slate-900 dark:to-slate-900 p-4 sm:p-5 rounded-3xl border border-emerald-200/90 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 p-0.5 rounded-full border-2 border-amber-400 dark:border-slate-700 bg-amber-200 shrink-0 shadow-2xs">
                  <div className="w-full h-full rounded-full overflow-hidden">
                    <img
                      src={quizLogoImg}
                      alt="Ikon Soal Level Puzzle"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-[1.16]"
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                    03. Kotak Soal Aktif
                  </span>
                  <h3 className="font-display text-sm sm:text-base font-black text-slate-900 dark:text-white leading-tight truncate">
                    {currentLevel.levelName}
                  </h3>
                </div>
              </div>
              <span className="text-xs font-extrabold text-amber-900 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-800 shrink-0 font-mono tabular-nums">
                +{activeQuestionReward} Pts
              </span>
            </div>

            {/* Unlock Status Strip */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-[11px]">
              <span className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
                {unlockedQuestionsCount > 0 ? (
                  <Unlock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
                <span>
                  Terbuka:{' '}
                  <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {unlockedQuestionsCount}/{levelQuestions.length}
                  </span>{' '}
                  Soal
                </span>
              </span>
              <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Baris: {completedRowsCount}/{gridSize}
              </span>
            </div>

            {/* Fresh Unlock Notification Banner */}
            {unlockNotice && (
              <div className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 shadow-sm animate-in fade-in">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{unlockNotice}</span>
              </div>
            )}

            {/* Numbered Question Selector Strip with Lock States */}
            <div className="flex flex-wrap gap-1.5">
              {levelQuestions.map((q, idx) => {
                const ans = activeAttempt.answersByQuestionId[q.id];
                const isActive = idx === currentQuestionIndex;
                const accessible = isQuestionAccessible(idx);

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentQuestionIndex(idx)}
                    className={`w-8 h-8 rounded-lg text-xs font-extrabold font-mono transition-all cursor-pointer border flex items-center justify-center gap-0.5 ${
                      isActive
                        ? accessible
                          ? 'bg-amber-300 text-slate-950 border-amber-500 shadow-xs scale-105'
                          : 'bg-slate-300 text-slate-950 border-slate-500 shadow-xs scale-105'
                        : ans
                        ? ans.isCorrect
                          ? 'bg-emerald-200 text-slate-950 border-emerald-500 dark:bg-emerald-300 dark:text-slate-950'
                          : 'bg-rose-200 text-slate-950 border-rose-500 dark:bg-rose-300 dark:text-slate-950'
                        : accessible
                        ? 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-emerald-400 hover:bg-emerald-200 hover:text-slate-950 active:bg-amber-200'
                        : 'bg-slate-100 dark:bg-slate-800/70 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700'
                    }`}
                    title={
                      accessible
                        ? `Soal ${idx + 1} (Terbuka)`
                        : `Soal ${idx + 1} (Terkunci — susun puzzle untuk membuka)`
                    }
                  >
                    {accessible ? idx + 1 : <Lock className="w-3 h-3" />}
                  </button>
                );
              })}
            </div>

            {/* Active Question Preview / Locked Hint */}
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
              {canAnswerCurrent ? (
                <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed line-clamp-3">
                  &ldquo;{activeQuizQuestion.question}&rdquo;
                </p>
              ) : (
                <div className="flex items-start gap-2.5 text-slate-600 dark:text-slate-300">
                  <Lock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      Soal {currentQuestionIndex + 1} Masih Terkunci
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {nextUnlockHint}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Reward-Gated Action Button */}
            <button
              type="button"
              disabled={!canAnswerCurrent}
              onClick={() => setQuizModalOpen(true)}
              className={`w-full py-3 px-4 text-xs sm:text-sm font-extrabold rounded-xl transition-all flex items-center justify-center gap-2 ${
                canAnswerCurrent
                  ? 'text-white bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 shadow-xs cursor-pointer'
                  : 'bg-stone-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-stone-300 dark:border-slate-700 cursor-not-allowed'
              }`}
            >
              {canAnswerCurrent ? (
                <>
                  <span>
                    {existingAnswerForCurrent
                      ? `Lihat Pembahasan Soal ${currentQuestionIndex + 1}`
                      : `Jawab Soal ${currentQuestionIndex + 1}`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Susun Puzzle untuk Membuka Soal</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Modal Panduan & Ketentuan 23 Soal (Cognitive Load Reduction) */}
      {guideModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setGuideModalOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl border border-amber-300 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-orange-100 via-rose-50 to-emerald-100 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-orange-200 dark:border-slate-700 text-slate-950 dark:text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 p-1 rounded-xl border-2 border-orange-400 dark:border-slate-600 bg-orange-200 shrink-0">
                  <div className="w-full h-full rounded-lg overflow-hidden">
                    <img
                      src={brandLogoImg}
                      alt="Logo GigiSehat"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-[1.14]"
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                    Panduan Bermain Media Edukasi
                  </span>
                  <h3 className="font-display text-lg font-black leading-tight text-slate-950 dark:text-white">
                    Cara Memainkan Puzzle &amp; Langkah-Langkahnya
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/15 text-slate-700 dark:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 overflow-y-auto text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              {/* Langkah-langkah Memainkan Media Puzzle */}
              <div className="p-4 rounded-2xl bg-sky-50/80 dark:bg-slate-800/80 border border-sky-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-2 font-extrabold text-slate-950 dark:text-white">
                  <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span>Langkah-Langkah Memainkan Media Puzzle</span>
                </div>
                <ol className="space-y-2.5 text-xs leading-relaxed">
                  {[
                    {
                      title: 'Pilih Level Puzzle (3x3 → 5x5)',
                      desc: 'Mulai dari Level 1 (3x3 Termudah), lalu lanjut ke Level 2 (4x4 Menengah) dan Level 3 (5x5 Tersulit) agar seluruh 23 soal dapat dikerjakan.',
                    },
                    {
                      title: 'Aktifkan Tombol Bantuan Jika Perlu',
                      desc: 'Gunakan tombol Angka untuk melihat nomor urutan keping, Contoh untuk mengintip gambar utuh, atau Acak Lagi untuk mengulang posisi acak.',
                    },
                    {
                      title: 'Ketuk 2 Keping untuk Bertukar Posisi',
                      desc: 'Tap keping pertama yang ingin dipindah hingga menyala kuning, lalu tap keping kedua untuk menukar posisinya.',
                    },
                    {
                      title: 'Keping Tepat Otomatis Terkunci Hijau',
                      desc: 'Saat keping masuk ke koordinat yang benar, keping akan berkilau hijau dengan ikon gembok dan tidak bisa tertukar kembali.',
                    },
                    {
                      title: 'Jawab Soal Kuis yang Terbuka Bertahap',
                      desc: 'Setiap beberapa keping cocok atau 1 baris penuh tuntas, soal di kotak sebelah kanan otomatis terbuka. Klik tombol Jawab Soal untuk menjawab.',
                    },
                    {
                      title: 'Baca Info Edukasi Setelah Puzzle Selesai',
                      desc: 'Begitu seluruh keping tersusun sempurna, baca ringkasan materi pada pop-up edukasi gambar puzzle lalu klik Lanjut ke Kuis.',
                    },
                    {
                      title: 'Rekap Nilai & Tombol Akses Baru',
                      desc: 'Poinmu otomatis tersimpan di Riwayat Poin. Jika ingin mencoba lagi, klik Akses Baru (perhitungan Juara 1–3 mengambil 1x nilai tertinggi per hari).',
                    },
                  ].map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-sky-100 dark:border-slate-700"
                    >
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-mono font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div>
                        <strong className="text-slate-900 dark:text-white block">
                          {step.title}
                        </strong>
                        <span className="text-slate-600 dark:text-slate-300">{step.desc}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Tips Menyusun */}
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-slate-800/70 border border-amber-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white">
                  <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Tips Mudah Menyusun Puzzle</span>
                </div>
                <ul className="space-y-1.5 pl-4 list-disc text-xs leading-relaxed">
                  <li>
                    Fokus pada bagian mencolok terlebih dahulu (seperti wajah, perisai enamel, atau sikat gigi) dan aktifkan tombol <strong>Angka</strong> jika butuh bantuan urutan.
                  </li>
                  <li>
                    Setiap keping yang masuk ke posisi koordinat yang tepat akan berkilau hijau dan <strong>otomatis terkunci</strong> agar tidak tertukar kembali.
                  </li>
                </ul>
              </div>

              {/* Mekanisme Reward-Gating */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
                <div className="flex items-center gap-2 font-extrabold text-emerald-900 dark:text-emerald-200">
                  <Unlock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Sistem Buka Kunci Soal Bertahap</span>
                </div>
                <p className="text-xs leading-relaxed text-emerald-900/90 dark:text-emerald-200/90">
                  Tombol <strong>Jawab Soal</strong> terkunci di awal permainan. Setiap kali kamu mencocokkan beberapa keping atau menuntaskan 1 baris penuh, <strong>1–2 soal kuis baru terbuka berurutan</strong> hingga seluruh soal terbuka saat puzzle selesai!
                </p>
              </div>

              {/* Ketentuan 23 Soal */}
              <div className="p-4 rounded-2xl bg-violet-50/80 dark:bg-slate-800/80 border border-violet-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white">
                  <Trophy className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                  <span>Ketentuan {totalPoolCount} Soal Kuis Bertingkat</span>
                </div>
                <p className="text-xs leading-relaxed">
                  Tersedia total <strong>{totalPoolCount} soal berbeda</strong> yang dikelompokkan dari termudah hingga tersulit sesuai level puzzle:
                </p>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700">
                    <span>
                      <strong>Level 1 (3x3 Termudah):</strong> {levelBuckets[1]?.length || 7} soal dasar kebersihan gigi
                    </span>
                    <span className="font-mono font-extrabold text-amber-600 dark:text-amber-400 shrink-0">
                      +{LEVEL_QUIZ_POINTS[1]} Pts/soal
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700">
                    <span>
                      <strong>Level 2 (4x4 Menengah):</strong> {levelBuckets[2]?.length || 8} soal kebiasaan &amp; alat sikat
                    </span>
                    <span className="font-mono font-extrabold text-amber-600 dark:text-amber-400 shrink-0">
                      +{LEVEL_QUIZ_POINTS[2]} Pts/soal
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-slate-700">
                    <span>
                      <strong>Level 3 (5x5 Tersulit):</strong> {levelBuckets[3]?.length || 8} soal plak, asam &amp; pencegahan
                    </span>
                    <span className="font-mono font-extrabold text-amber-600 dark:text-amber-400 shrink-0">
                      +{LEVEL_QUIZ_POINTS[3]} Pts/soal
                    </span>
                  </div>
                </div>
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  Semua jawaban dinilai otomatis dan hanya 1x sesi dengan nilai tertinggi per hari yang dihitung ke total poin &amp; klasemen Juara 1–3 agar kesempatan menang adil untuk semua siswa.
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-amber-100 dark:border-slate-800 bg-amber-50/50 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setGuideModalOpen(false)}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer"
              >
                Mengerti, Kembali ke Puzzle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Edukasi Singkat Gambar Puzzle (Tampil setelah puzzle selesai sebelum kuis) */}
      {eduPopupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setEduPopupOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl border-2 border-emerald-400 dark:border-emerald-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-emerald-100 via-lime-50 to-amber-100 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-emerald-200 dark:border-slate-700 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 p-1 rounded-xl border-2 border-emerald-500 bg-emerald-200 shrink-0">
                  <div className="w-full h-full rounded-lg overflow-hidden">
                    <img
                      src={cardPuzzleImg}
                      alt="Ikon Edukasi Puzzle"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 block">
                    Pesan Edukasi Gambar Puzzle · {currentLevel.levelName}
                  </span>
                  <h3 className="font-display text-base sm:text-lg font-black text-slate-950 dark:text-white leading-tight truncate">
                    {currentLevel.eduPopupTitle}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEduPopupOpen(false)}
                aria-label="Tutup pop-up edukasi"
                className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/15 text-slate-700 dark:text-white cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div className="flex flex-col sm:flex-row items-center gap-4 p-3.5 rounded-2xl bg-amber-50/70 dark:bg-slate-800/70 border border-amber-200 dark:border-slate-700">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border-2 border-emerald-400 shadow-sm shrink-0 bg-white">
                  <img
                    src={currentLevel.imageSrc}
                    alt={currentLevel.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] font-extrabold">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 font-mono tabular-nums">
                      Selesai: {formatTime(seconds)}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-mono tabular-nums">
                      {moves} Langkah Tukar
                    </span>
                  </div>
                  <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                    {currentLevel.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {currentLevel.eduPopupSummary}
                  </p>
                </div>
              </div>

              {/* Poin Materi dari Gambar Puzzle */}
              <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2.5">
                <span className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Poin Penting yang Perlu Kamu Ketahui:
                </span>
                <ul className="space-y-2">
                  {currentLevel.eduPopupKeyPoints.map((point, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Takeaway Ringkas */}
              <div className="p-3.5 rounded-2xl bg-violet-50/80 dark:bg-slate-800/80 border border-violet-200 dark:border-slate-700 flex items-start gap-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p className="font-semibold leading-relaxed">{currentLevel.eduPopupTakeaway}</p>
              </div>
            </div>

            {/* Footer CTA: Tutup & Lanjut ke Kuis */}
            <div className="px-5 py-4 border-t border-amber-100 dark:border-slate-800 bg-amber-50/60 dark:bg-slate-900 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEduPopupOpen(false)}
                className="py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setEduPopupOpen(false);
                  setQuizModalOpen(true);
                }}
                className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Lanjut ke Kuis ({levelQuestions.length} Soal)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post-Puzzle Quiz Modal with Reward-Gated Progression */}
      <PostPuzzleQuizModal
        isOpen={quizModalOpen}
        question={activeQuizQuestion}
        levelId={selectedLevelId}
        levelName={currentLevel.levelName}
        levelTitle={currentLevel.title}
        rewardPoints={activeQuestionReward}
        questionIndex={currentQuestionIndex}
        totalQuestions={levelQuestions.length}
        unlockedQuestionCount={unlockedQuestionsCount}
        nextUnlockHint={nextUnlockHint}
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
