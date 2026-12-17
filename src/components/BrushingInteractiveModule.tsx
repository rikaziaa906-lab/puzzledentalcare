import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { sounds, TextToSpeechReader } from '../utils/soundEffects';
import { triggerVictoryShower } from '../utils/confetti';
import { TOOTH_SURFACE_ORDER } from '../data/educationalContent';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Youtube,
  ExternalLink,
  BookOpen,
  Volume2,
  Square,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import cardBrushingImg from '../assets/images/icon_card_brushing_peach_1796963844619.jpg';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';

interface BrushingInteractiveModuleProps {
  user: UserProfile;
  onLogBrushing: (
    sessionType: 'morning' | 'night',
    durationSec: number,
    technique: 'vertical' | 'horizontal' | 'combination'
  ) => void;
  onUnlockAchievement: (badgeId: string) => void;
}

interface TechniqueTutorial {
  id: 'vertical' | 'horizontal' | 'combination';
  tabLabel: string;
  title: string;
  subtitle: string;
  badge: string;
  visualLabel: string;
  visualHint: string;
  steps: { title: string; detail: string }[];
  cautionText: string;
  videoTitle: string;
  videoChannel: string;
  embedUrl: string;
  youtubeUrl: string;
}

const TECHNIQUE_TUTORIALS: Record<'vertical' | 'horizontal' | 'combination', TechniqueTutorial> = {
  vertical: {
    id: 'vertical',
    tabLabel: '1. Vertikal',
    title: 'Teknik Vertikal (Merah ke Putih)',
    subtitle: 'Cocok untuk permukaan gigi depan luar & bagian dalam gigi seri',
    badge: '↕ Gerakan Vertikal',
    visualLabel: 'Gusi (Merah) → Gigi (Putih)',
    visualHint: 'Sapuan searah pertumbuhan gigi melindungi tepi gusi.',
    steps: [
      {
        title: 'Posisikan Ujung Bulu Sikat di Perbatasan Gusi',
        detail: 'Letakkan kepala sikat berbulu lembut tepat di garis pertemuan antara gusi dan mahkota gigi dengan tekanan ringan.',
      },
      {
        title: 'Sapukan dari Merah (Gusi) ke Putih (Gigi)',
        detail: 'Untuk rahang atas, sapukan ke arah bawah. Untuk rahang bawah, sapukan ke arah atas sebanyak 8–10 kali per bagian gigi.',
      },
      {
        title: 'Ulangi di Sisi Dalam Gigi Depan (Sapuan Keluar)',
        detail: 'Berdirikan gagang sikat secara tegak untuk bagian dalam gigi depan, lalu lakukan gerakan menyapu lembut ke arah luar.',
      },
    ],
    cautionText: 'Jangan menyikat dari arah gigi ke gusi karena dapat mendorong kotoran masuk ke batas antara gigi dan gusi!',
    videoTitle: 'Langkah Menyikat Gigi yang Tepat (BKGN PDGI)',
    videoChannel: 'PDGI Cabang Jakarta Selatan',
    embedUrl: 'https://www.youtube-nocookie.com/embed/xFB5gK6q1nY',
    youtubeUrl: 'https://www.youtube.com/watch?v=xFB5gK6q1nY',
  },
  horizontal: {
    id: 'horizontal',
    tabLabel: '2. Maju-Mundur',
    title: 'Gerakan Maju-Mundur Perlahan (Bagian Kunyah)',
    subtitle: 'Khusus permukaan kunyah gigi geraham belakang',
    badge: '↔ Maju-Mundur Perlahan',
    visualLabel: 'Permukaan Kunyah Geraham',
    visualHint: 'Mengeluarkan sisa makanan yang terjebak di lekukan geraham.',
    steps: [
      {
        title: 'Arahkan Bulu Sikat Tegak Lurus ke Permukaan Kunyah',
        detail: 'Buka mulut secukupnya dan tempelkan bulu sikat tepat di atas permukaan kunyah gigi geraham paling belakang.',
      },
      {
        title: 'Gerakkan Maju-Mundur Secara Perlahan',
        detail: 'Lakukan gerakan maju-mundur secara perlahan sekitar 8–10 kali dengan tekanan sedang agar bulu sikat membersihkan lekukan gigi kunyah.',
      },
      {
        title: 'Bilas & Lanjut ke Sisi Geraham Lainnya',
        detail: 'Pastikan keempat sisi geraham (kanan atas, kiri atas, kiri bawah, kanan bawah) mendapat giliran yang sama rata.',
      },
    ],
    cautionText: 'Jangan gunakan gerakan kiri-kanan yang keras pada leher gigi depan karena bisa mengikis lapisan luar gigi dan membuat ngilu!',
    videoTitle: 'Tips Gosok Gigi yang Benar (Permukaan Kunyah & Depan)',
    videoChannel: 'Klinik Baitul Hikmah · drg. Anggita',
    embedUrl: 'https://www.youtube-nocookie.com/embed/0l2E_YLDK-o',
    youtubeUrl: 'https://www.youtube.com/watch?v=0l2E_YLDK-o',
  },
  combination: {
    id: 'combination',
    tabLabel: '3. Kombinasi',
    title: 'Teknik Kombinasi (Miring 45° & Putar Lembut)',
    subtitle: 'Cara menyikat paling efektif dan nyaman untuk remaja SMP',
    badge: '🌀 Miring 45° & Putar',
    visualLabel: 'Putar Halus + Sapuan Keluar',
    visualHint: 'Membersihkan batas antara gigi dan gusi tanpa melukai.',
    steps: [
      {
        title: 'Miringkan Bulu Sikat 45° ke Batas Gigi & Gusi',
        detail: 'Arahkan ujung bulu sikat sedikit miring (sekitar 45 derajat) tepat di batas antara gigi dan gusi dengan sentuhan lembut.',
      },
      {
        title: 'Putar Halus 10 Kali, Lalu Sapu ke Arah Gigi',
        detail: 'Lakukan gerakan memutar kecil yang lembut selama 10 hitungan, kemudian akhiri dengan sapuan dari arah gusi ke ujung gigi.',
      },
      {
        title: 'Lanjutkan ke Permukaan Dalam & Kunyah',
        detail: 'Sikat bagian dalam dengan gerakan menyapu lembut keluar, lalu bersihkan permukaan kunyah dengan gerakan maju-mundur secara perlahan dan gosok lidah dengan ringan.',
      },
    ],
    cautionText: 'Pilih bulu sikat lembut (Soft) dan cukup tekan ringan seperti memegang pensil agar gusi tetap sehat dan tidak berdarah.',
    videoTitle: 'Video Edukasi Cara Menyikat Gigi yang Baik dan Benar (2 Menit)',
    videoChannel: 'IKGM FKG UNPAD Media',
    embedUrl: 'https://www.youtube-nocookie.com/embed/d1wToQ1rugg',
    youtubeUrl: 'https://www.youtube.com/watch?v=d1wToQ1rugg',
  },
};

