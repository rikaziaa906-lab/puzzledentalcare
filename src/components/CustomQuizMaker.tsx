import React, { useState, useRef, useEffect } from 'react';
import { CustomQuizQuestion, UserProfile } from '../types';
import { sounds, TextToSpeechReader } from '../utils/soundEffects';
import { triggerConfetti, triggerVictoryShower } from '../utils/confetti';
import {
  PlusCircle,
  Play,
  HelpCircle,
  Edit2,
  Trash2,
  CheckCircle2,
  Sparkles,
  Award,
  BookOpen,
  ArrowRight,
  RotateCcw,
  Download,
  Upload,
  User,
  Star,
  Tag,
  AlertCircle,
  X,
  Trophy,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
  FileAudio,
  Headphones,
  Radio,
} from 'lucide-react';
import quizLogoImg from '../assets/images/icon_dental_quiz_coral_1796963848094.jpg';
import teenMascotImg from '../assets/images/teen_mascot_smile_flat_1796962674715.jpg';

interface CustomQuizMakerProps {
  user: UserProfile;
  customQuizzes: CustomQuizQuestion[];
  onSaveQuizzes: (quizzes: CustomQuizQuestion[]) => void;
  onAddScore: (points: number, stars: number) => void;
  onUnlockAchievement: (badgeId: string) => void;
  isOperator?: boolean;
  onOpenMaterial?: (topic: string) => void;
}

