import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { sounds, TextToSpeechReader } from '../utils/soundEffects';
import { triggerVictoryShower } from '../utils/confetti';
import {
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Clock,
  Youtube,
  ExternalLink,
  BookOpen,
  Volume2,
  Square,
  AlertTriangle,
} from 'lucide-react';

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
        title: 'Ulangi di Sisi Dalam Gigi Depan (Mencungkil)',
        detail: 'Berdirikan gagang sikat secara tegak untuk bagian dalam gigi depan, lalu lakukan gerakan mencungkil lembut ke arah luar.',
      },
    ],
    cautionText: 'Jangan menyikat dari arah gigi ke gusi karena dapat mendorong plak masuk ke dalam kantung gusi!',
    videoTitle: 'Tutorial Gerakan Sikat Gigi Vertikal & Bagian Dalam (Kemenkes RI)',
    videoChannel: 'Direktorat Promosi Kesehatan Kemenkes RI',
    embedUrl: 'https://www.youtube-nocookie.com/embed/0k1WcWf4pP4',
    youtubeUrl: 'https://www.youtube.com/watch?v=0k1WcWf4pP4',
  },
  horizontal: {
    id: 'horizontal',
    tabLabel: '2. Horizontal',
    title: 'Teknik Horizontal (Maju-Mundur Pendek)',
    subtitle: 'Khusus permukaan kunyah (oklusal) gigi geraham belakang',
    badge: '↔ Maju-Mundur',
    visualLabel: 'Dataran Kunyah Geraham',
    visualHint: 'Mengeluarkan sisa makanan yang terjebak di lekukan geraham.',
    steps: [
      {
        title: 'Arahkan Bulu Sikat Tegak Lurus ke Permukaan Kunyah',
        detail: 'Buka mulut secukupnya dan tempelkan bulu sikat tepat di atas dataran kunyah gigi geraham (molar) paling belakang.',
      },
      {
        title: 'Gerakkan Maju-Mundur Pendek Secara Terkendali',
        detail: 'Lakukan gerakan maju-mundur pendek sekitar 8–10 kali dengan tekanan sedang agar bulu sikat masuk ke ceruk pit dan fisur.',
      },
      {
        title: 'Bilas & Lanjut ke Sisi Geraham Lainnya',
        detail: 'Pastikan keempat sisi geraham (kanan atas, kiri atas, kiri bawah, kanan bawah) mendapat giliran yang sama rata.',
      },
    ],
    cautionText: 'Jangan gunakan gerakan horizontal keras pada leher gigi depan karena bisa mengikis enamel (abrasi gigi) dan membuat ngilu!',
    videoTitle: 'Cara Membersihkan Permukaan Kunyah & Geraham Belakang',
    videoChannel: 'Edukasi Kesehatan Gigi Remaja (IDGAI)',
    embedUrl: 'https://www.youtube-nocookie.com/embed/0k1WcWf4pP4',
    youtubeUrl: 'https://www.youtube.com/watch?v=0k1WcWf4pP4',
  },
  combination: {
    id: 'combination',
    tabLabel: '3. Kombinasi',
    title: 'Teknik Kombinasi (Modified Bass 45°)',
    subtitle: 'Standar emas kedokteran gigi untuk remaja SMP (mengangkat plak 98%)',
    badge: '🌀 Sudut 45° & Putar',
    visualLabel: 'Getaran Halus + Sapuan Roll',
    visualHint: 'Membersihkan kantung gusi sekaligus permukaan gigi tanpa melukai.',
    steps: [
      {
        title: 'Miringkan Bulu Sikat 45° ke Arah Gusi',
        detail: 'Arahkan ujung bulu sikat membentuk sudut 45 derajat tepat di batas gusi sehingga ujung bulu lembut masuk ke saku gusi.',
      },
      {
        title: 'Getaran Memutar Kecil 10 Kali, Lalu Sapu Keluar',
        detail: 'Lakukan getaran melingkar halus di tempat selama 10 hitungan, kemudian akhiri dengan sapuan ke arah tepi kunyah gigi.',
      },
      {
        title: 'Kombinasikan dengan Gerakan Kunyah & Lidah',
        detail: 'Selesaikan permukaan kunyah dengan horizontal pendek, lalu gosok lembut permukaan lidah agar nafas tetap segar seharian.',
      },
    ],
    cautionText: 'Pilih bulu sikat bertipe Soft dan cukup tekan sekuat memegang pensil agar gusi tetap sehat dan tidak berdarah.',
    videoTitle: 'Demonstrasi Lengkap Teknik Sikat Gigi 2 Menit (Modified Bass)',
    videoChannel: 'Kementerian Kesehatan RI & Dokter Gigi',
    embedUrl: 'https://www.youtube-nocookie.com/embed/0k1WcWf4pP4',
    youtubeUrl: 'https://www.youtube.com/watch?v=0k1WcWf4pP4',
  },
};

