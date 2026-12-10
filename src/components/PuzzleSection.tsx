import React, { useState, useEffect, useCallback } from 'react';
import { PuzzleLevelData, UserProfile, CustomQuizQuestion, PuzzleQuizQuestion } from '../types';
import { PUZZLE_LEVELS } from '../data/educationalContent';
import { RESEARCH_MULTIPLE_CHOICE_QUIZZES } from '../data/researchQuestionnaire';
import { sounds } from '../utils/soundEffects';
import { triggerVictoryShower } from '../utils/confetti';
import { PostPuzzleQuizModal } from './PostPuzzleQuizModal';
import {
  RotateCcw,
  Eye,
  Hash,
  Trophy,
  Timer,
  Footprints,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  Smile,
  ArrowRight,
  Sparkle,
} from 'lucide-react';

interface PuzzleSectionProps {
  user: UserProfile;
  customQuizzes?: CustomQuizQuestion[];
  isOperator?: boolean;
  onUpdateScore: (points: number, stars: number) => void;
  onUnlockAchievement: (badgeId: string) => void;
  onOpenMaterial?: (topic: string) => void;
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

  // Pool of questions: research questions + custom quizzes
  const allPuzzleQuizzes = customQuizzes.length > 0 ? customQuizzes : RESEARCH_MULTIPLE_CHOICE_QUIZZES;
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [activeQuizQuestion, setActiveQuizQuestion] = useState<PuzzleQuizQuestion>(
    allPuzzleQuizzes[0] || currentLevel.quizQuestion
  );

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
    let shuffled = [...original];

    // Simple Fisher-Yates shuffle with guarantee not already solved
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

  // When level changes, reshuffle and set matching research quiz question
  useEffect(() => {
    shuffleTiles();
    const matchedIndex = allPuzzleQuizzes.findIndex((q) => q.linkedLevelId === selectedLevelId);
    const initialIndex = matchedIndex >= 0 ? matchedIndex : 0;
    setCurrentQuestionIndex(initialIndex);
    setActiveQuizQuestion(allPuzzleQuizzes[initialIndex] || currentLevel.quizQuestion);
  }, [shuffleTiles, selectedLevelId, currentLevel, allPuzzleQuizzes]);

  const handleNextQuestion = () => {
    const nextIdx = (currentQuestionIndex + 1) % allPuzzleQuizzes.length;
    setCurrentQuestionIndex(nextIdx);
    setActiveQuizQuestion(allPuzzleQuizzes[nextIdx]);
  };

