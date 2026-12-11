import React, { useState, useEffect } from 'react';
import { EBookChapter } from '../types';
import { EBOOK_CHAPTERS } from '../data/researchQuestionnaire';
import { TextToSpeechReader } from '../utils/soundEffects';
import {
  Volume2,
  Square,
  Clock,
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Bookmark,
} from 'lucide-react';
import cardEducationImg from '../assets/images/icon_card_education_lavender_1796963845264.jpg';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';
import quizLogoImg from '../assets/images/icon_dental_quiz_coral_1796963848094.jpg';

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
      {/* Banner (Warm Peach-Amber Pastel contrasting with Lavender E-Book Logo) */}
      <div className="bg-gradient-to-r from-orange-100 via-amber-50 to-lime-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 rounded-3xl p-6 text-slate-950 dark:text-white border-2 border-orange-300 dark:border-slate-700 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-18 sm:h-18 p-1.5 rounded-2xl border-2 border-amber-400 dark:border-slate-600 bg-amber-200 shadow-sm shrink-0">
              <div className="w-full h-full rounded-xl overflow-hidden">
                <img
                  src={cardEducationImg}
                  alt="Logo Buku Saku Digital Gigi"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-sm sm:text-base font-extrabold text-orange-800 dark:text-orange-300 leading-snug">
                  E-Book &amp; Buku Saku Digital Interaktif
                </span>
                <span className="text-xs font-extrabold bg-emerald-300 text-slate-950 px-3 py-0.5 rounded-full border border-emerald-500">
                  Bab {activeChapterIndex + 1} dari {EBOOK_CHAPTERS.length}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black leading-snug">
                Buku Saku Kesehatan Gigi Siswa Kelas 9 SMP
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 max-w-xl">
                Tingkatkan wawasan kognitifmu tentang anatomi enamel, teknik menyikat gigi, pemilihan alat, dan pencegahan lubang gigi dengan materi terstruktur dan audio reader!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleAudio}
              className={`py-2.5 px-4 font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isPlayingAudio
                  ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                  : 'bg-emerald-700 hover:bg-emerald-800 text-white'
              }`}
            >
              {isPlayingAudio ? (
                <>
                  <Square className="w-4 h-4 fill-current" />
                  <span>Hentikan Suara</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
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
          const colorCycle = [
            'bg-amber-200 dark:bg-amber-300 border-amber-500 text-slate-950 shadow-sm',
            'bg-emerald-200 dark:bg-emerald-300 border-emerald-500 text-slate-950 shadow-sm',
            'bg-rose-200 dark:bg-rose-300 border-rose-500 text-slate-950 shadow-sm',
            'bg-lime-200 dark:bg-lime-300 border-lime-500 text-slate-950 shadow-sm',
            'bg-violet-200 dark:bg-violet-300 border-violet-500 text-slate-950 shadow-sm',
          ];
          const activeTabClass = colorCycle[idx % colorCycle.length];

          return (
            <button
              key={chap.id}
              onClick={() => handleSelectChapter(idx)}
              className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer ${
                isSelected
                  ? activeTabClass
                  : 'bg-[#FFFDF9] dark:bg-slate-900 border-amber-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-amber-100 hover:text-slate-950 hover:border-amber-400 active:bg-amber-200 active:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <span className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-extrabold ${
                isSelected
                  ? 'bg-slate-950 text-white'
                  : 'bg-violet-100 dark:bg-slate-800 text-violet-800 dark:text-violet-400'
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
        <div className="p-3.5 rounded-2xl bg-violet-100/90 dark:bg-violet-950/70 border border-violet-300 dark:border-violet-700 text-xs text-slate-950 dark:text-violet-100 flex items-center justify-between gap-3">
          <div>
            <span className="font-extrabold block">📖 Materi Terkait Kuis Dibuka:</span>
            <span>{highlightedTopic}</span>
          </div>
          <button
            type="button"
            onClick={() => setHighlightedTopic(null)}
            className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/90 dark:bg-slate-800 text-violet-800 dark:text-violet-300 shrink-0 cursor-pointer"
          >
            Tutup Info
          </button>
        </div>
      )}

      {/* Chapter Content Card */}
      <div className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-amber-200/90 dark:border-slate-800 shadow-sm space-y-6">
        {/* Chapter Header */}
        <div className="pb-4 border-b border-amber-100 dark:border-slate-800 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            <span className="text-sm sm:text-base font-extrabold text-violet-700 dark:text-violet-400">
              Bab {currentChapter.chapterNumber} · Materi Kognitif Kelas 9
            </span>
            <span className="flex items-center gap-1 font-semibold">
              <Clock className="w-4 h-4 text-emerald-600" />
              Estimasi Baca: {currentChapter.readTime}
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-snug">
            {currentChapter.title}
          </h3>
          <p className="text-sm sm:text-base text-emerald-700 dark:text-emerald-300 font-bold">
            {currentChapter.subtitle}
          </p>

          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 pt-1 leading-relaxed italic bg-violet-50/70 dark:bg-slate-800/40 p-3.5 rounded-xl border border-violet-200/70 dark:border-slate-800">
            💡 <strong>Rangkuman Bab:</strong> {currentChapter.summary}
          </p>
        </div>

        {/* Chapter Sections */}
        <div className="space-y-6">
          {currentChapter.sections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-2.5">
              <h4 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                {section.heading}
              </h4>

              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed text-justify">
                {section.content}
              </p>

              {section.bulletPoints && (
                <ul className="space-y-1.5 pl-2 pt-1">
                  {section.bulletPoints.map((bp, bpIdx) => (
                    <li key={bpIdx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0 mt-1.5"></span>
                      <span>{bp}</span>
                    </li>
                  ))}
                </ul>
              )}

              {section.highlightTip && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span className="font-semibold">{section.highlightTip}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Scientific Fact & Cognitive Takeaway Box */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-amber-100 dark:border-slate-800">
          <div className="p-5 rounded-2xl bg-violet-50/85 dark:bg-slate-800/70 border border-violet-200 dark:border-slate-700 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 p-0.5 rounded-full border-2 border-emerald-400 bg-emerald-200 shrink-0">
                <div className="w-full h-full rounded-full overflow-hidden">
                  <img
                    src={quizLogoImg}
                    alt="Logo Poin Kognitif"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.16]"
                  />
                </div>
              </div>
              <span className="text-sm sm:text-base font-extrabold text-violet-900 dark:text-violet-200">
                Poin Kognitif Siswa Kelas 9
              </span>
            </div>
            <ul className="space-y-1.5">
              {currentChapter.cognitiveTakeaways.map((takeaway, tIdx) => (
                <li key={tIdx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{takeaway}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 p-1 rounded-xl border-2 border-orange-400 bg-orange-200 shrink-0">
                <div className="w-full h-full rounded-lg overflow-hidden">
                  <img
                    src={brandLogoImg}
                    alt="Logo Fakta Sains Gigi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.14]"
                  />
                </div>
              </div>
              <span className="text-sm sm:text-base font-extrabold text-emerald-900 dark:text-emerald-200">
                Fakta Sains Medis
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed italic">
              &quot;{currentChapter.scientificFact}&quot;
            </p>
          </div>
        </div>

        {/* Official Source & Reference Citation */}
        {currentChapter.sourceCitation && (
          <div className="p-3.5 rounded-xl bg-amber-50/60 dark:bg-slate-800/80 border border-amber-200 dark:border-slate-700/80 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
            <Bookmark className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-900 dark:text-amber-300 block">
                Sumber & Referensi Ilmiah Resmi:
              </span>
              <span className="text-[11px] text-slate-600 dark:text-slate-400">
                {currentChapter.sourceCitation}
              </span>
            </div>
          </div>
        )}

        {/* Navigation Between Chapters */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-amber-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handlePrevChapter}
            disabled={activeChapterIndex === 0}
            className={`w-full sm:w-auto py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              activeChapterIndex === 0
                ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400'
                : 'bg-white dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-amber-50'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Bab Sebelumnya</span>
          </button>

          {onNavigateToQuiz && (
            <button
              type="button"
              onClick={onNavigateToQuiz}
              className="w-full sm:w-auto py-2.5 px-4 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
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
                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer'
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
