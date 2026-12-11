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
} from 'lucide-react';
import { sounds, TextToSpeechReader } from '../utils/soundEffects';
import quizLogoImg from '../assets/images/icon_dental_quiz_1796960933213.jpg';
import mascotChampionImg from '../assets/images/mascot_tooth_champion_1792925489190.jpg';

interface PostPuzzleQuizModalProps {
  isOpen: boolean;
  question: PuzzleQuizQuestion;
  levelId: number;
  levelName: string;
  levelTitle: string;
  rewardPoints: number;
  questionIndex?: number;
  totalQuestions?: number;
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-sky-300 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col">
        {/* Banner */}
        <div className="p-5 sm:p-6 bg-gradient-to-br from-sky-600 via-sky-700 to-teal-600 text-white relative">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white/40 bg-teal-900 shrink-0 shadow-sm">
                <img
                  src={quizLogoImg}
                  alt="Logo Kuis Gigi"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.16]"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-extrabold bg-white/20 px-3 py-0.5 rounded-full backdrop-blur-xs">
                    {levelName} · {difficultyLabel}
                  </span>
                  <span className="text-xs font-extrabold bg-amber-400 text-slate-900 px-2.5 py-0.5 rounded-full">
                    Soal {questionIndex + 1} / {totalQuestions}
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg sm:text-xl font-extrabold leading-snug">
                  {showSummaryCard ? 'Rekap Nilai & Poin Akhir Jawaban' : `Kuis Puzzle: ${levelTitle}`}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-white/80 hover:text-white p-1.5 rounded-full hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-sky-100">
            <span className="bg-white/15 px-2.5 py-1 rounded-lg font-bold">
              Dikerjakan: {answeredInAttemptCount} / {totalPoolCount} Soal
            </span>
            <span className="bg-white/15 px-2.5 py-1 rounded-lg font-bold text-amber-200">
              Poin Jawaban: +{earnedQuizPointsTotal} Pts
            </span>
            {!showSummaryCard && (
              <span className="bg-white/15 px-2.5 py-1 rounded-lg font-bold">
                Hadiah Soal Ini: +{rewardPoints} Pts
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        {showSummaryCard ? (
          <div className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-amber-400 mx-auto shadow-lg bg-white">
                <img
                  src={mascotChampionImg}
                  alt="Maskot Gigi Juara Kuis"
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
              <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-slate-800 border border-sky-200 dark:border-slate-700 text-center">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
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
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-center">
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

            <div className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-slate-800/60 border border-sky-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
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
              className="w-full py-3 px-4 bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm rounded-xl shadow-md shadow-sky-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Kembali ke Arena Puzzle</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 mt-0.5 font-bold text-sm">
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
                    : 'bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/80 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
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
                      <Mic className="w-3.5 h-3.5 text-sky-500" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-sky-500" />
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
                  'border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 bg-slate-50/50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 cursor-pointer';

                if (isAnswered) {
                  if (shouldRevealAsCorrect) {
                    btnStyle =
                      'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 font-bold ring-2 ring-emerald-500/30';
                  } else if (isSelected && !isCorrect) {
                    btnStyle = 'border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200';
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
                  className="text-xs text-sky-600 dark:text-sky-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {showHint ? 'Sembunyikan Petunjuk' : 'Butuh Petunjuk?'}
                </button>
                {showHint && (
                  <p className="mt-1.5 p-2.5 rounded-lg bg-sky-50 dark:bg-slate-800/80 border border-sky-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 italic">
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
                        ? 'bg-sky-100/90 hover:bg-sky-200/80 dark:bg-sky-950/70 dark:hover:bg-sky-900/70 border-sky-400 dark:border-sky-600 shadow-xs ring-2 ring-sky-400/25'
                        : 'bg-sky-50 hover:bg-sky-100 dark:bg-slate-800/80 dark:hover:bg-slate-800 border-sky-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-bold text-sky-800 dark:text-sky-300 text-xs">
                        <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span>Materi Terkait:</span>
                        <span className="underline">
                          {question.relatedMaterialTopic || 'Kebiasaan Sikat Gigi & Pencegahan Plak Remaja'}
                        </span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                      💡 <strong>Konsep Inti:</strong>{' '}
                      {question.materialSummary ||
                        'Menyikat gigi teratur dengan pasta berfluoride dan bulu lembut mengangkat kuman tanpa melukai gusi.'}
                    </p>
                    <div className="pt-1 flex items-center gap-1 text-[11px] font-extrabold text-sky-700 dark:text-sky-300">
                      <span>Klik di sini untuk langsung buka & pelajari materinya</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-sky-50 dark:bg-slate-800/80 border border-sky-200 dark:border-slate-700 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-sky-800 dark:text-sky-300 text-xs">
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
                {onNextQuestion && !isLastInLevel && (
                  <button
                    type="button"
                    onClick={onNextQuestion}
                    className="w-full py-3 px-4 bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm rounded-xl shadow-md shadow-sky-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Lanjut ke Soal Berikutnya ({levelName})</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowSummaryCard(true)}
                  className={`w-full py-3 px-4 font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isLastInLevel
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md'
                      : 'bg-sky-50 dark:bg-slate-800 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-slate-700 hover:bg-sky-100'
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