export const CustomQuizMaker: React.FC<CustomQuizMakerProps> = ({
  user,
  customQuizzes,
  onSaveQuizzes,
  onAddScore,
  onUnlockAchievement,
  isOperator = false,
  onOpenMaterial,
}) => {
  // Navigation tabs: 'list' | 'create' | 'play'
  // Students are strictly locked to 'play' mode; only Operator sees 'list' and 'create'
  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'play'>(isOperator ? 'list' : 'play');

  useEffect(() => {
    if (!isOperator && activeTab !== 'play') {
      setActiveTab('play');
    }
  }, [isOperator, activeTab]);

  // Form State for creating/editing
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [formQuestion, setFormQuestion] = useState('');
  const [formOptionA, setFormOptionA] = useState('');
  const [formOptionB, setFormOptionB] = useState('');
  const [formOptionC, setFormOptionC] = useState('');
  const [formOptionD, setFormOptionD] = useState('');
  const [formCorrectIndex, setFormCorrectIndex] = useState<number>(0);
  const [formExplanation, setFormExplanation] = useState('');
  const [formHint, setFormHint] = useState('');
  const [formCategory, setFormCategory] = useState('Kebiasaan Sikat Gigi');
  const [formAuthor, setFormAuthor] = useState(user.name);
  const [formRewardPoints, setFormRewardPoints] = useState(100);
  const [formLinkedLevel, setFormLinkedLevel] = useState<number | null>(null);
  const [formRelatedMaterialTopic, setFormRelatedMaterialTopic] = useState('');
  const [formMaterialSummary, setFormMaterialSummary] = useState('');

  // Audio Recording & Upload State
  const [formAudioNarrationUrl, setFormAudioNarrationUrl] = useState<string>('');
  const [formAudioType, setFormAudioType] = useState<'recorded' | 'uploaded' | 'tts'>('recorded');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordSeconds, setRecordSeconds] = useState<number>(0);
  const [recordingError, setRecordingError] = useState<string | null>(null);

  // Active playing audio state
  const [activePlayingQuizId, setActivePlayingQuizId] = useState<string | null>(null);
  const currentAudioElementRef = useRef<HTMLAudioElement | null>(null);

  // MediaRecorder refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Play Mode State
  const [playIndex, setPlayIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [totalEarnedPoints, setTotalEarnedPoints] = useState<number>(0);
  const [isQuizCompleted, setIsQuizCompleted] = useState<boolean>(false);

  // Inline feedback & delete confirmation (replaces alert/confirm)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Categories list
  const categoryOptions = [
    'Kebiasaan Sikat Gigi',
    'Alat Kesehatan Gigi',
    'Nutrisi & Makanan',
    'Anatomi Gigi',
    'Pemeriksaan Dokter Gigi',
    'Umum / Fun Trivia',
  ];

  // Cleanup audio on unmount or tab change
  useEffect(() => {
    return () => {
      stopPlayingAudio();
      stopRecording();
    };
  }, [activeTab]);

  const stopPlayingAudio = () => {
    if (currentAudioElementRef.current) {
      currentAudioElementRef.current.pause();
      currentAudioElementRef.current = null;
    }
    TextToSpeechReader.stop();
    setActivePlayingQuizId(null);
  };

  const handleTogglePlayAudio = (quizId: string, questionText: string, audioUrl?: string) => {
    // If clicked on currently playing audio, stop it
    if (activePlayingQuizId === quizId) {
      stopPlayingAudio();
      return;
    }

    stopPlayingAudio();
    setActivePlayingQuizId(quizId);

    if (audioUrl) {
      const audio = new Audio(audioUrl);
      currentAudioElementRef.current = audio;
      audio.onended = () => {
        setActivePlayingQuizId(null);
        currentAudioElementRef.current = null;
      };
      audio.onerror = () => {
        // Fallback to TTS if custom audio file fails
        TextToSpeechReader.speak(questionText, () => {
          setActivePlayingQuizId(null);
        });
      };
      audio.play().catch(() => {
        TextToSpeechReader.speak(questionText, () => {
          setActivePlayingQuizId(null);
        });
      });
    } else {
      // Automatic Indonesian Text-to-Speech
      TextToSpeechReader.speak(questionText, () => {
        setActivePlayingQuizId(null);
      });
    }
  };

  // Audio Recording functions
  const startRecording = async () => {
    try {
      setRecordingError(null);
      stopPlayingAudio();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          setFormAudioNarrationUrl(base64Audio);
          setFormAudioType('recorded');
          sounds.playMoveSound();
        };
        reader.readAsDataURL(audioBlob);

        // Stop all mic tracks
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordSeconds(0);
      sounds.playMoveSound();

      recordTimerRef.current = setInterval(() => {
        setRecordSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error(err);
      setRecordingError('Izin mikrofon tidak diberikan atau perangkat tidak mendukung rekaman audio.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
    }
  };

  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 380 * 1024) {
      setRecordingError('Ukuran file audio maksimal 380 KB agar dapat disinkronkan ke seluruh siswa.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setRecordingError(null);
      setFormAudioNarrationUrl(event.target?.result as string);
      setFormAudioType('uploaded');
      sounds.playMoveSound();
    };
    reader.readAsDataURL(file);
  };

  const handleStartCreate = () => {
    stopPlayingAudio();
    stopRecording();
    setEditingQuizId(null);
    setFormQuestion('');
    setFormOptionA('');
    setFormOptionB('');
    setFormOptionC('');
    setFormOptionD('');
    setFormCorrectIndex(0);
    setFormExplanation('');
    setFormHint('');
    setFormCategory('Kebiasaan Sikat Gigi');
    setFormAuthor(user.name);
    setFormRewardPoints(100);
    setFormLinkedLevel(null);
    setFormRelatedMaterialTopic('Kebiasaan Sikat Gigi Pagi & Malam');
    setFormMaterialSummary('Sikat gigi minimal 2 menit dua kali sehari dengan pasta berfluoride.');
    setFormAudioNarrationUrl('');
    setFormAudioType('recorded');
    setRecordingError(null);
    setActiveTab('create');
  };

  const handleStartEdit = (quiz: CustomQuizQuestion) => {
    stopPlayingAudio();
    stopRecording();
    setEditingQuizId(quiz.id);
    setFormQuestion(quiz.question);
    setFormOptionA(quiz.options[0] || '');
    setFormOptionB(quiz.options[1] || '');
    setFormOptionC(quiz.options[2] || '');
    setFormOptionD(quiz.options[3] || '');
    setFormCorrectIndex(quiz.correctIndex);
    setFormExplanation(quiz.explanation);
    setFormHint(quiz.hint);
    setFormCategory(quiz.category);
    setFormAuthor(quiz.author);
    setFormRewardPoints(quiz.rewardPoints || 100);
    setFormLinkedLevel(quiz.linkedLevelId ?? null);
    setFormRelatedMaterialTopic(quiz.relatedMaterialTopic || quiz.category);
    setFormMaterialSummary(quiz.materialSummary || '');
    setFormAudioNarrationUrl(quiz.audioNarrationUrl || '');
    setFormAudioType(quiz.audioNarrationType || (quiz.audioNarrationUrl ? 'recorded' : 'tts'));
    setRecordingError(null);
    setFormError(null);
    setActiveTab('create');
  };

  const handleConfirmDelete = (id: string) => {
    const updated = customQuizzes.filter((q) => q.id !== id);
    onSaveQuizzes(updated);
    setPendingDeleteId(null);
    setStatusNotice({ type: 'success', text: 'Soal kuis berhasil dihapus.' });
    sounds.playMoveSound();
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formQuestion.trim() || !formOptionA.trim() || !formOptionB.trim() || !formOptionC.trim() || !formOptionD.trim()) {
      setFormError('Mohon lengkapi pertanyaan dan seluruh 4 pilihan jawaban.');
      return;
    }
    setFormError(null);

    const newQuiz: CustomQuizQuestion = {
      id: editingQuizId || `cq-${Date.now()}`,
      question: formQuestion.trim(),
      options: [formOptionA.trim(), formOptionB.trim(), formOptionC.trim(), formOptionD.trim()],
      correctIndex: formCorrectIndex,
      explanation: formExplanation.trim() || 'Jawaban ini tepat berdasarkan prinsip kesehatan gigi dan mulut remaja.',
      hint: formHint.trim() || 'Pikirkan kebiasaan sehat sehari-hari.',
      category: formCategory,
      author: formAuthor.trim() || user.name,
      createdAt: new Date().toISOString().split('T')[0],
      rewardPoints: Number(formRewardPoints) || 100,
      linkedLevelId: formLinkedLevel,
      relatedMaterialTopic: formRelatedMaterialTopic.trim() || formCategory,
      materialSummary: formMaterialSummary.trim() || formExplanation.trim() || 'Kesehatan gigi terjaga dengan pembersihan plak secara menyeluruh dan rutin.',
      audioNarrationUrl: formAudioNarrationUrl.trim() || undefined,
      audioNarrationType: formAudioNarrationUrl ? formAudioType : undefined,
    };

    let updatedList: CustomQuizQuestion[];
    if (editingQuizId) {
      updatedList = customQuizzes.map((q) => (q.id === editingQuizId ? newQuiz : q));
    } else {
      updatedList = [newQuiz, ...customQuizzes];
    }

    onSaveQuizzes(updatedList);
    sounds.playCorrectSound();
    triggerConfetti();
    onUnlockAchievement('ach-quiz-master');
    setStatusNotice({
      type: 'success',
      text: editingQuizId ? 'Perubahan soal berhasil disimpan.' : 'Soal kuis baru berhasil ditambahkan ke bank soal.',
    });
    setActiveTab('list');
  };

  // Play Mode Functions
  const handleStartPlay = () => {
    if (customQuizzes.length === 0) return;
    stopPlayingAudio();
    setPlayIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setShowHint(false);
    setCorrectCount(0);
    setTotalEarnedPoints(0);
    setIsQuizCompleted(false);
    setActiveTab('play');
  };

  const handleSelectOptionInPlay = (idx: number) => {
    if (isAnswered) return;
    setSelectedOption(idx);
    setIsAnswered(true);

    const currentQuiz = customQuizzes[playIndex];
    const isCorrect = idx === currentQuiz.correctIndex;

    if (isCorrect) {
      sounds.playCorrectSound();
      setCorrectCount((prev) => prev + 1);
      const points = currentQuiz.rewardPoints || 100;
      setTotalEarnedPoints((prev) => prev + points);
      onAddScore(points, Math.max(1, Math.floor(points / 50)));
    } else {
      sounds.playWrongSound();
    }
  };

  const handleNextPlayQuestion = () => {
    stopPlayingAudio();
    if (playIndex + 1 < customQuizzes.length) {
      setPlayIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setShowHint(false);
    } else {
      setIsQuizCompleted(true);
      sounds.playVictorySound();
      triggerVictoryShower();
    }
  };

  // Export / Import JSON
  const handleExportQuizzes = () => {
    const dataStr = JSON.stringify(customQuizzes, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `soal_kuis_gigisehat_${user.name.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportQuizzes = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].question) {
          onSaveQuizzes(parsed);
          sounds.playCorrectSound();
          triggerConfetti();
          setStatusNotice({ type: 'success', text: `Berhasil mengimpor ${parsed.length} soal kuis!` });
        } else {
          setStatusNotice({ type: 'error', text: 'Format file kuis JSON tidak sesuai.' });
        }
      } catch {
        setStatusNotice({ type: 'error', text: 'File JSON tidak valid atau rusak.' });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-3xl p-6 text-slate-950 dark:text-white shadow-sm bg-gradient-to-r from-emerald-100 via-lime-50 to-amber-100 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-2 border-emerald-300 dark:border-slate-700">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-18 sm:h-18 p-1 rounded-full border-2 border-amber-400 dark:border-slate-600 bg-amber-200 shadow-sm shrink-0">
              <div className="w-full h-full rounded-full overflow-hidden">
                <img
                  src={quizLogoImg}
                  alt="Logo Kuis GigiSehat"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.16]"
                />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="text-sm sm:text-base font-extrabold text-emerald-800 dark:text-emerald-300 leading-snug">
                  {isOperator ? 'Mode Operator / TGM Aktif' : '01. Tantangan Kuis Kesehatan Gigi'}
                </span>
                {isOperator && (
                  <span className="text-xs font-extrabold bg-amber-400 text-slate-950 px-3 py-0.5 rounded-full">
                    Akses Kunci Jawaban &amp; Bank Soal
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-black leading-snug text-slate-950 dark:text-white">
                {isOperator
                  ? 'Kelola Bank Soal, Kunci Jawaban & Narasi Audio'
                  : 'Tantangan Kuis Kebersihan Gigi & Mulut'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 max-w-xl">
                {isOperator
                  ? 'Lihat seluruh kunci jawaban kuis, buat soal baru, rekam narasi lisan mikrofon, atau unggah audio rekaman untuk siswa.'
                  : 'Dengarkan narasi audio soal secara lisan, pilih jawaban yang paling tepat, dan pelajari materi terkaitnya!'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isOperator ? (
              <>
                <button
                  type="button"
                  onClick={handleStartCreate}
                  className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 text-white" />
                  Buat Soal Baru
                </button>

                {customQuizzes.length > 0 && (
                  <button
                    type="button"
                    onClick={handleStartPlay}
                    className="py-2.5 px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-slate-950" />
                    Uji Coba Kuis ({customQuizzes.length})
                  </button>
                )}
              </>
            ) : (
              customQuizzes.length > 0 && (
                <button
                  type="button"
                  onClick={handleStartPlay}
                  className="py-2.5 px-5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  Mulai Tantangan Kuis ({customQuizzes.length} Soal)
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs (HANYA DITAMPILKAN KEPADA OPERATOR) */}
      {isOperator && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFDF9] dark:bg-slate-900 p-3 rounded-2xl border border-amber-200/90 dark:border-slate-800 shadow-xs">
          <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveTab('list')}
              className={`px-3 py-1.5 rounded-lg font-extrabold transition-colors cursor-pointer ${
                activeTab === 'list'
                  ? 'bg-amber-200 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-amber-100 hover:text-slate-950'
              }`}
            >
              📋 Bank Soal Kuis ({customQuizzes.length})
            </button>
            <button
              onClick={() => setActiveTab('create')}
              className={`px-3 py-1.5 rounded-lg font-extrabold transition-colors cursor-pointer ${
                activeTab === 'create'
                  ? 'bg-violet-200 text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-violet-100 hover:text-slate-950'
              }`}
            >
              ✏️ {editingQuizId ? 'Edit Soal' : 'Form Buat Soal'}
            </button>
            {customQuizzes.length > 0 && (
              <button
                onClick={() => setActiveTab('play')}
                className={`px-3 py-1.5 rounded-lg font-extrabold transition-colors cursor-pointer ${
                  activeTab === 'play'
                    ? 'bg-emerald-200 text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-emerald-100 hover:text-slate-950'
                }`}
              >
                🎮 Mainkan Kuis Lisan
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportQuizzes}
              title="Unduh file soal kuis untuk dibagikan"
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl border border-amber-200 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden sm:inline">Ekspor Soal</span>
            </button>

            <label className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-emerald-500" />
              <span className="hidden sm:inline">Impor Soal</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportQuizzes}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}

      {/* Inline Status Notice (replaces window.alert) */}
      {statusNotice && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-2 ${
            statusNotice.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <span>{statusNotice.text}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TAB 1: LIST BANK SOAL & KUNCI JAWABAN (OPERATOR ONLY) */}
      {isOperator && activeTab === 'list' && (
        <div className="space-y-4">
          {customQuizzes.length === 0 ? (
            <div className="p-12 text-center bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl border border-amber-200/90 dark:border-slate-800 space-y-3">
              <div className="w-18 h-18 p-1 mx-auto rounded-full border-2 border-emerald-400 bg-emerald-200">
                <div className="w-full h-full rounded-full overflow-hidden">
                  <img
                    src={quizLogoImg}
                    alt="Logo Buat Soal Gigi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.16]"
                  />
                </div>
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Belum Ada Soal Kuis Buatan Sendiri
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                Buatlah soal kuis pertamamu lengkap dengan rekaman narasi suara agar teman-temanmu dapat mendengarkan secara lisan!
              </p>
              <button
                type="button"
                onClick={handleStartCreate}
                className="mt-2 py-2.5 px-5 bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Mulai Buat Soal Sekarang
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Rekap Kunci Jawaban Cepat (Khusus Operator) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-extrabold text-amber-900 dark:text-amber-200">
                    Rekap Kunci Jawaban Kuis (Hanya Terlihat oleh Operator)
                  </span>
                  <span className="text-xs font-extrabold text-amber-700 dark:text-amber-300 font-mono">
                    {customQuizzes.length} Soal
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {customQuizzes.map((q, idx) => (
                    <span
                      key={q.id}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 text-[11px] font-mono font-bold text-slate-800 dark:text-slate-200"
                    >
                      {idx + 1}. {String.fromCharCode(65 + q.correctIndex)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customQuizzes.map((quiz, index) => {
                const isPlayingThis = activePlayingQuizId === quiz.id;
                const hasCustomAudio = Boolean(quiz.audioNarrationUrl);

                return (
                  <div
                    key={quiz.id}
                    className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-5 border border-amber-200/90 dark:border-slate-800 shadow-xs flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] gap-2">
                        <span className="font-bold text-violet-800 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60 px-2.5 py-0.5 rounded-full border border-violet-200 dark:border-violet-800 truncate">
                          {quiz.category}
                        </span>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {hasCustomAudio ? (
                            <span className="font-semibold text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                              <Mic className="w-3 h-3 text-emerald-500" />
                              {quiz.audioNarrationType === 'recorded' ? 'Rekaman Suara' : 'File Audio'}
                            </span>
                          ) : (
                            <span className="font-medium text-[10px] text-slate-400 flex items-center gap-1">
                              <Volume2 className="w-3 h-3" />
                              TTS Otomatis
                            </span>
                          )}
                          <span className="text-slate-400 dark:text-slate-500">·</span>
                          <span className="text-slate-400 dark:text-slate-500 text-[10px]">
                            {quiz.author}
                          </span>
                        </div>
                      </div>

                      {/* Question Header & Audio Button */}
                      <div className="flex items-start justify-between gap-3 pt-1">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-relaxed flex-1">
                          {index + 1}. {quiz.question}
                        </h4>

                        {/* Listen Button */}
                        <button
                          type="button"
                          onClick={() =>
                            handleTogglePlayAudio(
                              quiz.id,
                              quiz.question,
                              quiz.audioNarrationUrl
                            )
                          }
                          className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                            isPlayingThis
                              ? 'bg-amber-500 text-white border-amber-500 ring-2 ring-amber-300'
                              : 'border-amber-300 dark:border-slate-700 bg-amber-50 dark:bg-slate-800 text-amber-900 dark:text-amber-300 hover:bg-amber-100'
                          }`}
                          title="Dengarkan pertanyaan secara lisan"
                        >
                          {isPlayingThis ? (
                            <>
                              <Square className="w-3.5 h-3.5 fill-white" />
                              <span className="text-[11px]">Hentikan</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5 text-amber-600" />
                              <span className="text-[11px]">Dengar</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Options Preview */}
                      <div className="space-y-1.5 pt-1">
                        {quiz.options.map((opt, optIdx) => {
                          const isCorrect = optIdx === quiz.correctIndex;
                          return (
                            <div
                              key={optIdx}
                              className={`p-2 rounded-xl text-xs flex items-center justify-between gap-2 ${
                                isCorrect
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-semibold'
                                  : 'bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <span className="w-5 h-5 rounded-md bg-white dark:bg-slate-700 flex items-center justify-center font-bold text-[10px] text-slate-500 shrink-0">
                                  {String.fromCharCode(65 + optIdx)}
                                </span>
                                <span>{opt}</span>
                              </span>
                              {isCorrect && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-1.5 py-0.5 rounded-md shrink-0">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                  Kunci
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {quiz.explanation && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 italic pt-1 bg-amber-50/60 dark:bg-slate-800/40 p-2 rounded-lg">
                          💡 <strong>Pembahasan:</strong> {quiz.explanation}
                        </p>
                      )}
                    </div>

                    {/* Actions Strip */}
                    <div className="pt-3 border-t border-amber-100 dark:border-slate-800 flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-600 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        +{quiz.rewardPoints || 100} Poin
                      </span>

                      <div className="flex items-center gap-1.5">
                        {pendingDeleteId === quiz.id ? (
                          <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-2 py-1 rounded-xl">
                            <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">Hapus?</span>
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(quiz.id)}
                              className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 cursor-pointer"
                            >
                              Ya
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(quiz)}
                              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-slate-800 hover:text-amber-700 transition-colors flex items-center gap-1 font-semibold cursor-pointer"
                              title="Edit soal ini"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(quiz.id)}
                              className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                              title="Hapus soal ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FORM CREATE / EDIT SOAL (OPERATOR ONLY) */}
      {isOperator && activeTab === 'create' && (
        <div className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-amber-200/90 dark:border-slate-800 shadow-xs max-w-3xl mx-auto space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-amber-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-violet-600" />
                {editingQuizId ? 'Edit Soal Kuis & Narasi Audio' : 'Rancang Pertanyaan Kuis & Narasi Lisan Baru'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gunakan bahasa yang santai dan kamu dapat merekam suaramu sendiri sebagai narator pertanyaan!
              </p>
            </div>

            <button
              onClick={() => {
                stopRecording();
                stopPlayingAudio();
                setActiveTab('list');
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmitForm} className="space-y-5">
            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            {/* Question Text */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Pertanyaan Kuis *
              </label>
              <textarea
                required
                rows={3}
                value={formQuestion}
                onChange={(e) => setFormQuestion(e.target.value)}
                placeholder="Contoh: Mengapa kita harus menyikat gigi dari arah gusi ke arah gigi (merah ke putih)?"
                className="w-full px-4 py-3 rounded-2xl border border-amber-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* AUDIO NARRATION RECORDER & UPLOADER SECTION */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-50 to-rose-50 dark:from-slate-800/80 dark:to-slate-800 border border-amber-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Mic className="w-4 h-4 text-rose-600" />
                    Rekam atau Unggah Narasi Audio Pertanyaan (Lisan)
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Siswa dapat mendengarkan pertanyaan secara lisan saat bermain kuis.
                  </p>
                </div>

                {formAudioNarrationUrl && (
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full flex items-center gap-1 self-start sm:self-auto">
                    ✓ Audio Tersedia ({formAudioType === 'recorded' ? 'Hasil Rekaman' : 'File Unggahan'})
                  </span>
                )}
              </div>

              {/* Action Buttons: Record & Upload */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {/* Record Button */}
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="py-2 px-3.5 bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Rekam Suara (Mikrofon)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="py-2 px-3.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 animate-pulse cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-white" />
                    <span>
                      Hentikan Rekaman ({String(Math.floor(recordSeconds / 60)).padStart(2, '0')}:
                      {String(recordSeconds % 60).padStart(2, '0')})
                    </span>
                  </button>
                )}

                {/* Upload Audio File */}
                <label className="py-2 px-3.5 bg-white dark:bg-slate-700 border border-amber-200 dark:border-slate-600 hover:bg-amber-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer">
                  <FileAudio className="w-3.5 h-3.5 text-violet-600" />
                  <span>Unggah File Audio (.mp3, .wav, .m4a)</span>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleAudioFileUpload}
                    className="hidden"
                  />
                </label>

                {/* Test Listen / Play button */}
                <button
                  type="button"
                  onClick={() =>
                    handleTogglePlayAudio(
                      'form-preview',
                      formQuestion || 'Ini adalah contoh pengucapan pertanyaan kuis.',
                      formAudioNarrationUrl
                    )
                  }
                  className="py-2 px-3.5 bg-amber-100 dark:bg-slate-800 text-amber-950 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-slate-700 border border-amber-300 dark:border-slate-600 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  {activePlayingQuizId === 'form-preview' ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                      <span>Hentikan Audio</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-amber-700" />
                      <span>
                        {formAudioNarrationUrl
                          ? 'Dengarkan Rekaman'
                          : 'Uji Suara Narator (TTS)'}
                      </span>
                    </>
                  )}
                </button>

                {/* Clear audio button */}
                {formAudioNarrationUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      stopPlayingAudio();
                      setFormAudioNarrationUrl('');
                    }}
                    className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors"
                    title="Hapus rekaman audio ini"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {recordingError && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium pt-1">
                  ⚠️ {recordingError}
                </p>
              )}
            </div>

            {/* 4 Options and Select Correct Answer */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                4 Pilihan Jawaban & Tentukan Kunci Jawaban yang Benar *
              </label>

              {[
                { label: 'A', value: formOptionA, setter: setFormOptionA, idx: 0 },
                { label: 'B', value: formOptionB, setter: setFormOptionB, idx: 1 },
                { label: 'C', value: formOptionC, setter: setFormOptionC, idx: 2 },
                { label: 'D', value: formOptionD, setter: setFormOptionD, idx: 3 },
              ].map((opt) => (
                <div
                  key={opt.label}
                  className={`flex items-center gap-2 p-2.5 rounded-2xl border transition-all ${
                    formCorrectIndex === opt.idx
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                  }`}
                >
                  <label className="flex items-center gap-1.5 cursor-pointer px-2 py-1 text-xs font-bold">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={formCorrectIndex === opt.idx}
                      onChange={() => setFormCorrectIndex(opt.idx)}
                      className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="text-slate-700 dark:text-slate-300 font-mono">
                      {opt.label}.
                    </span>
                  </label>

                  <input
                    type="text"
                    required
                    value={opt.value}
                    onChange={(e) => opt.setter(e.target.value)}
                    placeholder={`Ketik pilihan jawaban ${opt.label}...`}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                  />

                  {formCorrectIndex === opt.idx && (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/60 px-2 py-1 rounded-lg shrink-0">
                      ✓ Jawaban Benar
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Explanation & Hint */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Penjelasan Singkat (Muncul saat selesai dijawab)
                </label>
                <textarea
                  rows={2}
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  placeholder="Contoh: Karena gerakan ini efektif mengeluarkan kotoran dari celah gigi tanpa melukai gusi."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Petunjuk Bantuan (Hint untuk siswa yang kesulitan)
                </label>
                <textarea
                  rows={2}
                  value={formHint}
                  onChange={(e) => setFormHint(e.target.value)}
                  placeholder="Contoh: Ingat warna gusi itu merah dan gigi itu putih!"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            {/* Educational Material Linking & Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-900">
              <div>
                <label className="block text-xs font-bold text-violet-900 dark:text-violet-200 mb-1.5 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  Topik Materi Terkait (Rujukan)
                </label>
                <input
                  type="text"
                  value={formRelatedMaterialTopic}
                  onChange={(e) => setFormRelatedMaterialTopic(e.target.value)}
                  placeholder="Contoh: Teknik Menyikat Gigi 2 Menit & Pencegahan Karang Gigi"
                  className="w-full px-3 py-2 rounded-xl border border-violet-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-violet-900 dark:text-violet-200 mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  Rangkuman Konsep Materi (Muncul saat salah jawab)
                </label>
                <textarea
                  rows={2}
                  value={formMaterialSummary}
                  onChange={(e) => setFormMaterialSummary(e.target.value)}
                  placeholder="Contoh: Sikat gigi 2x sehari pagi setelah sarapan dan malam sebelum tidur mencegah penumpukan plak."
                  className="w-full px-3 py-2 rounded-xl border border-violet-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            {/* Metadata (Category, Author, Reward Points) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Kategori Materi
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Pembuat Soal
                </label>
                <input
                  type="text"
                  value={formAuthor}
                  onChange={(e) => setFormAuthor(e.target.value)}
                  placeholder="Nama Siswa / Guru"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Hadiah Poin
                </label>
                <input
                  type="number"
                  min={20}
                  max={500}
                  step={10}
                  value={formRewardPoints}
                  onChange={(e) => setFormRewardPoints(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="pt-3 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 py-3 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {editingQuizId ? 'Simpan Perubahan Soal' : 'Terbitkan Soal ke Bank Kuis'}
              </button>

              <button
                type="button"
                onClick={() => {
                  stopRecording();
                  stopPlayingAudio();
                  setActiveTab('list');
                }}
                className="py-3 px-5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: PLAY / TEST CUSTOM QUIZZES CHALLENGE */}
      {activeTab === 'play' && customQuizzes.length > 0 && (
        <div className="max-w-2xl mx-auto bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-amber-200/90 dark:border-slate-800 shadow-md">
          {!isQuizCompleted ? (
            <div className="space-y-6">
              {/* Header Progress */}
              <div className="flex items-center justify-between pb-3 border-b border-amber-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-11 h-11 p-0.5 rounded-full border-2 border-emerald-400 dark:border-slate-700 bg-emerald-200 shrink-0">
                    <div className="w-full h-full rounded-full overflow-hidden">
                      <img
                        src={quizLogoImg}
                        alt="Ikon Soal Kuis"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover scale-[1.16]"
                      />
                    </div>
                  </div>
                  <span className="text-sm sm:text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                    Soal {playIndex + 1} dari {customQuizzes.length}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    Benar: {correctCount}
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-amber-600 flex items-center gap-1 font-mono">
                    <Star className="w-4 h-4 fill-amber-400" />
                    +{totalEarnedPoints} Pts
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2.5 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 via-emerald-500 to-lime-500 transition-all duration-300 rounded-full"
                  style={{ width: `${((playIndex + 1) / customQuizzes.length) * 100}%` }}
                ></div>
              </div>

              {/* Current Question & Audio Narration Trigger */}
              <div className="p-5 rounded-2xl bg-amber-50/70 dark:bg-slate-800/60 border border-amber-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span>Kategori: {customQuizzes[playIndex].category}</span>
                  <span>Oleh: {customQuizzes[playIndex].author}</span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-relaxed flex-1">
                    {customQuizzes[playIndex].question}
                  </h3>

                  {/* Prominent Listen Button in Play Mode */}
                  <button
                    type="button"
                    onClick={() =>
                      handleTogglePlayAudio(
                        customQuizzes[playIndex].id,
                        customQuizzes[playIndex].question,
                        customQuizzes[playIndex].audioNarrationUrl
                      )
                    }
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                      activePlayingQuizId === customQuizzes[playIndex].id
                        ? 'bg-amber-500 text-white border-amber-500 ring-2 ring-amber-300 shadow-md animate-pulse'
                        : 'bg-white dark:bg-slate-700 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-slate-600 hover:bg-amber-100 shadow-2xs'
                    }`}
                  >
                    {activePlayingQuizId === customQuizzes[playIndex].id ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-white" />
                        <span>Hentikan Suara</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-amber-600" />
                        <span>
                          {customQuizzes[playIndex].audioNarrationUrl
                            ? 'Dengar Narasi Lisan'
                            : 'Dengar Suara (TTS)'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Options */}
              <div className="space-y-2.5">
                {customQuizzes[playIndex].options.map((opt, idx) => {
                  const isSelected = selectedOption === idx;
                  const isTheCorrectOne = idx === customQuizzes[playIndex].correctIndex;
                  const isUserAnswerRight = selectedOption === customQuizzes[playIndex].correctIndex;
                  const shouldRevealAsCorrect = isOperator ? isTheCorrectOne : isSelected && isUserAnswerRight;

                  let style =
                    'border-slate-200 dark:border-slate-700 hover:border-amber-400 hover:bg-amber-100 hover:text-slate-950 active:bg-amber-200 active:text-slate-950 bg-slate-50/70 dark:bg-slate-800/60 text-slate-800 dark:text-slate-100 cursor-pointer';

                  if (isAnswered) {
                    if (shouldRevealAsCorrect) {
                      style = 'border-emerald-500 bg-emerald-200 dark:bg-emerald-300 text-slate-950 font-extrabold ring-2 ring-emerald-500/40';
                    } else if (isSelected && !isTheCorrectOne) {
                      style = 'border-rose-500 bg-rose-200 dark:bg-rose-300 text-slate-950 font-bold';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOptionInPlay(idx)}
                      className={`w-full text-left p-3.5 rounded-2xl border text-xs sm:text-sm transition-all flex items-center justify-between gap-3 ${style}`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                          isAnswered && shouldRevealAsCorrect
                            ? 'bg-emerald-600 text-white'
                            : isAnswered && isSelected && !isTheCorrectOne
                            ? 'bg-rose-500 text-white'
                            : 'bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                        }`}>
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className={isAnswered && isSelected && !isTheCorrectOne ? 'line-through text-rose-700 dark:text-rose-300' : ''}>
                          {opt}
                        </span>
                      </span>

                      {isAnswered && isOperator && isTheCorrectOne && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-1 rounded-lg shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Kunci Jawaban Benar
                        </span>
                      )}

                      {isAnswered && !isOperator && isSelected && isUserAnswerRight && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-1 rounded-lg shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Pilihan Tepat
                        </span>
                      )}

                      {isAnswered && isSelected && !isTheCorrectOne && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-900/60 px-2.5 py-1 rounded-lg shrink-0">
                          <X className="w-3.5 h-3.5" />
                          Pilihan Anda
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Hint */}
              {!isAnswered && customQuizzes[playIndex].hint && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowHint(!showHint)}
                    className="text-xs text-violet-700 dark:text-violet-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {showHint ? 'Tutup Petunjuk' : 'Lihat Petunjuk'}
                  </button>
                  {showHint && (
                    <p className="mt-1.5 p-3 rounded-xl bg-violet-50 dark:bg-slate-800 border border-violet-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 italic">
                      💡 {customQuizzes[playIndex].hint}
                    </p>
                  )}
                </div>
              )}

              {/* Comprehensive Educational Feedback when answered */}
              {isAnswered && (
                <div className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-3 animate-in fade-in ${
                  selectedOption === customQuizzes[playIndex].correctIndex
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
                    : 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-slate-900 dark:text-slate-100'
                }`}>
                  {/* Status Title */}
                  <div className="flex items-center gap-2 font-bold text-sm">
                    {selectedOption === customQuizzes[playIndex].correctIndex ? (
                      <>
                        <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="text-emerald-800 dark:text-emerald-300">
                          Hebat, Jawabanmu Benar Sekali! (+{customQuizzes[playIndex].rewardPoints || 100} Poin)
                        </span>
                      </>
                    ) : (
                      <>
                        <Award className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="text-amber-900 dark:text-amber-300 font-extrabold">
                          Jawaban Belum Tepat. Yuk Pelajari Penjelasan & Materinya:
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
                          {String.fromCharCode(65 + customQuizzes[playIndex].correctIndex)}
                        </span>
                        <span>{customQuizzes[playIndex].options[customQuizzes[playIndex].correctIndex]}</span>
                      </p>
                    </div>
                  )}

                  {/* Materi Edukasi Terkait (Klik untuk langsung dipelajari) */}
                  {onOpenMaterial ? (
                    <button
                      type="button"
                      onClick={() => {
                        stopPlayingAudio();
                        onOpenMaterial(
                          customQuizzes[playIndex].relatedMaterialTopic || customQuizzes[playIndex].category
                        );
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all space-y-1.5 group cursor-pointer ${
                        selectedOption !== customQuizzes[playIndex].correctIndex
                          ? 'bg-violet-100/90 hover:bg-violet-200/80 dark:bg-violet-950/70 dark:hover:bg-violet-900/70 border-violet-400 dark:border-violet-600 shadow-xs ring-2 ring-violet-400/25'
                          : 'bg-violet-50 hover:bg-violet-100 dark:bg-slate-800/80 dark:hover:bg-slate-800 border-violet-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-bold text-violet-900 dark:text-violet-300 text-xs">
                          <BookOpen className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                          <span>Materi Terkait:</span>
                          <span className="underline">
                            {customQuizzes[playIndex].relatedMaterialTopic || customQuizzes[playIndex].category}
                          </span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-violet-600 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                        💡 <strong>Konsep Inti:</strong> {customQuizzes[playIndex].materialSummary || 'Menjaga kebersihan gigi dan mulut adalah kunci mencegah karies dan plak.'}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-violet-800 dark:text-violet-300">
                        Klik untuk langsung buka & pelajari materi ini →
                      </span>
                    </button>
                  ) : (
                    <div className="p-3 rounded-xl bg-violet-50 dark:bg-slate-800/80 border border-violet-200 dark:border-slate-700 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-violet-900 dark:text-violet-300 text-xs">
                        <BookOpen className="w-3.5 h-3.5 text-violet-600" />
                        <span>Materi Terkait:</span>
                        <span className="underline">
                          {customQuizzes[playIndex].relatedMaterialTopic || customQuizzes[playIndex].category}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                        💡 <strong>Konsep Inti:</strong> {customQuizzes[playIndex].materialSummary || 'Menjaga kebersihan gigi dan mulut adalah kunci mencegah karies dan plak.'}
                      </p>
                    </div>
                  )}

                  {/* Penjelasan Medis Lengkap */}
                  <div className="p-3 rounded-xl bg-white/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-1">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">
                      🔬 Penjelasan Medis:
                    </span>
                    <p className="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
                      {customQuizzes[playIndex].explanation}
                    </p>
                  </div>
                </div>
              )}

              {/* Next Button */}
              {isAnswered && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleNextPlayQuestion}
                    className="w-full py-3 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>
                      {playIndex + 1 < customQuizzes.length ? 'Soal Berikutnya' : 'Selesaikan Tantangan Kuis'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Quiz Completed View */
            <div className="text-center py-6 space-y-4 animate-in zoom-in-95">
              <div className="w-20 h-20 rounded-3xl overflow-hidden border-2 border-emerald-400 mx-auto shadow-xl shadow-emerald-400/25 bg-white">
                <img
                  src={teenMascotImg}
                  alt="Pelajar Remaja Juara Kuis GigiSehat"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                Tantangan Kuis Selesai! 🎉
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Kamu menjawab <span className="font-bold text-emerald-600 dark:text-emerald-400">{correctCount}</span> dari <span className="font-bold">{customQuizzes.length}</span> soal dengan tepat.
              </p>

              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 max-w-xs mx-auto">
                <span className="text-xs text-slate-500 dark:text-slate-400 block">Total Poin Diraih:</span>
                <span className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">
                  +{totalEarnedPoints} Poin
                </span>
              </div>

              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleStartPlay}
                  className="py-2.5 px-5 bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Ulangi Kuis
                </button>
                {isOperator && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('list')}
                    className="py-2.5 px-4 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Kembali ke Bank Soal &amp; Kunci
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