export const BrushingInteractiveModule: React.FC<BrushingInteractiveModuleProps> = ({
  onLogBrushing,
  onUnlockAchievement,
}) => {
  const [activeTechnique, setActiveTechnique] = useState<'vertical' | 'horizontal' | 'combination'>('combination');
  const [tutorialMode, setTutorialMode] = useState<'written' | 'video'>('written');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [activeSurfaceIndex, setActiveSurfaceIndex] = useState<number>(0);
  const [isSpeakingGuide, setIsSpeakingGuide] = useState<boolean>(false);
  const [isSpeakingSurface, setIsSpeakingSurface] = useState<boolean>(false);

  // 2-minute Brushing Timer State (120s total, 4 quadrants x 30s)
  const TOTAL_DURATION = 120;
  const [secondsRemaining, setSecondsRemaining] = useState<number>(TOTAL_DURATION);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [selectedSessionType, setSelectedSessionType] = useState<'morning' | 'night'>('morning');
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  const elapsedTime = TOTAL_DURATION - secondsRemaining;
  const currentQuadrantIndex = Math.min(3, Math.floor(elapsedTime / 30));
  const quadrantSecondsLeft = 30 - (elapsedTime % 30 || (elapsedTime > 0 && elapsedTime % 30 === 0 ? 30 : 0));

  const quadrants = [
    {
      id: 1,
      name: 'Kuadran 1: Gigi Kanan Atas',
      instruction: 'Sikat bagian luar, dalam, dan permukaan kunyah gigi geraham kanan atas.',
      angle: '45° memutar',
    },
    {
      id: 2,
      name: 'Kuadran 2: Gigi Kiri Atas',
      instruction: 'Beralih ke gigi kiri atas, bersihkan dengan sapuan dari gusi ke mahkota.',
      angle: '45° sapuan ke bawah',
    },
    {
      id: 3,
      name: 'Kuadran 3: Gigi Kiri Bawah',
      instruction: 'Sikat gigi kiri bawah dari arah gusi ke atas, jangan lupa dinding dalam lidah.',
      angle: '45° sapuan ke atas',
    },
    {
      id: 4,
      name: 'Kuadran 4: Gigi Kanan Bawah',
      instruction: 'Tuntaskan gigi kanan bawah dan gosok lembut permukaan lidah di akhir.',
      angle: '45° memutar lembut',
    },
  ];

  const currentTutorial = TECHNIQUE_TUTORIALS[activeTechnique];

  useEffect(() => {
    setActiveStepIndex(0);
    TextToSpeechReader.stop();
    setIsSpeakingGuide(false);
    return () => {
      TextToSpeechReader.stop();
    };
  }, [activeTechnique]);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRunning && secondsRemaining > 0) {
      interval = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            setIsCompleted(true);
            sounds.playVictorySound();
            triggerVictoryShower();
            onLogBrushing(selectedSessionType, TOTAL_DURATION, activeTechnique);
            onUnlockAchievement('ach-brush-2min');
            return 0;
          }

          if ((TOTAL_DURATION - (prev - 1)) % 30 === 0 && prev - 1 > 0) {
            sounds.playQuadrantChangeSound();
          } else if ((prev - 1) % 5 === 0) {
            sounds.playTimerTick();
          }

          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, secondsRemaining, selectedSessionType, activeTechnique, onLogBrushing, onUnlockAchievement]);

  const toggleTimer = () => {
    if (secondsRemaining === 0) {
      setSecondsRemaining(TOTAL_DURATION);
      setIsCompleted(false);
    }
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setSecondsRemaining(TOTAL_DURATION);
    setIsCompleted(false);
  };

  const formatTimerDigits = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  const handleToggleGuideAudio = () => {
    if (isSpeakingGuide) {
      TextToSpeechReader.stop();
      setIsSpeakingGuide(false);
      return;
    }
    setIsSpeakingSurface(false);
    const stepsText = currentTutorial.steps
      .map((s, idx) => `Langkah ${idx + 1}: ${s.title}. ${s.detail}`)
      .join(' ');
    const speech = `${currentTutorial.title}. ${stepsText} Perhatian: ${currentTutorial.cautionText}`;
    setIsSpeakingGuide(true);
    TextToSpeechReader.speak(speech, () => setIsSpeakingGuide(false));
  };

  const handleToggleSurfaceOrderAudio = () => {
    if (isSpeakingSurface) {
      TextToSpeechReader.stop();
      setIsSpeakingSurface(false);
      return;
    }
    setIsSpeakingGuide(false);
    const surfaceSpeech = TOOTH_SURFACE_ORDER.map(
      (item) => `Urutan ${item.stepNumber}, ${item.surfaceName}, yaitu ${item.locationNote}. ${item.movementGuide}`
    ).join(' ');
    setIsSpeakingSurface(true);
    TextToSpeechReader.speak(
      `Urutan menyikat seluruh permukaan gigi yang benar. ${surfaceSpeech}`,
      () => setIsSpeakingSurface(false)
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner (Fresh Mint-Lime Pastel contrasting with Peach Brushing Logo) */}
      <div className="bg-gradient-to-r from-emerald-100 via-teal-50 to-lime-100 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 rounded-3xl p-5 sm:p-6 text-slate-950 dark:text-white border-2 border-emerald-300 dark:border-slate-700 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-18 sm:h-18 p-1.5 rounded-2xl border-2 border-violet-400 dark:border-slate-600 bg-violet-200 shadow-sm shrink-0">
              <div className="w-full h-full rounded-full overflow-hidden">
                <img
                  src={cardBrushingImg}
                  alt="Logo Sikat Gigi 2 Menit"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.18]"
                />
              </div>
            </div>
            <div className="min-w-0">
              <span className="text-sm sm:text-base font-extrabold text-emerald-800 dark:text-emerald-300 block leading-snug">
                Timer 4 Kuadran · Panduan &amp; Video
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-0.5 leading-snug">
                Sikat Gigi 2 Menit &amp; Tutorial 3 Teknik
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 max-w-xl">
                Ikuti timer 30 detik per kuadran dan pelajari gerakan yang benar lewat panduan langkah tertulis maupun video tutorial.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white/85 dark:bg-slate-800 p-1.5 rounded-2xl border border-emerald-300 dark:border-slate-700 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedSessionType('morning')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-extrabold rounded-xl transition-all cursor-pointer ${
                selectedSessionType === 'morning'
                  ? 'bg-amber-200 dark:bg-amber-300 text-slate-950 shadow-sm ring-1 ring-amber-400'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-amber-100 active:bg-amber-200 active:text-slate-950'
              }`}
            >
              ☀️ Pagi
            </button>
            <button
              type="button"
              onClick={() => setSelectedSessionType('night')}
              className={`px-3.5 py-2 text-xs sm:text-sm font-extrabold rounded-xl transition-all cursor-pointer ${
                selectedSessionType === 'night'
                  ? 'bg-emerald-200 dark:bg-emerald-300 text-slate-950 shadow-sm ring-1 ring-emerald-400'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-emerald-100 active:bg-emerald-200 active:text-slate-950'
              }`}
            >
              🌙 Malam
            </button>
          </div>
        </div>
      </div>

      {/* Systematic Guide: Urutan 3 Permukaan Gigi yang Harus Dibersihkan */}
      <div className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-amber-200/90 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-100 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-200 dark:bg-amber-300 text-slate-950 flex items-center justify-center shrink-0 border border-amber-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
                Urutan Menyikat Gigi yang Benar
              </span>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
                3 Permukaan Gigi yang Wajib Dibersihkan Berurutan
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Supaya tidak ada bagian yang terlewat, ikuti urutan mulai dari sisi luar, sisi dalam, lalu bagian kunyah.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleSurfaceOrderAudio}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition-colors cursor-pointer shrink-0 ${
              isSpeakingSurface
                ? 'bg-rose-500 text-white border-rose-500'
                : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-950 border-emerald-400 dark:bg-slate-800 dark:text-emerald-300 dark:border-slate-700'
            }`}
          >
            {isSpeakingSurface ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop Suara</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                <span>Dengar Urutan</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {TOOTH_SURFACE_ORDER.map((item, idx) => {
            const isSelected = activeSurfaceIndex === idx;
            const activeCls =
              idx === 0
                ? 'bg-amber-200 border-amber-500 dark:bg-amber-300 ring-1 ring-amber-400 shadow-xs'
                : idx === 1
                ? 'bg-emerald-200 border-emerald-500 dark:bg-emerald-300 ring-1 ring-emerald-400 shadow-xs'
                : 'bg-violet-200 border-violet-500 dark:bg-violet-300 ring-1 ring-violet-400 shadow-xs';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSurfaceIndex(idx)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? activeCls
                    : 'bg-stone-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:bg-amber-50 hover:border-amber-300 dark:hover:bg-slate-800'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold ${
                        isSelected
                          ? 'bg-slate-950 text-white'
                          : 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-600'
                      }`}
                    >
                      Urutan {item.stepNumber}
                    </span>
                    <span
                      className={`text-[11px] font-bold ${
                        isSelected ? 'text-slate-900' : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {idx === 0 ? '45° Merah → Putih' : idx === 1 ? 'Sapuan Keluar' : 'Maju-Mundur'}
                    </span>
                  </div>
                  <h4
                    className={`text-sm font-black leading-snug ${
                      isSelected ? 'text-slate-950' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {item.surfaceName}
                  </h4>
                  <p
                    className={`text-xs font-bold ${
                      isSelected ? 'text-slate-900' : 'text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    ({item.locationNote})
                  </p>
                  <p
                    className={`text-xs leading-relaxed ${
                      isSelected ? 'text-slate-900 font-medium' : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.movementGuide}
                  </p>
                </div>
                <div
                  className={`pt-2 border-t text-[11px] font-semibold leading-relaxed ${
                    isSelected
                      ? 'border-slate-900/15 text-slate-900'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Tips: {item.tip}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Zone Sandbox: Timer & Tutorial */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Live 2-Minute Timer & 4-Quadrant Mouth Visualizer */}
        <div className="lg:col-span-6 bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-emerald-200/90 dark:border-slate-800 shadow-xs flex flex-col items-center">
          <div className="w-full flex items-center justify-between gap-2 pb-3.5 border-b border-emerald-100 dark:border-slate-800">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 p-1 rounded-xl border-2 border-emerald-400 dark:border-slate-700 bg-emerald-200 shrink-0">
                <div className="w-full h-full rounded-full overflow-hidden">
                  <img
                    src={cardBrushingImg}
                    alt="Ikon Sesi 4 Kuadran"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.18]"
                  />
                </div>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                01. Sesi 4 Kuadran Mulut (120 Detik)
              </h3>
            </div>
            <span className="text-xs sm:text-sm font-extrabold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-slate-800 px-3 py-1 rounded-lg shrink-0">
              Kuadran {currentQuadrantIndex + 1} / 4
            </span>
          </div>

          {/* Interactive Mouth Quadrant Matrix */}
          <div className="relative my-6 w-full max-w-[300px] aspect-square rounded-full border-4 border-dashed border-amber-300 dark:border-slate-700 p-3 flex items-center justify-center bg-amber-50/50 dark:bg-slate-900/60">
            <div className="grid grid-cols-2 grid-rows-2 gap-2 w-full h-full">
              <div
                className={`p-3 rounded-tl-full flex flex-col items-center justify-center text-center transition-all duration-300 border ${
                  currentQuadrantIndex === 0 && isRunning
                    ? 'bg-emerald-600 text-white shadow-lg scale-102 ring-2 ring-emerald-300 border-emerald-400'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-amber-200 dark:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-bold uppercase">Kuadran 1</span>
                <span className="text-xs font-extrabold mt-0.5">Kanan Atas</span>
                <span className="text-[9px] opacity-80 mt-1">30 Detik</span>
              </div>

              <div
                className={`p-3 rounded-tr-full flex flex-col items-center justify-center text-center transition-all duration-300 border ${
                  currentQuadrantIndex === 1 && isRunning
                    ? 'bg-emerald-600 text-white shadow-lg scale-102 ring-2 ring-emerald-300 border-emerald-400'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-amber-200 dark:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-bold uppercase">Kuadran 2</span>
                <span className="text-xs font-extrabold mt-0.5">Kiri Atas</span>
                <span className="text-[9px] opacity-80 mt-1">30 Detik</span>
              </div>

              <div
                className={`p-3 rounded-bl-full flex flex-col items-center justify-center text-center transition-all duration-300 border ${
                  currentQuadrantIndex === 3 && isRunning
                    ? 'bg-emerald-600 text-white shadow-lg scale-102 ring-2 ring-emerald-300 border-emerald-400'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-amber-200 dark:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-bold uppercase">Kuadran 4</span>
                <span className="text-xs font-extrabold mt-0.5">Kanan Bawah</span>
                <span className="text-[9px] opacity-80 mt-1">30 Detik</span>
              </div>

              <div
                className={`p-3 rounded-br-full flex flex-col items-center justify-center text-center transition-all duration-300 border ${
                  currentQuadrantIndex === 2 && isRunning
                    ? 'bg-emerald-600 text-white shadow-lg scale-102 ring-2 ring-emerald-300 border-emerald-400'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-amber-200 dark:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-bold uppercase">Kuadran 3</span>
                <span className="text-xs font-extrabold mt-0.5">Kiri Bawah</span>
                <span className="text-[9px] opacity-80 mt-1">30 Detik</span>
              </div>
            </div>

            <div className="absolute inset-0 m-auto w-24 h-24 rounded-full bg-white dark:bg-slate-900 border-4 border-emerald-500 flex flex-col items-center justify-center shadow-md">
              <span className="text-xl font-black font-mono text-slate-900 dark:text-white tabular-nums">
                {formatTimerDigits(secondsRemaining)}
              </span>
              <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
                {isRunning ? `${quadrantSecondsLeft}s kuadran` : 'Durasi 2m'}
              </span>
            </div>
          </div>

          <div className="w-full p-4 rounded-2xl bg-emerald-50 dark:bg-slate-800/80 border border-emerald-200 dark:border-slate-700 text-center mb-5">
            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              {quadrants[currentQuadrantIndex].name}
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
              {quadrants[currentQuadrantIndex].instruction}
            </p>
            <span className="inline-block mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Sudut Bulu Sikat: {quadrants[currentQuadrantIndex].angle}
            </span>
          </div>

          <div className="flex items-center gap-3 w-full max-w-sm">
            <button
              type="button"
              onClick={toggleTimer}
              className={`flex-1 py-3 px-5 rounded-xl font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                isRunning
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 text-white'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" />
                  Jeda Sikat Gigi
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  {secondsRemaining === 0 ? 'Mulai Ulang 2 Menit' : 'Mulai Menyikat (2 Menit)'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={resetTimer}
              title="Reset ke awal"
              className="p-3 rounded-xl border border-amber-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {isCompleted && (
            <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>
                Hebat! Sesi menyikat gigi 2 menitmu tercatat ke riwayat harian &amp; streak bertambah!
              </span>
            </div>
          )}
        </div>

        {/* Right Zone: 3 Techniques Tutorial (Video + Interactive Written Steps) */}
        <div className="lg:col-span-6">
          <div className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-amber-200/90 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 p-1 rounded-xl border-2 border-orange-400 dark:border-slate-700 bg-orange-200 shrink-0">
                  <div className="w-full h-full rounded-lg overflow-hidden">
                    <img
                      src={brandLogoImg}
                      alt="Logo Tutorial Teknik GigiSehat"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-[1.14]"
                    />
                  </div>
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                    02. Tutorial 3 Teknik Menyikat Gigi
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    Pilih teknik dan pelajari lewat panduan tertulis atau tonton videonya:
                  </p>
                </div>
              </div>
            </div>

            {/* Technique Selector Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-stone-100 dark:bg-slate-800 rounded-xl">
              {(['vertical', 'horizontal', 'combination'] as const).map((tech) => {
                const isSelected = activeTechnique === tech;
                const activeClasses =
                  tech === 'vertical'
                    ? 'bg-amber-200 dark:bg-amber-300 text-slate-950 border-amber-500 shadow-xs'
                    : tech === 'horizontal'
                    ? 'bg-emerald-200 dark:bg-emerald-300 text-slate-950 border-emerald-500 shadow-xs'
                    : 'bg-violet-200 dark:bg-violet-300 text-slate-950 border-violet-500 shadow-xs';
                return (
                  <button
                    key={tech}
                    type="button"
                    onClick={() => setActiveTechnique(tech)}
                    className={`py-2 text-xs font-extrabold rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? activeClasses
                        : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-amber-100 hover:text-slate-950 active:bg-amber-200 active:text-slate-950 dark:hover:bg-slate-700 dark:hover:text-white'
                    }`}
                  >
                    {TECHNIQUE_TUTORIALS[tech].tabLabel}
                  </button>
                );
              })}
            </div>

            {/* Tutorial Format Switch: Panduan Tertulis vs Tutorial Video */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-extrabold">
                <button
                  type="button"
                  onClick={() => setTutorialMode('written')}
                  className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all cursor-pointer ${
                    tutorialMode === 'written'
                      ? 'bg-emerald-200 dark:bg-emerald-300 text-slate-950 border-emerald-500 shadow-xs'
                      : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-emerald-100 hover:text-slate-950 active:bg-emerald-200 active:text-slate-950'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Panduan Tertulis</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTutorialMode('video')}
                  className={`px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all cursor-pointer ${
                    tutorialMode === 'video'
                      ? 'bg-amber-200 dark:bg-amber-300 text-slate-950 border-amber-500 shadow-xs'
                      : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-amber-100 hover:text-slate-950 active:bg-amber-200 active:text-slate-950'
                  }`}
                >
                  <Youtube className="w-3.5 h-3.5" />
                  <span>Video Tutorial</span>
                </button>
              </div>

              {tutorialMode === 'written' && (
                <button
                  type="button"
                  onClick={handleToggleGuideAudio}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    isSpeakingGuide
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'bg-white dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  {isSpeakingGuide ? (
                    <>
                      <Square className="w-3 h-3 fill-current" />
                      <span>Stop Suara</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Dengar Panduan</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* MODE 1: PANDUAN TERTULIS INTERAKTIF */}
            {tutorialMode === 'written' && (
              <div className="space-y-3.5 animate-in fade-in">
                {/* Visual Stage */}
                <div className="rounded-2xl bg-gradient-to-b from-amber-50 to-emerald-50/70 dark:from-slate-800 dark:to-slate-800/50 border border-amber-200 dark:border-slate-700 p-4 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 bg-white dark:bg-slate-900 px-2.5 py-0.5 rounded-md border border-emerald-200 dark:border-slate-700 inline-block">
                      {currentTutorial.badge}
                    </span>
                    <h4 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                      {currentTutorial.title}
                    </h4>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      {currentTutorial.visualHint}
                    </p>
                  </div>

                  {/* Clean Custom SVG Tooth Technique Diagram (Non-blue Palette) */}
                  <div className="shrink-0 flex flex-col items-center">
                    {activeTechnique === 'vertical' && (
                      <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-slate-700 flex flex-col items-center justify-center shadow-2xs p-1.5">
                        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
                          <path d="M12 10c0-3 4-5 12-5s12 2 12 5c0 4-3 12-4 22-1 5-4 6-5 2l-3-8-3 8c-1 4-4 3-5-2-1-10-4-18-4-22z" fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />
                          <path d="M24 12v20m0-20l-4 4m4-4l4 4m-4 16l-4-4m4 4l4-4" stroke="#059669" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    )}
                    {activeTechnique === 'horizontal' && (
                      <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-slate-700 flex flex-col items-center justify-center shadow-2xs p-1.5">
                        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
                          <rect x="8" y="12" width="32" height="22" rx="7" fill="#d1fae5" stroke="#059669" strokeWidth="2.5" />
                          <path d="M13 23h22m-22 0l4-4m-4 4l4 4m18-4l-4-4m4 4l-4 4" stroke="#d97706" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    )}
                    {activeTechnique === 'combination' && (
                      <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-violet-300 dark:border-slate-700 flex flex-col items-center justify-center shadow-2xs p-1.5">
                        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
                          <circle cx="24" cy="24" r="17" fill="#ede9fe" stroke="#7c3aed" strokeWidth="2.5" strokeDasharray="4 2" />
                          <text x="24" y="28" textAnchor="middle" fill="#5b21b6" fontSize="13" fontWeight="900">45°</text>
                        </svg>
                      </div>
                    )}
                  </div>
                </div>

                {/* Clickable Step-by-Step Guide */}
                <div className="space-y-2">
                  {currentTutorial.steps.map((step, idx) => {
                    const isActive = activeStepIndex === idx;
                    const activeStepClass =
                      idx === 0
                        ? 'border-amber-500 bg-amber-200 dark:bg-amber-300 ring-1 ring-amber-400 shadow-xs'
                        : idx === 1
                        ? 'border-emerald-500 bg-emerald-200 dark:bg-emerald-300 ring-1 ring-emerald-400 shadow-xs'
                        : 'border-violet-500 bg-violet-200 dark:bg-violet-300 ring-1 ring-violet-400 shadow-xs';
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveStepIndex(idx)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer group ${
                          isActive
                            ? activeStepClass
                            : 'border-slate-200 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-800/50 hover:bg-amber-50 hover:border-amber-300 active:bg-amber-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5 ${
                              isActive
                                ? 'bg-slate-950 text-white'
                                : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="space-y-1">
                            <p
                              className={`text-sm font-extrabold ${
                                isActive
                                  ? 'text-slate-950'
                                  : 'text-slate-900 dark:text-white group-active:text-slate-950'
                              }`}
                            >
                              {step.title}
                            </p>
                            <p
                              className={`text-xs sm:text-sm leading-relaxed ${
                                isActive
                                  ? 'text-slate-900 font-medium'
                                  : 'text-slate-600 dark:text-slate-300 group-active:text-slate-900'
                              }`}
                            >
                              {step.detail}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Caution Box */}
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Perhatian:</strong> {currentTutorial.cautionText}
                  </span>
                </div>
              </div>
            )}

            {/* MODE 2: VIDEO TUTORIAL */}
            {tutorialMode === 'video' && (
              <div className="space-y-3.5 animate-in fade-in">
                <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-inner">
                  <iframe
                    src={`${currentTutorial.embedUrl}?rel=0`}
                    title={currentTutorial.videoTitle}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-slate-800/60 border border-rose-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-400 block">
                      {currentTutorial.videoChannel}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {currentTutorial.videoTitle}
                    </h4>
                  </div>

                  <a
                    href={currentTutorial.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                  >
                    <Youtube className="w-4 h-4" />
                    <span>Tonton di YouTube</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

