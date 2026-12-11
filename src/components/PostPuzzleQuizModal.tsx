import React, { useState, useEffect, useRef } from 'react';
import { PuzzleQuizQuestion, PuzzleQuizAnswerRecord } from '../types';
import {
  Award,
  CheckCircle2,
  HelpCircle,
  Sparkles,
  X,
  ArrowRight,
  Volume2,
  Square,
  Mic,
  BookOpen,
  ExternalLink,
  Trophy,
  BarChart3,
  Lock,
} from 'lucide-react';
import { sounds, TextToSpeechReader } from '../utils/soundEffects';
import quizLogoImg from '../assets/images/icon_dental_quiz_coral_1796963848094.jpg';
import teenMascotImg from '../assets/images/teen_mascot_smile_flat_1796962674715.jpg';

interface PostPuzzleQuizModalProps {
  isOpen: boolean;
  question: PuzzleQuizQuestion;
  levelId: number;
  levelName: string;
  levelTitle: string;
  rewardPoints: number;
  questionIndex?: number;
  totalQuestions?: number;
  unlockedQuestionCount?: number;
  nextUnlockHint?: string;
  answeredInAttemptCount?: number;
  totalPoolCount?: number;
  correctInAttemptCount?: number;
  earnedQuizPointsTotal?: number;
  existingAnswer?: PuzzleQuizAnswerRecord | null;
  isOperator?: boolean;
  onNextQuestion?: () => void;
  onRecordAnswer: (selectedIndex: number, isCorrect: boolean, pointsAwarded: number) => void;
  onOpenMaterial?: (topic: string) => void;
  onClose: () => void;
}