export const BrushingInteractiveModule: React.FC<BrushingInteractiveModuleProps> = ({
  onLogBrushing,
  onUnlockAchievement,
}) => {
  const [activeTechnique, setActiveTechnique] = useState<'vertical' | 'horizontal' | 'combination'>('combination');
  const [tutorialMode, setTutorialMode] = useState<'written' | 'video'>('written');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isSpeakingGuide, setIsSpeakingGuide] = useState<boolean>(false);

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
    const stepsText = currentTutorial.steps
      .map((s, idx) => `Langkah ${idx + 1}: ${s.title}. ${s.detail}`)
      .join(' ');
    const speech = `${currentTutorial.title}. ${stepsText} Perhatian: ${currentTutorial.cautionText}`;
    setIsSpeakingGuide(true);
    TextToSpeechReader.speak(speech, () => setIsSpeakingGuide(false));
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-sky-500 to-blue-600 rounded-3xl p-5 sm:p-6 text-white shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full">
              Timer 4 Kuadran · Panduan & Video
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-2">
              Sikat Gigi 2 Menit & Tutorial 3 Teknik
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 mt-1 max-w-xl">
              Ikuti timer 30 detik per kuadran dan pelajari gerakan yang benar lewat panduan langkah tertulis maupun video tutorial.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-white/15 p-1.5 rounded-2xl border border-white/20 shrink-0">
            <button
              type="button"
              onClick={() => setSelectedSessionType('morning')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                selectedSessionType === 'morning'
                  ? 'bg-white text-sky-700 shadow-sm'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              ☀️ Pagi
            </button>
            <button
              type="button"
              onClick={() => setSelectedSessionType('night')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                selectedSessionType === 'night'
                  ? 'bg-white text-sky-700 shadow-sm'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              🌙 Malam
            </button>
          </div>
        </div>
      </div>

      {/* Main Two-Zone Sandbox: Timer & Tutorial */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Live 2-Minute Timer & 4-Quadrant Mouth Visualizer */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-sky-200 dark:border-slate-800 shadow-xs flex flex-col items-center">
          <div className="w-full flex items-center justify-between pb-3 border-b border-sky-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-500" />
              Sesi 4 Kuadran Mulut (120 Detik)
            </h3>
            <span className="text-xs font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
              Kuadran {currentQuadrantIndex + 1} / 4
            </span>
          </div>

          {/* Interactive Mouth Quadrant Matrix */}
          <div className="relative my-6 w-full max-w-[300px] aspect-square rounded-full border-4 border-dashed border-sky-200 dark:border-slate-800 p-3 flex items-center justify-center bg-sky-50/50 dark:bg-slate-900/60">
            <div className="grid grid-cols-2 grid-rows-2 gap-2 w-full h-full">
              <div
                className={`p-3 rounded-tl-full flex flex-col items-center justify-center text-center transition-all duration-300 border ${
                  currentQuadrantIndex === 0 && isRunning
                    ? 'bg-sky-500 text-white shadow-lg scale-102 ring-2 ring-sky-300 border-sky-400'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-sky-100 dark:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-bold uppercase">Kuadran 1</span>
                <span className="text-xs font-extrabold mt-0.5">Kanan Atas</span>
                <span className="text-[9px] opacity-80 mt-1">30 Detik</span>
              </div>

              <div
                className={`p-3 rounded-tr-full flex flex-col items-center justify-center text-center transition-all duration-300 border ${
                  currentQuadrantIndex === 1 && isRunning
                    ? 'bg-sky-500 text-white shadow-lg scale-102 ring-2 ring-sky-300 border-sky-400'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-sky-100 dark:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-bold uppercase">Kuadran 2</span>
                <span className="text-xs font-extrabold mt-0.5">Kiri Atas</span>
                <span className="text-[9px] opacity-80 mt-1">30 Detik</span>
              </div>

              <div
                className={`p-3 rounded-bl-full flex flex-col items-center justify-center text-center transition-all duration-300 border ${
                  currentQuadrantIndex === 3 && isRunning
                    ? 'bg-sky-500 text-white shadow-lg scale-102 ring-2 ring-sky-300 border-sky-400'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-sky-100 dark:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-bold uppercase">Kuadran 4</span>
                <span className="text-xs font-extrabold mt-0.5">Kanan Bawah</span>
                <span className="text-[9px] opacity-80 mt-1">30 Detik</span>
              </div>

              <div
                className={`p-3 rounded-br-full flex flex-col items-center justify-center text-center transition-all duration-300 border ${
                  currentQuadrantIndex === 2 && isRunning
                    ? 'bg-sky-500 text-white shadow-lg scale-102 ring-2 ring-sky-300 border-sky-400'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-sky-100 dark:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-bold uppercase">Kuadran 3</span>
                <span className="text-xs font-extrabold mt-0.5">Kiri Bawah</span>
                <span className="text-[9px] opacity-80 mt-1">30 Detik</span>
              </div>
            </div>

            <div className="absolute inset-0 m-auto w-24 h-24 rounded-full bg-white dark:bg-slate-900 border-4 border-sky-400 flex flex-col items-center justify-center shadow-md">
              <span className="text-xl font-black font-mono text-slate-900 dark:text-white tabular-nums">
                {formatTimerDigits(secondsRemaining)}
              </span>
              <span className="text-[9px] font-bold text-sky-600 dark:text-sky-400">
                {isRunning ? `${quadrantSecondsLeft}s kuadran` : 'Durasi 2m'}
              </span>
            </div>
          </div>

          <div className="w-full p-4 rounded-2xl bg-sky-50 dark:bg-slate-800/80 border border-sky-200 dark:border-slate-700 text-center mb-5">
            <p className="text-xs font-bold text-sky-700 dark:text-sky-300">
              {quadrants[currentQuadrantIndex].name}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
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
              className={`flex-1 py-3 px-5 rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                isRunning
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-sky-500 hover:bg-sky-600 text-white'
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
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {isCompleted && (
            <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>
                Hebat! Sesi menyikat gigi 2 menitmu tercatat ke riwayat harian & streak bertambah!
              </span>
            </div>
          )}
        </div>

        {/* Right Zone: 3 Techniques Tutorial (Video + Interactive Written Steps) */}
        <div className="lg:col-span-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-sky-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-500" />
                  Tutorial 3 Teknik Menyikat Gigi
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pilih teknik dan pelajari lewat panduan tertulis atau tonton videonya:
                </p>
              </div>
            </div>

            {/* Technique Selector Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {(['vertical', 'horizontal', 'combination'] as const).map((tech) => (
                <button
                  key={tech}
                  type="button"
                  onClick={() => setActiveTechnique(tech)}
                  className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    activeTechnique === tech
                      ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {TECHNIQUE_TUTORIALS[tech].tabLabel}
                </button>
              ))}
            </div>

            {/* Tutorial Format Switch: Panduan Tertulis vs Tutorial Video */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1 p-1 bg-sky-50 dark:bg-slate-800/80 rounded-xl border border-sky-200/80 dark:border-slate-700 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setTutorialMode('written')}
                  className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                    tutorialMode === 'written'
                      ? 'bg-sky-500 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Panduan Tertulis</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTutorialMode('video')}
                  className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                    tutorialMode === 'video'
                      ? 'bg-rose-500 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700'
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
                      : 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-slate-700 hover:bg-sky-50'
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
                <div className="rounded-2xl bg-gradient-to-b from-sky-50 to-blue-50/70 dark:from-slate-800 dark:to-slate-800/50 border border-sky-100 dark:border-slate-700 p-4 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 bg-white dark:bg-slate-900 px-2.5 py-0.5 rounded-md border border-sky-200 dark:border-slate-700 inline-block">
                      {currentTutorial.badge}
                    </span>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {currentTutorial.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {currentTutorial.visualHint}
                    </p>
                  </div>

                  {/* Clean Mini Diagram */}
                  <div className="shrink-0 flex flex-col items-center">
                    {activeTechnique === 'vertical' && (
                      <div className="text-center animate-bounce">
                        <div className="w-10 h-4 bg-rose-300 dark:bg-rose-800 rounded-t-md mx-auto"></div>
                        <div className="w-10 h-8 bg-white border-2 border-slate-300 rounded-b-md flex items-center justify-center text-[10px] font-bold text-slate-700">
                          ↕
                        </div>
                      </div>
                    )}
                    {activeTechnique === 'horizontal' && (
                      <div className="w-14 h-10 bg-white border-2 border-sky-300 rounded-lg flex items-center justify-center text-xs font-extrabold text-sky-600 shadow-2xs">
                        ↔
                      </div>
                    )}
                    {activeTechnique === 'combination' && (
                      <div className="w-12 h-12 rounded-full bg-white border-2 border-sky-400 flex items-center justify-center text-xs font-black text-sky-600 shadow-xs">
                        45°
                      </div>
                    )}
                  </div>
                </div>

                {/* Clickable Step-by-Step Guide */}
                <div className="space-y-2">
                  {currentTutorial.steps.map((step, idx) => {
                    const isActive = activeStepIndex === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveStepIndex(idx)}
                        className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                          isActive
                            ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/40 ring-1 ring-sky-400/40'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-sky-300'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5 ${
                              isActive
                                ? 'bg-sky-500 text-white'
                                : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              {step.title}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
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

                <div className="p-4 rounded-2xl bg-sky-50/70 dark:bg-slate-800/60 border border-sky-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-sky-600 dark:text-sky-400 block">
                      {currentTutorial.videoChannel}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {currentTutorial.videoTitle}
                    </h4>
                  </div>

                  <button
                    type="button"
                    onClick={() => window.open(currentTutorial.youtubeUrl, '_blank', 'noopener,noreferrer')}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                  >
                    <Youtube className="w-4 h-4" />
                    <span>Tonton di YouTube</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

