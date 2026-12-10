import React, { useState, useEffect } from 'react';
import { EBookChapter } from '../types';
import { EBOOK_CHAPTERS } from '../data/researchQuestionnaire';
import { TextToSpeechReader } from '../utils/soundEffects';
import {
  BookOpen,
  Volume2,
  Square,
  Clock,
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Bookmark,
} from 'lucide-react';

interface EBookReaderProps {
  onAddScore?: (points: number) => void;
  onNavigateToQuiz?: () => void;
  targetChapter?: { index: number; topic?: string; nonce: number } | null;
}

export const EBookReader: React.FC<EBookReaderProps> = ({
  onAddScore,
  onNavigateToQuiz,
  targetChapter,
}) => {
  const [activeChapterIndex, setActiveChapterIndex] = useState<number>(targetChapter?.index ?? 0);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [readChapters, setReadChapters] = useState<Set<number>>(new Set([targetChapter?.index ?? 0]));
  const [highlightedTopic, setHighlightedTopic] = useState<string | null>(targetChapter?.topic ?? null);

  useEffect(() => {
    if (targetChapter && typeof targetChapter.index === 'number') {
      const safeIdx = Math.max(0, Math.min(EBOOK_CHAPTERS.length - 1, targetChapter.index));
      setActiveChapterIndex(safeIdx);
      setHighlightedTopic(targetChapter.topic || null);
      setReadChapters((prev) => {
        const next = new Set(prev);
        next.add(safeIdx);
        return next;
      });
    }
  }, [targetChapter]);

  const currentChapter: EBookChapter = EBOOK_CHAPTERS[activeChapterIndex] || EBOOK_CHAPTERS[0];

  const handleSelectChapter = (index: number) => {
    stopAudio();
    setActiveChapterIndex(index);
    if (!readChapters.has(index)) {
      const next = new Set(readChapters);
      next.add(index);
      setReadChapters(next);
      if (onAddScore) {
        onAddScore(20);
      }
    }
  };

  const handleNextChapter = () => {
    if (activeChapterIndex < EBOOK_CHAPTERS.length - 1) {
      handleSelectChapter(activeChapterIndex + 1);
    }
  };

  const handlePrevChapter = () => {
    if (activeChapterIndex > 0) {
      handleSelectChapter(activeChapterIndex - 1);
    }
  };

  const stopAudio = () => {
    TextToSpeechReader.stop();
    setIsPlayingAudio(false);
  };

  const handleToggleAudio = () => {
    if (isPlayingAudio) {
      stopAudio();
    } else {
      setIsPlayingAudio(true);
      const textToRead = `${currentChapter.title}. ${currentChapter.subtitle}. ${currentChapter.summary}. ${currentChapter.sections
        .map((s) => `${s.heading}. ${s.content}`)
        .join(' ')}`;
      TextToSpeechReader.speak(textToRead, () => {
        setIsPlayingAudio(false);
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-sky-600 via-sky-700 to-indigo-700 rounded-3xl p-6 text-white shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full backdrop-blur-xs flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                E-Book & Buku Saku Digital Interaktif
              </span>
              <span className="text-[10px] font-bold bg-amber-400 text-slate-900 px-2.5 py-0.5 rounded-full">
                Bab {activeChapterIndex + 1} dari {EBOOK_CHAPTERS.length}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black">
              Buku Saku Kesehatan Gigi Siswa Kelas 9 SMP
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 mt-1 max-w-xl">
              Tingkatkan wawasan kognitifmu tentang anatomi enamel, teknik menyikat gigi, pemilihan alat, dan pencegahan lubang gigi dengan materi terstruktur dan audio reader!
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleAudio}
              className={`py-2.5 px-4 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isPlayingAudio
                  ? 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse'
                  : 'bg-white text-sky-700 hover:bg-sky-50'
              }`}
            >
              {isPlayingAudio ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Hentikan Suara</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-sky-600" />
                  <span>Dengarkan Bab Ini (TTS)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Chapter Tabs Horizontal */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {EBOOK_CHAPTERS.map((chap, idx) => {
          const isSelected = idx === activeChapterIndex;
          const isRead = readChapters.has(idx);

          return (
            <button
              key={chap.id}
              onClick={() => handleSelectChapter(idx)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer ${
                isSelected
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-sky-300'
              }`}
            >
              <span className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold ${
                isSelected
                  ? 'bg-white/20 text-white'
                  : 'bg-sky-100 dark:bg-slate-800 text-sky-600 dark:text-sky-400'
              }`}>
                {chap.chapterNumber}
              </span>
              <span>{chap.title}</span>
              {isRead && !isSelected && (
                <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {highlightedTopic && (
        <div className="p-3.5 rounded-2xl bg-sky-100/90 dark:bg-sky-950/70 border border-sky-300 dark:border-sky-700 text-xs text-sky-900 dark:text-sky-100 flex items-center justify-between gap-3">
          <div>
            <span className="font-extrabold block">📖 Materi Terkait Kuis Dibuka:</span>
            <span>{highlightedTopic}</span>
          </div>
          <button
            type="button"
            onClick={() => setHighlightedTopic(null)}
            className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-800 text-sky-700 dark:text-sky-300 shrink-0 cursor-pointer"
          >
            Tutup Info
          </button>
        </div>
      )}

      {/* Chapter Content Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-sky-200 dark:border-slate-800 shadow-sm space-y-6">
        {/* Chapter Header */}
        <div className="pb-4 border-b border-sky-100 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
              Bab {currentChapter.chapterNumber} · Materi Kognitif Kelas 9
            </span>
            <span className="flex items-center gap-1 font-medium">
              <Clock className="w-3.5 h-3.5" />
              Estimasi Baca: {currentChapter.readTime}
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {currentChapter.title}
          </h3>
          <p className="text-xs sm:text-sm text-sky-700 dark:text-sky-300 font-semibold">
            {currentChapter.subtitle}
          </p>

          <p className="text-xs text-slate-600 dark:text-slate-300 pt-1 leading-relaxed italic bg-sky-50/60 dark:bg-slate-800/40 p-3 rounded-xl border border-sky-100 dark:border-slate-800">
            💡 <strong>Rangkuman Bab:</strong> {currentChapter.summary}
          </p>
        </div>

        {/* Chapter Sections */}
        <div className="space-y-6">
          {currentChapter.sections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-2.5">
              <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {section.heading}
              </h4>

              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed text-justify">
                {section.content}
              </p>

              {section.bulletPoints && (
                <ul className="space-y-1.5 pl-2 pt-1">
                  {section.bulletPoints.map((bp, bpIdx) => (
                    <li key={bpIdx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0 mt-2"></span>
                      <span>{bp}</span>
                    </li>
                  ))}
                </ul>
              )}

              {section.highlightTip && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span className="font-semibold">{section.highlightTip}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Scientific Fact & Cognitive Takeaway Box */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-sky-100 dark:border-slate-800">
          <div className="p-4 rounded-2xl bg-sky-50/80 dark:bg-slate-800/70 border border-sky-200 dark:border-slate-700 space-y-2">
            <span className="text-xs font-bold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-sky-600" />
              Poin Kognitif Siswa Kelas 9:
            </span>
            <ul className="space-y-1.5">
              {currentChapter.cognitiveTakeaways.map((takeaway, tIdx) => (
                <li key={tIdx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{takeaway}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 space-y-1.5">
            <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
              <Bookmark className="w-4 h-4 text-indigo-600" />
              Fakta Sains Medis:
            </span>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic">
              &quot;{currentChapter.scientificFact}&quot;
            </p>
          </div>
        </div>

        {/* Official Source & Reference Citation */}
        {currentChapter.sourceCitation && (
          <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
            <Bookmark className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-sky-800 dark:text-sky-300 block">
                Sumber & Referensi Ilmiah Resmi:
              </span>
              <span className="text-[11px] text-slate-600 dark:text-slate-400">
                {currentChapter.sourceCitation}
              </span>
            </div>
          </div>
        )}

        {/* Navigation Between Chapters */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-sky-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handlePrevChapter}
            disabled={activeChapterIndex === 0}
            className={`w-full sm:w-auto py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeChapterIndex === 0
                ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400'
                : 'bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Bab Sebelumnya</span>
          </button>

          {onNavigateToQuiz && (
            <button
              type="button"
              onClick={onNavigateToQuiz}
              className="w-full sm:w-auto py-2.5 px-4 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-900 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <span>Uji Pemahaman di Kuisioner (20 Soal)</span>
              <Sparkles className="w-3.5 h-3.5 fill-current" />
            </button>
          )}

          <button
            type="button"
            onClick={handleNextChapter}
            disabled={activeChapterIndex === EBOOK_CHAPTERS.length - 1}
            className={`w-full sm:w-auto py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeChapterIndex === EBOOK_CHAPTERS.length - 1
                ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400'
                : 'bg-sky-500 hover:bg-sky-600 text-white shadow-xs'
            }`}
          >
            <span>Bab Selanjutnya</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