  // Timer interval
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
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
      // First tile selected
      setSelectedTileIndex(index);
      sounds.playMoveSound();
    } else if (selectedTileIndex === index) {
      // Deselect if clicked same tile
      setSelectedTileIndex(null);
    } else {
      // Swap tiles
      const nextTiles = [...tiles];
      const temp = nextTiles[selectedTileIndex];
      nextTiles[selectedTileIndex] = nextTiles[index];
      nextTiles[index] = temp;

      setTiles(nextTiles);
      setSelectedTileIndex(null);
      setMoves((m) => m + 1);
      sounds.playMoveSound();

      // Check win condition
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
        // Open quiz modal after a short delay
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

  const handleQuizAnswered = (points: number) => {
    onUpdateScore(points, Math.max(1, Math.floor(points / 50)));
    onUnlockAchievement('ach-quiz-master');
  };

  const completedCount = tiles.filter((v, i) => v === i).length;

  return (
    <div className="space-y-6">
      {/* Level Selection Pill Deck */}
      <div className="bg-white/90 dark:bg-slate-900/90 rounded-3xl p-5 border border-sky-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 bg-sky-100 dark:bg-sky-950/60 px-2.5 py-0.5 rounded-full">
              Pilihan Gambar Animasi Seru
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-1">
              <Smile className="w-5 h-5 text-sky-500" />
              Pilih Gambar Animasi yang Ingin Kamu Susun:
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gambar kartun lucu dan mudah dipahami, mulai dari 9, 16, hingga 25 keping!
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-sky-200 dark:border-slate-700">
              Keping Cocok: <span className="font-mono text-emerald-600 dark:text-emerald-400">{completedCount}</span> / {totalTiles}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {PUZZLE_LEVELS.map((level) => {
            const isSelected = selectedLevelId === level.id;
            return (
              <button
                key={level.id}
                onClick={() => setSelectedLevelId(level.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all relative overflow-hidden group flex items-center gap-3 ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 shadow-xs ring-2 ring-sky-400/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-sky-300 bg-white dark:bg-slate-800/60'
                }`}
              >
                <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-sky-200 shadow-2xs">
                  <img
                    src={level.imageSrc}
                    alt={level.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {level.levelName}
                    </span>
                    <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 px-1.5 py-0.2 rounded-md shrink-0">
                      +{level.rewardPoints} Pts
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                    {level.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Puzzle Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Interactive Animated Puzzle Board */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-sky-200 dark:border-slate-800 shadow-xs flex flex-col items-center">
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
                className={`px-2.5 py-1.5 text-xs rounded-xl border flex items-center gap-1 transition-all ${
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
                className={`px-2.5 py-1.5 text-xs rounded-xl border flex items-center gap-1 transition-all ${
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
                className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 font-bold transition-all"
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
                      onClick={() => setShowOriginalPreview(false)}
                      className="py-1.5 px-3 bg-sky-500 hover:bg-sky-600 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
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

                  // Calculate background position percentage for tile
                  const origRow = Math.floor(tileOrigIndex / gridSize);
                  const origCol = tileOrigIndex % gridSize;
                  const bgX = (origCol / (gridSize - 1)) * 100;
                  const bgY = (origRow / (gridSize - 1)) * 100;

                  return (
                    <button
                      key={currentPositionIndex}
                      type="button"
                      onClick={() => handleTileClick(currentPositionIndex)}
                      className={`relative w-full h-full rounded-lg sm:rounded-xl overflow-hidden transition-all duration-150 focus:outline-hidden select-none active:scale-95 shadow-2xs ${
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
                      {/* Number badge */}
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

                      {/* Checkmark when in right slot */}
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
              <div className="absolute inset-0 bg-slate-900/65 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white animate-in zoom-in-95 duration-300">
                <div className="w-16 h-16 rounded-3xl bg-amber-400 text-slate-900 flex items-center justify-center mb-3 shadow-xl shadow-amber-400/40">
                  <Trophy className="w-9 h-9" />
                </div>
                <h4 className="text-xl font-black text-white">Hore! Puzzle Selesai! 🎉</h4>
                <p className="text-xs text-sky-100 mt-1 max-w-xs">
                  Kamu berhasil menyusun gambar kartun ini dalam waktu <span className="font-bold text-amber-300">{formatTime(seconds)}</span> dengan <span className="font-bold text-amber-300">{moves} kali tukar</span>!
                </p>
                <button
                  type="button"
                  onClick={() => setQuizModalOpen(true)}
                  className="mt-4 py-3 px-6 bg-sky-500 hover:bg-sky-400 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-sky-500/40 transition-all flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  Jawab Kuis untuk Ambil Hadiah Poin!
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 p-3 rounded-2xl bg-sky-50 dark:bg-slate-800/60 border border-sky-200 dark:border-slate-700 w-full max-w-[460px] text-center">
            <p className="text-xs text-slate-700 dark:text-slate-300">
              💡 <strong>Cara Main Mudah:</strong> Klik keping gambar pertama yang ingin kamu pindahkan, lalu klik keping kedua untuk saling menukar posisi. Ulangi sampai semua keping rapi!
            </p>
          </div>
        </div>

        {/* Right Zone: Cartoon Story & Post-Puzzle Quiz Info */}
        <div className="lg:col-span-4 space-y-4">
          {/* Level Info Card with Easy Indonesian */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-sky-200 dark:border-slate-800 shadow-xs space-y-3">
            <span className="text-[10px] font-bold tracking-wider uppercase text-sky-600 dark:text-sky-400 block">
              Cerita Animasi Level Ini
            </span>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              {currentLevel.title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {currentLevel.description}
            </p>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Hadiah Poin:</span>
              <span className="font-bold text-amber-500 flex items-center gap-1 text-sm">
                <Sparkles className="w-4 h-4 fill-amber-400" />
                +{currentLevel.rewardPoints} Poin
              </span>
            </div>
          </div>

          {/* Quiz Preview Card */}
          <div className="bg-gradient-to-br from-sky-50 to-blue-50 dark:from-slate-800/60 dark:to-slate-800 p-5 rounded-3xl border border-sky-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300 font-bold text-xs">
              <HelpCircle className="w-4 h-4 text-sky-500" />
              Tantangan Kuis Berhadiah:
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Begitu puzzle selesai disusun, kamu akan diajak menjawab kuis seru tentang kebersihan gigi:
            </p>

            {customQuizzes.length > 0 && (
              <div className="pt-1">
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  Pilih Sumber Soal Kuis:
                </label>
                <select
                  value={activeQuizQuestion.id}
                  onChange={(e) => {
                    const foundCustom = customQuizzes.find((q) => q.id === e.target.value);
                    if (foundCustom) {
                      setActiveQuizQuestion(foundCustom);
                    } else {
                      setActiveQuizQuestion(currentLevel.quizQuestion);
                    }
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-sky-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value={currentLevel.quizQuestion.id}>
                    ⭐ Soal Standar: {currentLevel.levelName}
                  </option>
                  {customQuizzes.map((cq) => (
                    <option key={cq.id} value={cq.id}>
                      ✏️ Buatan {cq.author}: {cq.question.substring(0, 35)}...
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-700">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 italic">
                "{activeQuizQuestion.question}"
              </p>
            </div>

            <button
              type="button"
              onClick={() => setQuizModalOpen(true)}
              className="w-full py-2.5 px-3 text-xs font-bold text-sky-700 dark:text-sky-300 bg-white dark:bg-slate-900 rounded-xl border border-sky-300 dark:border-slate-700 hover:bg-sky-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
            >
              <span>Buka Soal Kuis</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Quick Tip Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-sky-200 dark:border-slate-800 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0 bg-sky-100 border border-sky-200">
              <img
                src={currentLevel.imageSrc}
                alt="Mini Preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="text-xs">
              <p className="font-bold text-slate-900 dark:text-white">
                Tips Mudah Menyusun:
              </p>
              <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-tight mt-0.5">
                Cari kepingan yang ada gambar wajah atau sikat gigi terlebih dahulu agar lebih cepat jadi!
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Post-Puzzle Quiz Modal with 20 Research Questions */}
      <PostPuzzleQuizModal
        isOpen={quizModalOpen}
        question={activeQuizQuestion}
        levelTitle={currentLevel.title}
        rewardPoints={currentLevel.rewardPoints}
        questionIndex={currentQuestionIndex}
        totalQuestions={allPuzzleQuizzes.length}
        isOperator={isOperator}
        onNextQuestion={handleNextQuestion}
        onAnswerCorrect={handleQuizAnswered}
        onOpenMaterial={onOpenMaterial}
        onClose={() => setQuizModalOpen(false)}
      />
    </div>
  );
};