export const PostPuzzleQuizModal: React.FC<PostPuzzleQuizModalProps> = ({
  isOpen,
  question,
  levelId,
  levelName,
  levelTitle,
  rewardPoints,
  questionIndex = 0,
  totalQuestions = 1,
  unlockedQuestionCount,
  nextUnlockHint,
  answeredInAttemptCount = 0,
  totalPoolCount = 23,
  correctInAttemptCount = 0,
  earnedQuizPointsTotal = 0,
  existingAnswer = null,
  isOperator = false,
  onNextQuestion,
  onRecordAnswer,
  onOpenMaterial,
  onClose,
}) => {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showSummaryCard, setShowSummaryCard] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    TextToSpeechReader.stop();
    setIsPlayingAudio(false);
  };

  useEffect(() => {
    stopAudio();
    setShowHint(false);
    setShowSummaryCard(false);
    if (existingAnswer) {
      setSelectedOption(existingAnswer.selectedIndex);
      setIsCorrect(existingAnswer.isCorrect);
      setIsAnswered(true);
    } else {
      setSelectedOption(null);
      setIsAnswered(false);
      setIsCorrect(false);
    }
    return () => {
      stopAudio();
    };
  }, [question, isOpen, existingAnswer]);

  const handlePlayNarration = () => {
    if (isPlayingAudio) {
      stopAudio();
      return;
    }

    if (question.audioNarrationUrl) {
      try {
        const audio = new Audio(question.audioNarrationUrl);
        audioRef.current = audio;
        setIsPlayingAudio(true);
        audio.onended = () => {
          setIsPlayingAudio(false);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setIsPlayingAudio(false);
          audioRef.current = null;
          TextToSpeechReader.speak(`${question.question}. Pilihan: ${question.options.join(', ')}`, () => {
            setIsPlayingAudio(false);
          });
        };
        audio.play().catch(() => {
          setIsPlayingAudio(false);
          TextToSpeechReader.speak(`${question.question}. Pilihan: ${question.options.join(', ')}`, () => {
            setIsPlayingAudio(false);
          });
        });
      } catch {
        setIsPlayingAudio(false);
      }
    } else {
      setIsPlayingAudio(true);
      const textToSpeak = `${question.question}. Pilihan: ${question.options.join(', ')}`;
      TextToSpeechReader.speak(textToSpeak, () => {
        setIsPlayingAudio(false);
      });
    }
  };

  if (!isOpen) return null;

  const difficultyLabel =
    levelId === 1 ? 'Tingkat Mudah' : levelId === 2 ? 'Tingkat Menengah' : 'Tingkat Tersulit';

  const handleSelectOption = (index: number) => {
    if (isAnswered) return;
    setSelectedOption(index);
    const correct = index === question.correctIndex;
    setIsCorrect(correct);
    setIsAnswered(true);

    if (correct) {
      sounds.playCorrectSound();
      onRecordAnswer(index, true, rewardPoints);
    } else {
      sounds.playWrongSound();
      onRecordAnswer(index, false, 0);
    }
  };

  const wrongInAttemptCount = Math.max(0, answeredInAttemptCount - correctInAttemptCount);
  const currentScorePercent =
    answeredInAttemptCount > 0
      ? Math.round((correctInAttemptCount / totalPoolCount) * 100)
      : 0;
  const accuracyPercent =
    answeredInAttemptCount > 0
      ? Math.round((correctInAttemptCount / answeredInAttemptCount) * 100)
      : 0;
  const isLastInLevel = questionIndex + 1 >= totalQuestions;
  const effectiveUnlocked = unlockedQuestionCount ?? totalQuestions;
  const isNextQuestionUnlocked = !isLastInLevel && questionIndex + 1 < effectiveUnlocked;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl border border-emerald-300 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col">
        {/* Banner */}
        <div className="p-5 sm:p-6 bg-gradient-to-br from-emerald-100 via-lime-50 to-amber-100 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-emerald-300 dark:border-slate-700 text-slate-950 dark:text-white relative">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-13 h-13 p-0.5 rounded-full border-2 border-amber-400 dark:border-slate-600 bg-amber-200 shrink-0 shadow-sm">
                <div className="w-full h-full rounded-full overflow-hidden">
                  <img
                    src={quizLogoImg}
                    alt="Logo Kuis Gigi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.16]"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-extrabold bg-white/90 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-emerald-300 dark:border-slate-600 px-3 py-0.5 rounded-full">
                    {levelName} · {difficultyLabel}
                  </span>
                  <span className="text-xs font-extrabold bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full">
                    Soal {questionIndex + 1} / {totalQuestions}
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg sm:text-xl font-extrabold leading-snug text-slate-950 dark:text-white">
                  {showSummaryCard ? 'Rekap Nilai & Poin Akhir Jawaban' : `Kuis Puzzle: ${levelTitle}`}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-700 dark:text-white/80 hover:text-slate-950 dark:hover:text-white p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-900 dark:text-slate-200">
            <span className="bg-white/85 dark:bg-slate-800/80 border border-amber-200 dark:border-slate-700 px-2.5 py-1 rounded-lg font-bold">
              Dikerjakan: {answeredInAttemptCount} / {totalPoolCount} Soal
            </span>
            <span className="bg-amber-200/80 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-700 px-2.5 py-1 rounded-lg font-extrabold text-amber-950 dark:text-amber-200">
              Poin Jawaban: +{earnedQuizPointsTotal} Pts
            </span>
            {!showSummaryCard && (
              <span className="bg-white/85 dark:bg-slate-800/80 border border-emerald-200 dark:border-slate-700 px-2.5 py-1 rounded-lg font-bold text-emerald-900 dark:text-emerald-300">
                Hadiah Soal Ini: +{rewardPoints} Pts
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        {showSummaryCard ? (
          <div className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-emerald-400 mx-auto shadow-lg bg-white">
                <img
                  src={teenMascotImg}
                  alt="Pelajar Remaja Juara GigiSehat"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <h4 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                {answeredInAttemptCount >= totalPoolCount
                  ? 'Semua 23 Soal Selesai Dikerjakan!'
                  : `Sesi ${levelName} Selesai!`}
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Berikut hasil penilaian sementara dari jawaban yang sudah kamu kerjakan pada akses ini:
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-violet-50 dark:bg-slate-800 border border-violet-200 dark:border-slate-700 text-center">
                <span className="text-[11px] font-semibold text-violet-800 dark:text-slate-400 block">
                  Soal Dikerjakan
                </span>
                <span className="text-xl font-black text-slate-900 dark:text-white font-mono">
                  {answeredInAttemptCount} / {totalPoolCount}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center">
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 block">
                  Poin Akhir Jawaban
                </span>
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  +{earnedQuizPointsTotal} Pts
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/70 border border-amber-200 dark:border-slate-700 text-center">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                  Benar / Salah
                </span>
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  <span className="text-emerald-600">{correctInAttemptCount} Benar</span> ·{' '}
                  <span className="text-rose-500">{wrongInAttemptCount} Salah</span>
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center">
                <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 block">
                  Nilai Skor Akhir (0–100)
                </span>
                <span className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono">
                  {currentScorePercent}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                  Akurasi: {accuracyPercent}%
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-slate-800/60 border border-amber-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-300 leading-relaxed">
              {answeredInAttemptCount < totalPoolCount ? (
                <>
                  Masih ada <strong>{totalPoolCount - answeredInAttemptCount} soal</strong> lagi di level puzzle lainnya. Susun puzzle Level 1, 2, dan 3 untuk melengkapi seluruh {totalPoolCount} soal dan memaksimalkan poin akhirmu!
                </>
              ) : (
                <>
                  Selamat! Kamu telah menyelesaikan seluruh <strong>{totalPoolCount} soal</strong> dari Level 1 (Termudah) hingga Level 3 (Tersulit). Jumlah poin pada akses ini sudah tersimpan!
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Kembali ke Arena Puzzle</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0 mt-0.5 font-bold text-sm">
                  ?
                </div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
                  {question.question}
                </p>
              </div>
              <button
                type="button"
                onClick={handlePlayNarration}
                className={`shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer ${
                  isPlayingAudio
                    ? 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse'
                    : 'bg-amber-50 dark:bg-slate-800 hover:bg-amber-100 dark:hover:bg-slate-700 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-slate-700'
                }`}
                title="Dengarkan pertanyaan secara lisan"
              >
                {isPlayingAudio ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    {question.audioNarrationUrl ? (
                      <Mic className="w-3.5 h-3.5 text-amber-600" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-amber-600" />
                    )}
                    <span>Dengar</span>
                  </>
                )}
              </button>
            </div>

            {/* Options */}
            <div className="space-y-2.5 pt-1">
              {question.options.map((option, idx) => {
                const isSelected = selectedOption === idx;
                const isTheCorrectOne = idx === question.correctIndex;
                const shouldRevealAsCorrect = isOperator ? isTheCorrectOne : isSelected && isCorrect;

                let btnStyle =
                  'border-slate-200 dark:border-slate-700 hover:border-amber-400 hover:bg-amber-100 hover:text-slate-950 active:bg-amber-200 active:text-slate-950 bg-slate-50/70 dark:bg-slate-800/60 text-slate-800 dark:text-slate-100 cursor-pointer';

                if (isAnswered) {
                  if (shouldRevealAsCorrect) {
                    btnStyle =
                      'border-emerald-500 bg-emerald-200 dark:bg-emerald-300 text-slate-950 font-extrabold ring-2 ring-emerald-500/40';
                  } else if (isSelected && !isCorrect) {
                    btnStyle = 'border-rose-500 bg-rose-200 dark:bg-rose-300 text-slate-950 font-bold';
                  } else {
                    btnStyle = 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 text-slate-500';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    disabled={isAnswered}
                    className={`w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm transition-all flex items-center justify-between gap-3 ${btnStyle}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                          isAnswered && shouldRevealAsCorrect
                            ? 'bg-emerald-600 text-white'
                            : isAnswered && isSelected && !isCorrect
                            ? 'bg-rose-500 text-white'
                            : 'bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span
                        className={
                          isAnswered && isSelected && !isCorrect ? 'line-through text-rose-700 dark:text-rose-300' : ''
                        }
                      >
                        {option}
                      </span>
                    </span>

                    {isAnswered && isOperator && isTheCorrectOne && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-md shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Kunci Jawaban Benar
                      </span>
                    )}

                    {isAnswered && !isOperator && isSelected && isCorrect && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-md shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Pilihan Tepat
                      </span>
                    )}

                    {isAnswered && isSelected && !isCorrect && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-900/60 px-2 py-0.5 rounded-md shrink-0">
                        <X className="w-3.5 h-3.5" />
                        Pilihan Anda
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Hint button if not answered */}
            {!isAnswered && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowHint(!showHint)}
                  className="text-xs text-violet-700 dark:text-violet-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {showHint ? 'Sembunyikan Petunjuk' : 'Butuh Petunjuk?'}
                </button>
                {showHint && (
                  <p className="mt-1.5 p-2.5 rounded-lg bg-violet-50 dark:bg-slate-800/80 border border-violet-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 italic">
                    💡 {question.hint}
                  </p>
                )}
              </div>
            )}

            {/* Educational Feedback when answered */}
            {isAnswered && (
              <div
                className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-3 animate-in fade-in ${
                  isCorrect
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
                    : 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-slate-900 dark:text-slate-100'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm">
                  {isCorrect ? (
                    <>
                      <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="text-emerald-800 dark:text-emerald-300">
                        {existingAnswer
                          ? `Sudah Dijawab Benar (+${existingAnswer.earnedPoints} Poin)`
                          : `Luar Biasa, Jawaban Anda Tepat! (+${rewardPoints} Poin & Bintang)`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Award className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span className="text-amber-900 dark:text-amber-300 font-extrabold">
                        Jawaban Belum Tepat (+0 Poin). Yuk Pelajari Penjelasan & Materinya:
                      </span>
                    </>
                  )}
                </div>

                {/* Box Kunci Jawaban yang Benar (HANYA UNTUK OPERATOR) */}
                {isOperator && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900/90 border border-emerald-300 dark:border-emerald-700/80 shadow-2xs space-y-1">
                    <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400 tracking-wider block">
                      ✓ Kunci Jawaban yang Benar (Khusus Operator):
                    </span>
                    <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-emerald-500 text-white flex items-center justify-center text-xs font-bold shrink-0">
                        {String.fromCharCode(65 + question.correctIndex)}
                      </span>
                      <span>{question.options[question.correctIndex]}</span>
                    </p>
                  </div>
                )}

                {/* Clickable Related Material */}
                {onOpenMaterial ? (
                  <button
                    type="button"
                    onClick={() => {
                      stopAudio();
                      onOpenMaterial(question.relatedMaterialTopic || question.question);
                      onClose();
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all space-y-1.5 group cursor-pointer ${
                      !isCorrect
                        ? 'bg-violet-100/90 hover:bg-violet-200/80 dark:bg-violet-950/70 dark:hover:bg-violet-900/70 border-violet-400 dark:border-violet-600 shadow-xs ring-2 ring-violet-400/25'
                        : 'bg-violet-50 hover:bg-violet-100 dark:bg-slate-800/80 dark:hover:bg-slate-800 border-violet-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-violet-900 dark:text-violet-300 text-xs">
                        <BookOpen className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                        <span>Materi Terkait:</span>
                        <span className="underline">
                          {question.relatedMaterialTopic || 'Kebiasaan Sikat Gigi & Pencegahan Plak Remaja'}
                        </span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                      💡 <strong>Konsep Inti:</strong>{' '}
                      {question.materialSummary ||
                        'Menyikat gigi teratur dengan pasta berfluoride dan bulu lembut mengangkat kuman tanpa melukai gusi.'}
                    </p>
                    <div className="pt-1 flex items-center gap-1 text-[11px] font-extrabold text-violet-800 dark:text-violet-300">
                      <span>Klik di sini untuk langsung buka & pelajari materinya</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-violet-50 dark:bg-slate-800/80 border border-violet-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-violet-900 dark:text-violet-300 text-xs">
                      <span>📖 Materi Terkait:</span>
                      <span className="underline">
                        {question.relatedMaterialTopic || 'Kebiasaan Sikat Gigi & Pencegahan Plak Remaja'}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                      💡 <strong>Konsep Inti:</strong>{' '}
                      {question.materialSummary ||
                        'Menyikat gigi teratur dengan pasta berfluoride dan bulu lembut mengangkat kuman tanpa melukai gusi.'}
                    </p>
                  </div>
                )}

                {/* Explanation */}
                <div className="p-3 rounded-xl bg-white/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-1">
                  <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">
                    🔬 Penjelasan Medis:
                  </span>
                  <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                    {question.explanation}
                  </p>
                </div>
              </div>
            )}

            {/* Action buttons */}
            {isAnswered && (
              <div className="pt-2 space-y-2">
                {onNextQuestion && !isLastInLevel && isNextQuestionUnlocked && (
                  <button
                    type="button"
                    onClick={onNextQuestion}
                    className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Lanjut ke Soal Berikutnya ({levelName})</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {!isLastInLevel && !isNextQuestionUnlocked && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>
                      Soal berikutnya masih terkunci.{' '}
                      <strong>
                        {nextUnlockHint || 'Susun keping puzzle lebih lanjut untuk membukanya.'}
                      </strong>
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowSummaryCard(true)}
                  className={`w-full py-3 px-4 font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isLastInLevel
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md'
                      : 'bg-amber-100 dark:bg-slate-800 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-slate-700 hover:bg-amber-200'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>
                    {isLastInLevel
                      ? `Lihat Nilai & Poin Akhir (${answeredInAttemptCount}/${totalPoolCount} Soal)`
                      : `Lihat Rekap Nilai Sementara (${answeredInAttemptCount}/${totalPoolCount})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
                >
                  Tutup Kuis
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
