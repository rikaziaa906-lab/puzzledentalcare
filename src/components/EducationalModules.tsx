import React, { useState, useEffect } from 'react';
import { EducationalArticle, UserProfile } from '../types';
import { TextToSpeechReader, sounds } from '../utils/soundEffects';
import { triggerConfetti } from '../utils/confetti';
import { EBookReader } from './EBookReader';
import { VideoEducationSection } from './VideoEducationSection';
import { BrushingInteractiveModule } from './BrushingInteractiveModule';
import { GOOD_TOOTHBRUSH_CRITERIA } from '../data/educationalContent';
import {
  Play,
  Pause,
  Square,
  CheckCircle2,
  Clock,
  PlusCircle,
  Image as ImageIcon,
  Upload,
  Edit2,
  Trash2,
  X,
  BookOpen,
  Maximize2,
  Sparkles,
  Volume2,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import cardEducationImg from '../assets/images/icon_card_education_lavender_1796963845264.jpg';
import cardBrushingImg from '../assets/images/icon_card_brushing_peach_1796963844619.jpg';
import cardToolsImg from '../assets/images/icon_card_tools_butter_1796963844315.jpg';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';
import posterSampleImg from '../assets/images/poster_infografis_gigi_sehat_1792930456839.jpg';

export type EducationSubTab = 'ebook' | 'brushing' | 'brush-guide' | 'posters' | 'videos';

interface EducationalModulesProps {
  articles: EducationalArticle[];
  onSaveArticles: (updated: EducationalArticle[]) => void;
  onAddScore?: (points: number) => void;
  onNavigateToQuiz?: () => void;
  targetMaterial?: { topic: string; nonce: number } | null;
  isOperator?: boolean;
  user?: UserProfile;
  onLogBrushing?: (
    sessionType: 'morning' | 'night',
    durationSec: number,
    technique: 'vertical' | 'horizontal' | 'combination'
  ) => void;
  onUnlockAchievement?: (badgeId: string) => void;
  activeSubTab?: EducationSubTab;
  onSubTabChange?: (tab: EducationSubTab) => void;
}

function matchTopicToEbookChapter(topic: string): number {
  const t = topic.toLowerCase();
  if (t.includes('enamel') || t.includes('plak') || t.includes('karang') || t.includes('anatomi') || t.includes('struktur')) return 0;
  if (t.includes('2 menit') || t.includes('tidur') || t.includes('sarapan') || t.includes('frekuensi') || t.includes('kumur') || t.includes('waktu')) return 1;
  if (t.includes('teknik') || t.includes('vertikal') || t.includes('horizontal') || t.includes('kombinasi') || t.includes('kunyah') || t.includes('oklusal') || t.includes('depan') || t.includes('belakang') || t.includes('merah ke putih')) return 2;
  if (t.includes('sikat') || t.includes('bulu') || t.includes('kepala') || t.includes('fluoride') || t.includes('pasta') || t.includes('floss') || t.includes('benang') || t.includes('tusuk gigi') || t.includes('alat') || t.includes('mengganti')) return 3;
  if (t.includes('soda') || t.includes('coklat') || t.includes('sayur') || t.includes('makanan') || t.includes('nutrisi') || t.includes('asam') || t.includes('gula')) return 4;
  if (t.includes('6 bulan') || t.includes('dokter') || t.includes('periksa') || t.includes('pemeriksaan')) return 5;
  return 0;
}

export const EducationalModules: React.FC<EducationalModulesProps> = ({
  articles,
  onSaveArticles,
  onAddScore,
  onNavigateToQuiz,
  targetMaterial,
  isOperator = false,
  user,
  onLogBrushing,
  onUnlockAchievement,
  activeSubTab: controlledSubTab,
  onSubTabChange,
}) => {
  const [selectedArticleId, setSelectedArticleId] = useState<string>(
    articles[0]?.id || 'art-poster-1'
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [internalSubTab, setInternalSubTab] = useState<EducationSubTab>('ebook');
  const activeSubTab: EducationSubTab = controlledSubTab || internalSubTab;
  const setActiveSubTab = (tab: EducationSubTab) => {
    setInternalSubTab(tab);
    onSubTabChange?.(tab);
  };

  const [brushChecks, setBrushChecks] = useState<Record<string, boolean>>({});
  const [isSpeakingBrushGuide, setIsSpeakingBrushGuide] = useState<boolean>(false);

  const [targetChapter, setTargetChapter] = useState<{ index: number; topic?: string; nonce: number } | null>(
    targetMaterial
      ? {
          index: matchTopicToEbookChapter(targetMaterial.topic),
          topic: targetMaterial.topic,
          nonce: targetMaterial.nonce,
        }
      : null
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (targetMaterial && targetMaterial.topic) {
      const chapIdx = matchTopicToEbookChapter(targetMaterial.topic);
      setActiveSubTab('ebook');
      setTargetChapter({
        index: chapIdx,
        topic: targetMaterial.topic,
        nonce: targetMaterial.nonce,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetMaterial]);

  // Modal State for adding/editing material or poster
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<'teknik' | 'alat' | 'makanan' | 'kebiasaan' | 'poster' | 'infografis' | 'umum'>('poster');
  const [formSummary, setFormSummary] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formReadTime, setFormReadTime] = useState('2 menit');
  const [formAuthor, setFormAuthor] = useState('Tim UKS / Guru');
  const [formPosterUrl, setFormPosterUrl] = useState('');
  const [formTakeaway1, setFormTakeaway1] = useState('');
  const [formTakeaway2, setFormTakeaway2] = useState('');
  const [formTakeaway3, setFormTakeaway3] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Poster Lightbox Modal
  const [lightboxPoster, setLightboxPoster] = useState<{ url: string; title: string } | null>(null);

  const currentArticle = articles.find((a) => a.id === selectedArticleId) || articles[0];

  useEffect(() => {
    const unsub = TextToSpeechReader.subscribe((state) => {
      setIsSpeaking(state.isSpeaking);
      setIsPaused(state.isPaused);
    });
    return () => {
      unsub();
      TextToSpeechReader.stop();
    };
  }, []);

  const handlePlayAudio = () => {
    if (!currentArticle) return;
    if (isSpeaking && !isPaused) {
      TextToSpeechReader.pause();
    } else if (isPaused) {
      TextToSpeechReader.resume();
    } else {
      const takeawaysText = currentArticle.keyTakeaways?.length
        ? ` Poin penting: ${currentArticle.keyTakeaways.join('. ')}`
        : '';
      const fullTextToRead = `${currentArticle.title}. ${currentArticle.summary}. ${currentArticle.content}.${takeawaysText}`;
      TextToSpeechReader.speak(fullTextToRead);
    }
  };

  const handleStopAudio = () => {
    TextToSpeechReader.stop();
  };

  // Open Form to create new material / poster
  const handleOpenCreate = () => {
    setEditingArticleId(null);
    setFormTitle('');
    setFormCategory('poster');
    setFormSummary('');
    setFormContent('');
    setFormReadTime('2 menit');
    setFormAuthor('Tim UKS / Siswa');
    setFormPosterUrl('');
    setFormTakeaway1('');
    setFormTakeaway2('');
    setFormTakeaway3('');
    setIsModalOpen(true);
  };

  // Open Form to edit
  const handleOpenEdit = (article: EducationalArticle) => {
    setEditingArticleId(article.id);
    setFormTitle(article.title);
    setFormCategory(article.category);
    setFormSummary(article.summary);
    setFormContent(article.content);
    setFormReadTime(article.readTime);
    setFormAuthor(article.author || 'Tim Edukasi');
    setFormPosterUrl(article.posterUrl || '');
    setFormTakeaway1(article.keyTakeaways[0] || '');
    setFormTakeaway2(article.keyTakeaways[1] || '');
    setFormTakeaway3(article.keyTakeaways[2] || '');
    setIsModalOpen(true);
  };

  const handleConfirmDeleteArticle = (id: string) => {
    const updated = articles.filter((a) => a.id !== id);
    onSaveArticles(updated);
    setPendingDeleteId(null);
    if (selectedArticleId === id && updated.length > 0) {
      setSelectedArticleId(updated[0].id);
    }
    sounds.playMoveSound();
  };

  const handlePosterFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setFormPosterUrl(canvas.toDataURL('image/jpeg', 0.8));
        } else {
          setFormPosterUrl(dataUrl);
        }
      };
      img.onerror = () => setFormPosterUrl(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formContent.trim()) {
      setFormError('Mohon isi judul dan konten materi edukasi.');
      return;
    }
    setFormError(null);

    const takeaways = [formTakeaway1.trim(), formTakeaway2.trim(), formTakeaway3.trim()].filter(Boolean);

    const newArticle: EducationalArticle = {
      id: editingArticleId || `art-custom-${Date.now()}`,
      title: formTitle.trim(),
      category: formCategory,
      summary: formSummary.trim() || formTitle.trim(),
      content: formContent.trim(),
      readTime: formReadTime || '2 menit',
      audioDurationSec: 120,
      posterUrl: formPosterUrl.trim() || undefined,
      author: formAuthor.trim() || 'Tim Edukasi',
      createdAt: new Date().toISOString().split('T')[0],
      isCustom: true,
      keyTakeaways: takeaways.length ? takeaways : ['Selalu rawat kebersihan gigi dan mulut setiap hari.'],
    };

    let updatedList: EducationalArticle[];
    if (editingArticleId) {
      updatedList = articles.map((a) => (a.id === editingArticleId ? newArticle : a));
    } else {
      updatedList = [newArticle, ...articles];
    }

    onSaveArticles(updatedList);
    setSelectedArticleId(newArticle.id);
    setIsModalOpen(false);
    sounds.playCorrectSound();
    triggerConfetti();
    if (onAddScore) onAddScore(30);
  };

  const filteredArticles = selectedCategory === 'all'
    ? articles
    : articles.filter((a) => {
        if (selectedCategory === 'poster') return a.category === 'poster' || a.category === 'infografis' || Boolean(a.posterUrl);
        return a.category === selectedCategory;
      });

  const handleToggleBrushGuideAudio = () => {
    if (isSpeakingBrushGuide) {
      TextToSpeechReader.stop();
      setIsSpeakingBrushGuide(false);
      return;
    }
    const text = GOOD_TOOTHBRUSH_CRITERIA.map(
      (item) => `${item.title}. ${item.description}`
    ).join(' ');
    setIsSpeakingBrushGuide(true);
    TextToSpeechReader.speak(`Syarat Sikat Gigi yang Baik untuk Remaja. ${text}`, () =>
      setIsSpeakingBrushGuide(false)
    );
  };

  const checkedBrushCount = GOOD_TOOTHBRUSH_CRITERIA.filter((c) => brushChecks[c.id]).length;

  return (
    <div className="space-y-6">
      {/* Sub-tab Navigation inside Materi & Video (Includes Sikat 2 Menit & Syarat Sikat Gigi yang Baik) */}
      <div className="flex items-center gap-2 p-2 bg-[#FFFDF9] dark:bg-slate-900 rounded-2xl border border-amber-200/90 dark:border-slate-800 shadow-2xs overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveSubTab('ebook')}
          className={`py-2 px-3.5 rounded-xl text-xs sm:text-sm font-extrabold border transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeSubTab === 'ebook'
              ? 'bg-emerald-200 dark:bg-emerald-300 text-slate-950 border-emerald-500 shadow-xs'
              : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-emerald-100 hover:text-slate-950 active:bg-emerald-200 active:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white'
          }`}
        >
          <span className="w-6 h-6 p-0.5 rounded-lg bg-amber-200 border border-amber-400 shrink-0 inline-flex items-center justify-center">
            <img
              src={cardEducationImg}
              alt="Ikon Buku Saku Gigi"
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-sm object-cover"
            />
          </span>
          <span>Buku Saku (6 Bab)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('brushing')}
          className={`py-2 px-3.5 rounded-xl text-xs sm:text-sm font-extrabold border transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeSubTab === 'brushing'
              ? 'bg-orange-200 dark:bg-orange-300 text-slate-950 border-orange-500 shadow-xs'
              : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-orange-100 hover:text-slate-950 active:bg-orange-200 active:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white'
          }`}
        >
          <span className="w-6 h-6 p-0.5 rounded-full bg-violet-200 border border-violet-400 shrink-0 inline-flex items-center justify-center">
            <img
              src={cardBrushingImg}
              alt="Ikon Sikat 2 Menit"
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover scale-[1.16]"
            />
          </span>
          <span>Sikat 2 Menit &amp; Teknik</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('brush-guide')}
          className={`py-2 px-3.5 rounded-xl text-xs sm:text-sm font-extrabold border transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeSubTab === 'brush-guide'
              ? 'bg-violet-200 dark:bg-violet-300 text-slate-950 border-violet-500 shadow-xs'
              : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-violet-100 hover:text-slate-950 active:bg-violet-200 active:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white'
          }`}
        >
          <span className="w-6 h-6 p-0.5 rounded-lg bg-orange-200 border border-orange-400 shrink-0 inline-flex items-center justify-center">
            <img
              src={cardToolsImg}
              alt="Ikon Syarat Sikat Gigi yang Baik"
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-sm object-cover"
            />
          </span>
          <span>Syarat Sikat yang Baik</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('posters')}
          className={`py-2 px-3.5 rounded-xl text-xs sm:text-sm font-extrabold border transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeSubTab === 'posters'
              ? 'bg-amber-200 dark:bg-amber-300 text-slate-950 border-amber-500 shadow-xs'
              : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-amber-100 hover:text-slate-950 active:bg-amber-200 active:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white'
          }`}
        >
          <img
            src={posterSampleImg}
            alt="Ikon Poster Gigi"
            referrerPolicy="no-referrer"
            className="w-6 h-6 rounded-md object-cover border border-amber-300/70 shrink-0"
          />
          <span>Poster &amp; Artikel</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('videos')}
          className={`py-2 px-3.5 rounded-xl text-xs sm:text-sm font-extrabold border transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
            activeSubTab === 'videos'
              ? 'bg-rose-200 dark:bg-rose-300 text-slate-950 border-rose-500 shadow-xs'
              : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-rose-100 hover:text-slate-950 active:bg-rose-200 active:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white'
          }`}
        >
          <div className="w-6 h-6 rounded-md bg-rose-500 text-white flex items-center justify-center border border-rose-600/50 shrink-0">
            <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
          </div>
          <span>Video YouTube</span>
        </button>
      </div>

      {activeSubTab === 'ebook' && (
        <div className="space-y-6">
          <EBookReader
            onAddScore={onAddScore}
            onNavigateToQuiz={onNavigateToQuiz}
            targetChapter={targetChapter}
          />

          {/* Featured Card: Syarat Sikat Gigi yang Baik (Langsung tampil di Materi & Video) */}
          <div className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-violet-200/90 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-violet-100 dark:border-slate-800">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 p-1 rounded-2xl border-2 border-orange-400 bg-orange-200 shrink-0">
                  <div className="w-full h-full rounded-xl overflow-hidden">
                    <img
                      src={cardToolsImg}
                      alt="Ikon Syarat Sikat Gigi yang Baik"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-400 block">
                    Materi Khusus Alat Kebersihan Gigi
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
                    Syarat Sikat Gigi yang Baik untuk Remaja SMP
                  </h3>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveSubTab('brush-guide')}
                  className="px-3.5 py-2 rounded-xl bg-violet-200 hover:bg-violet-300 text-slate-950 font-extrabold text-xs border border-violet-400 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Cek Sikat Gigimu</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('brushing')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Praktik Sikat 2 Menit</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {GOOD_TOOTHBRUSH_CRITERIA.map((item, idx) => {
                const badgeCls =
                  idx === 0
                    ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800'
                    : idx === 1
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800'
                    : idx === 2
                    ? 'bg-violet-100 text-violet-900 border-violet-300 dark:bg-violet-950/50 dark:text-violet-200 dark:border-violet-800'
                    : 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800';
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2 flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-extrabold border ${badgeCls}`}
                      >
                        {item.highlight}
                      </span>
                      <h4 className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                    <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 pt-2 border-t border-slate-100 dark:border-slate-700">
                      Hindari: {item.avoidTip}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'brushing' && user && onLogBrushing && onUnlockAchievement && (
        <BrushingInteractiveModule
          user={user}
          onLogBrushing={onLogBrushing}
          onUnlockAchievement={onUnlockAchievement}
        />
      )}

      {activeSubTab === 'brush-guide' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-violet-100 via-amber-50 to-emerald-100 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 rounded-3xl p-5 sm:p-6 border-2 border-violet-300 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="w-16 h-16 p-1.5 rounded-2xl border-2 border-orange-400 bg-orange-200 shadow-sm shrink-0">
                <div className="w-full h-full rounded-xl overflow-hidden">
                  <img
                    src={cardToolsImg}
                    alt="Ikon Syarat Sikat Gigi yang Baik"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <span className="text-xs sm:text-sm font-extrabold text-violet-800 dark:text-violet-300 block">
                  Panduan Memilih Alat · Remaja Usia 14–15 Tahun
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-slate-950 dark:text-white leading-snug">
                  Syarat Sikat Gigi yang Baik
                </h2>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 max-w-xl">
                  Sikat gigi yang pas bikin kegiatan sikat 2 menit jadi nyaman, bersih sampai gigi belakang, dan aman untuk gusi.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleBrushGuideAudio}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 border transition-colors cursor-pointer shrink-0 ${
                isSpeakingBrushGuide
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'bg-white dark:bg-slate-800 text-violet-800 dark:text-violet-300 border-violet-300 dark:border-slate-700 hover:bg-violet-50'
              }`}
            >
              {isSpeakingBrushGuide ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop Suara</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" />
                  <span>Dengar Materi</span>
                </>
              )}
            </button>
          </div>

          {/* Detailed Anatomy & 4 Criteria Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Visual Diagram + Self-Check Checklist */}
            <div className="lg:col-span-5 bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-amber-200/90 dark:border-slate-800 shadow-xs space-y-5">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Anatomi Sikat Gigi Ideal
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Perhatikan 3 bagian utama sikat gigi yang tepat untuk anak SMP:
                </p>
              </div>

              {/* Clean Custom SVG Toothbrush Diagram */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-emerald-50/70 dark:from-slate-800 dark:to-slate-800/60 border border-amber-200 dark:border-slate-700">
                <svg viewBox="0 0 360 130" className="w-full h-auto" aria-label="Diagram Bagian Sikat Gigi yang Baik">
                  {/* Handle */}
                  <rect x="20" y="66" width="215" height="22" rx="11" fill="#10b981" stroke="#047857" strokeWidth="2.5" />
                  {/* Neck */}
                  <path d="M235 72 L272 68 L272 82 L235 82 Z" fill="#34d399" stroke="#047857" strokeWidth="2" />
                  {/* Rounded small head */}
                  <rect x="270" y="62" width="66" height="24" rx="12" fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />
                  {/* Flat soft bristles */}
                  <g fill="#f59e0b" stroke="#b45309" strokeWidth="1.2">
                    <rect x="277" y="36" width="6" height="26" rx="3" />
                    <rect x="286" y="36" width="6" height="26" rx="3" />
                    <rect x="295" y="36" width="6" height="26" rx="3" />
                    <rect x="304" y="36" width="6" height="26" rx="3" />
                    <rect x="313" y="36" width="6" height="26" rx="3" />
                    <rect x="322" y="36" width="6" height="26" rx="3" />
                  </g>
                  {/* Labels */}
                  <text x="125" y="109" textAnchor="middle" fill="#065f46" fontSize="11" fontWeight="800">
                    Tangkai Lurus &amp; Nyaman
                  </text>
                  <text x="303" y="24" textAnchor="middle" fill="#b45309" fontSize="11" fontWeight="800">
                    Bulu Lembut &amp; Rata
                  </text>
                  <text x="303" y="109" textAnchor="middle" fill="#7c3aed" fontSize="11" fontWeight="800">
                    Kepala Kecil Bulat
                  </text>
                </svg>
              </div>

              {/* Interactive Checklist */}
              <div className="space-y-2.5 pt-2 border-t border-amber-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    Cek Kondisi Sikat Gigimu Sekarang
                  </span>
                  <span className="text-xs font-mono font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {checkedBrushCount}/4 Sesuai
                  </span>
                </div>
                <div className="space-y-2">
                  {GOOD_TOOTHBRUSH_CRITERIA.map((item) => {
                    const checked = Boolean(brushChecks[item.id]);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setBrushChecks((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                          }))
                        }
                        className={`w-full p-3 rounded-xl border text-left text-xs font-bold flex items-center gap-2.5 transition-all cursor-pointer ${
                          checked
                            ? 'bg-emerald-200 border-emerald-500 text-slate-950 dark:bg-emerald-300'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-amber-50'
                        }`}
                      >
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            checked ? 'text-emerald-700' : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                        <span>{item.title}</span>
                      </button>
                    );
                  })}
                </div>

                {checkedBrushCount === 4 ? (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    Keren! Sikat gigimu sudah memenuhi semua syarat sikat gigi yang baik.
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      Centang ciri-ciri di atas yang sesuai dengan sikat gigimu di rumah. Jika belum sesuai, pertimbangkan untuk menggantinya ya!
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setActiveSubTab('brushing')}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                >
                  <span>Lanjut Praktik Sikat 2 Menit</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right: 4 Full Criteria Cards */}
            <div className="lg:col-span-7 space-y-3.5">
              {GOOD_TOOTHBRUSH_CRITERIA.map((item, idx) => {
                const accentCls =
                  idx === 0
                    ? 'border-amber-300 bg-amber-50/60 dark:bg-slate-900 dark:border-slate-800'
                    : idx === 1
                    ? 'border-emerald-300 bg-emerald-50/60 dark:bg-slate-900 dark:border-slate-800'
                    : idx === 2
                    ? 'border-violet-300 bg-violet-50/60 dark:bg-slate-900 dark:border-slate-800'
                    : 'border-rose-300 bg-rose-50/60 dark:bg-slate-900 dark:border-slate-800';
                return (
                  <div
                    key={item.id}
                    className={`rounded-3xl p-5 border shadow-xs space-y-2 ${accentCls}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-base font-black text-slate-950 dark:text-white">
                        {item.title}
                      </h4>
                      <span className="px-2.5 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">
                        {item.highlight}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                    <div className="p-2.5 rounded-xl bg-white/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>Tips:</strong> {item.avoidTip}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'videos' && (
        <VideoEducationSection onAddScore={onAddScore} />
      )}

      {activeSubTab === 'posters' && (
        <>
          {/* Audio Reader Sticky Bar (Mint-Lime Pastel) with Add Material Action */}
          <div className="bg-gradient-to-r from-emerald-100 via-lime-50 to-amber-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 rounded-3xl p-5 sm:p-6 text-slate-950 dark:text-white border-2 border-emerald-300 dark:border-slate-700 shadow-xs">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
            <div className="w-15 h-15 sm:w-16 sm:h-16 p-1 rounded-2xl border-2 border-amber-400 dark:border-slate-600 bg-amber-200 shadow-sm shrink-0">
              <div className="w-full h-full rounded-xl overflow-hidden">
                <img
                  src={cardEducationImg}
                  alt="Logo Narator Materi Gigi"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div>
              <span className="text-sm sm:text-base font-extrabold text-emerald-800 dark:text-emerald-300 block leading-snug">
                Audio Narator Edukasi (Bahasa Indonesia)
              </span>
              <h3 className="text-lg sm:text-2xl font-black mt-0.5 leading-snug">
                Dengarkan Materi Sambil Beraktivitas
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 line-clamp-1 mt-0.5">
                Sedang memutar: {currentArticle?.title}
              </p>
            </div>
          </div>

          {/* Audio Controls & Add Button */}
          <div className="flex flex-wrap items-center gap-2 self-stretch md:self-auto justify-end">
            <button
              type="button"
              onClick={handlePlayAudio}
              className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              {isSpeaking && !isPaused ? (
                <>
                  <Pause className="w-4 h-4 fill-white" />
                  Jeda Suara
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  {isPaused ? 'Lanjutkan Suara' : 'Putar Audio Materi'}
                </>
              )}
            </button>

            {isSpeaking && (
              <button
                type="button"
                onClick={handleStopAudio}
                className="p-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition-all cursor-pointer"
                title="Hentikan audio"
              >
                <Square className="w-4 h-4 fill-white" />
              </button>
            )}

            {isOperator && (
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  handleOpenCreate();
                }}
                className="py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Tambah Materi / Poster</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Two-Zone Reading & Poster Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Article Selector & Category Filter */}
        <div className="lg:col-span-4 space-y-3">
          <div className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-amber-200/90 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                01. Daftar Materi &amp; Poster ({articles.length})
              </h4>
              {isOperator && (
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    handleOpenCreate();
                  }}
                  className="text-xs text-emerald-700 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Tambah
                </button>
              )}
            </div>

            {/* Category Filter Chips */}
            <div className="flex flex-wrap gap-1 p-1.5 bg-stone-100 dark:bg-slate-800 rounded-xl text-[11px] font-bold">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`py-1 px-2.5 rounded-lg border transition-colors cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-amber-200 dark:bg-amber-300 text-slate-950 border-amber-500 shadow-xs'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-amber-100 hover:text-slate-950 active:bg-amber-200 active:text-slate-950'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setSelectedCategory('poster')}
                className={`py-1 px-2.5 rounded-lg border transition-colors flex items-center gap-1 cursor-pointer ${
                  selectedCategory === 'poster'
                    ? 'bg-emerald-200 dark:bg-emerald-300 text-slate-950 border-emerald-500 shadow-xs'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-emerald-100 hover:text-slate-950 active:bg-emerald-200 active:text-slate-950'
                }`}
              >
                <ImageIcon className="w-3 h-3" />
                Poster & Gambar
              </button>
              <button
                onClick={() => setSelectedCategory('teknik')}
                className={`py-1 px-2.5 rounded-lg border transition-colors cursor-pointer ${
                  selectedCategory === 'teknik'
                    ? 'bg-violet-200 dark:bg-violet-300 text-slate-950 border-violet-500 shadow-xs'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-violet-100 hover:text-slate-950 active:bg-violet-200 active:text-slate-950'
                }`}
              >
                Teknik Sikat
              </button>
              <button
                onClick={() => setSelectedCategory('makanan')}
                className={`py-1 px-2.5 rounded-lg border transition-colors cursor-pointer ${
                  selectedCategory === 'makanan'
                    ? 'bg-lime-200 dark:bg-lime-300 text-slate-950 border-lime-500 shadow-xs'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-lime-100 hover:text-slate-950 active:bg-lime-200 active:text-slate-950'
                }`}
              >
                Makanan
              </button>
            </div>

            {/* Articles List */}
            <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
              {filteredArticles.map((article) => {
                const isSelected = article.id === selectedArticleId;
                const hasPoster = Boolean(article.posterUrl);

                return (
                  <button
                    key={article.id}
                    onClick={() => {
                      if (isSpeaking) TextToSpeechReader.stop();
                      setSelectedArticleId(article.id);
                    }}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 relative cursor-pointer group ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-200 dark:bg-emerald-300 shadow-xs ring-1 ring-emerald-500'
                        : 'border-slate-200 dark:border-slate-800 hover:border-amber-400 hover:bg-amber-100 active:bg-amber-200 bg-white dark:bg-slate-800/50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {hasPoster ? (
                      <div className="w-12 h-14 rounded-xl overflow-hidden shrink-0 bg-amber-100 border border-amber-300/70">
                        <img
                          src={article.posterUrl}
                          alt={article.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 p-1 rounded-xl shrink-0 border border-amber-400 dark:border-slate-700 bg-amber-200">
                        <div className="w-full h-full rounded-lg overflow-hidden">
                          <img
                            src={cardEducationImg}
                            alt="Ikon Artikel Gigi"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className={`flex items-center justify-between text-[10px] mb-1 ${
                        isSelected ? 'text-slate-900' : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-200'
                      }`}>
                        <span className={`font-extrabold uppercase tracking-wider truncate ${
                          isSelected ? 'text-slate-950' : 'text-violet-700 dark:text-violet-400 group-hover:text-slate-950'
                        }`}>
                          {article.category === 'poster' ? '🖼️ Poster Edukasi' : article.category}
                        </span>
                        <span className="flex items-center gap-1 font-mono font-semibold shrink-0">
                          <Clock className="w-3 h-3" />
                          {article.readTime}
                        </span>
                      </div>

                      <h5 className={`text-xs font-extrabold line-clamp-2 ${
                        isSelected ? 'text-slate-950' : 'text-slate-900 dark:text-white group-hover:text-slate-950 dark:group-hover:text-white'
                      }`}>
                        {article.title}
                      </h5>

                      {article.author && (
                        <span className={`text-[10px] block mt-0.5 truncate ${
                          isSelected ? 'text-slate-800 font-semibold' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700'
                        }`}>
                          Oleh: {article.author}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Zone: Full Article Content & Poster Display */}
        <div className="lg:col-span-8 bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-amber-200/90 dark:border-slate-800 shadow-xs space-y-6">
          {currentArticle ? (
            <>
              {/* Header & Meta */}
              <div className="pb-4 border-b border-amber-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-violet-700 dark:text-violet-400">
                    <span className="capitalize bg-violet-100 dark:bg-violet-950/60 px-2.5 py-0.5 rounded-full">
                      {currentArticle.category}
                    </span>
                    <span>·</span>
                    <span>Waktu: {currentArticle.readTime}</span>
                    {currentArticle.author && (
                      <>
                        <span>·</span>
                        <span>Oleh: {currentArticle.author}</span>
                      </>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-tight">
                    {currentArticle.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium">
                    {currentArticle.summary}
                  </p>
                </div>

                {/* Edit & Delete actions for custom materials (Operator Only) */}
                <div className="flex items-center gap-2 shrink-0">
                  {isOperator && currentArticle.isCustom && (
                    pendingDeleteId === currentArticle.id ? (
                      <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-2.5 py-1 rounded-xl">
                        <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">Hapus materi?</span>
                        <button
                          type="button"
                          onClick={() => handleConfirmDeleteArticle(currentArticle.id)}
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
                          onClick={() => handleOpenEdit(currentArticle)}
                          className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          title="Edit materi ini"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(currentArticle.id)}
                          className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title="Hapus materi ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )
                  )}
                </div>
              </div>

              {/* Poster Image Viewport (if article has posterUrl) */}
              {currentArticle.posterUrl && (
                <div className="relative rounded-3xl overflow-hidden border-2 border-amber-300 dark:border-slate-700 bg-amber-50/50 dark:bg-slate-800 shadow-md group">
                  <img
                    src={currentArticle.posterUrl}
                    alt={currentArticle.title}
                    className="w-full max-h-[520px] object-contain mx-auto"
                  />
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxPoster({
                          url: currentArticle.posterUrl!,
                          title: currentArticle.title,
                        })
                      }
                      className="py-2 px-4 rounded-xl bg-white text-slate-900 font-bold text-xs flex items-center gap-1.5 shadow-lg hover:scale-105 transition-transform"
                    >
                      <Maximize2 className="w-4 h-4" />
                      Lihat Ukuran Penuh
                    </button>
                  </div>
                </div>
              )}

              {/* Article Text Content */}
              <div className="prose dark:prose-invert max-w-none text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                {currentArticle.content}
              </div>

              {/* Key Takeaways Box */}
              {currentArticle.keyTakeaways?.length > 0 && (
                <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-amber-50/80 dark:from-slate-800/80 dark:to-slate-800 border border-emerald-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 p-1 rounded-xl border-2 border-orange-400 dark:border-slate-600 bg-orange-200 shrink-0">
                      <div className="w-full h-full rounded-lg overflow-hidden">
                        <img
                          src={brandLogoImg}
                          alt="Logo Poin Penting GigiSehat"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover scale-[1.14]"
                        />
                      </div>
                    </div>
                    <h4 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                      02. Poin Penting untuk Diingat Remaja
                    </h4>
                  </div>
                  <div className="space-y-2">
                    {currentArticle.keyTakeaways.map((takeaway, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{takeaway}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-slate-400">
              <BookOpen className="w-12 h-12 mx-auto text-violet-400 opacity-60 mb-2" />
              <p className="text-xs">Pilih atau tambahkan materi untuk mulai membaca.</p>
            </div>
          )}
        </div>
      </div>
      </>
      )}

      {/* Modal: Tambah / Edit Materi & Poster */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl border border-amber-300 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-amber-200 dark:border-slate-800 bg-gradient-to-r from-emerald-100 to-amber-50 dark:from-slate-800 dark:to-slate-800/60">
              <div className="flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-950 dark:text-white">
                  {editingArticleId ? 'Edit Materi Edukasi / Poster' : 'Tambah Materi atau Poster Edukasi Baru'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSubmitForm} className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Judul Materi / Poster *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Contoh: Poster Tips Menjaga Enamel Gigi Kuat Saat Remaja"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Kategori Materi
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as any)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="poster">🖼️ Poster & Infografis</option>
                    <option value="teknik">🪥 Teknik Menyikat Gigi</option>
                    <option value="alat">🧴 Sikat & Pasta Gigi</option>
                    <option value="makanan">🍏 Makanan & Nutrisi</option>
                    <option value="kebiasaan">🩺 Kebiasaan & Periksa Dokter</option>
                    <option value="umum">📚 Materi Umum / Trivia</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Nama Pembuat / Sumber
                  </label>
                  <input
                    type="text"
                    value={formAuthor}
                    onChange={(e) => setFormAuthor(e.target.value)}
                    placeholder="Contoh: Tim UKS SMP / Siswa Kelas 8"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Upload Poster or Image */}
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-slate-800/60 border border-amber-200 dark:border-slate-700 space-y-3">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  🖼️ Unggah Gambar Poster / Infografis (Opsional)
                </label>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <label className="w-full sm:w-auto py-2 px-4 rounded-xl bg-white dark:bg-slate-700 border border-amber-300 dark:border-slate-600 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-slate-600 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs">
                    <Upload className="w-3.5 h-3.5" />
                    Pilih File Foto / Poster
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePosterFileUpload}
                      className="hidden"
                    />
                  </label>

                  <span className="text-[11px] text-slate-400">atau masukkan URL gambar:</span>

                  <input
                    type="url"
                    value={formPosterUrl}
                    onChange={(e) => setFormPosterUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                {formPosterUrl && (
                  <div className="relative mt-2 max-w-xs mx-auto rounded-xl overflow-hidden border-2 border-amber-300 shadow-sm">
                    <img
                      src={formPosterUrl}
                      alt="Pratinjau Poster"
                      className="w-full h-44 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setFormPosterUrl('')}
                      className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/70 text-white hover:bg-rose-600 transition-colors"
                      title="Hapus poster"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Ringkasan Singkat
                </label>
                <input
                  type="text"
                  value={formSummary}
                  onChange={(e) => setFormSummary(e.target.value)}
                  placeholder="Ringkasan 1 kalimat yang menjelaskan inti materi..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Isi Materi Edukasi Lengkap * (Otomatis bisa disuarakan oleh Audio Narator)
                </label>
                <textarea
                  required
                  rows={5}
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  placeholder="Ketik isi penjelasan materi lengkap, langkah-langkah, atau tips praktis di sini..."
                  className="w-full px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* 3 Key Takeaways */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Poin-Poin Penting / Rangkuman (Maks 3 Poin)
                </label>
                <input
                  type="text"
                  value={formTakeaway1}
                  onChange={(e) => setFormTakeaway1(e.target.value)}
                  placeholder="Poin 1: Contoh: Sikat gigi teratur 2x sehari."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={formTakeaway2}
                  onChange={(e) => setFormTakeaway2(e.target.value)}
                  placeholder="Poin 2: Contoh: Gunakan pasta gigi mengandung fluoride."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={formTakeaway3}
                  onChange={(e) => setFormTakeaway3(e.target.value)}
                  placeholder="Poin 3: Contoh: Periksa rutin ke dokter gigi 6 bulan sekali."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="pt-3 flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 py-3 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {editingArticleId ? 'Simpan Perubahan Materi' : 'Terbitkan Materi & Siapkan Audio'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="py-3 px-5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox Full Poster Modal */}
      {lightboxPoster && (
        <div
          onClick={() => setLightboxPoster(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl p-4 flex flex-col items-center"
          >
            <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-slate-700">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {lightboxPoster.title}
              </h4>
              <button
                onClick={() => setLightboxPoster(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={lightboxPoster.url}
              alt={lightboxPoster.title}
              className="max-h-[75vh] w-auto object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
