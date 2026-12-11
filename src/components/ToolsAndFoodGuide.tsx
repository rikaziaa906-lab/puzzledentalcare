import React, { useState } from 'react';
import { TOOL_RECOMMENDATIONS, FOOD_DATABASE } from '../data/educationalContent';
import { sounds } from '../utils/soundEffects';
import { triggerConfetti } from '../utils/confetti';
import {
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  Check,
  X,
  RotateCcw,
  Info,
  Apple,
  Award,
} from 'lucide-react';
import cardToolsImg from '../assets/images/icon_card_tools_1796960473394.jpg';
import scannerLogoImg from '../assets/images/icon_dental_scanner_1796960934498.jpg';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_1796960473246.jpg';

interface ToolsAndFoodGuideProps {
  onAddScore?: (points: number) => void;
}

export const ToolsAndFoodGuide: React.FC<ToolsAndFoodGuideProps> = ({ onAddScore }) => {
  const [selectedConditionId, setSelectedConditionId] = useState<string>(TOOL_RECOMMENDATIONS[0].id);
  const currentCondition = TOOL_RECOMMENDATIONS.find((t) => t.id === selectedConditionId) || TOOL_RECOMMENDATIONS[0];

  // Interactive Food Sorter Game State
  const [activeTab, setActiveTab] = useState<'tools' | 'food-sorter' | 'food-catalog'>('tools');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [foodGameScore, setFoodGameScore] = useState<number>(0);
  const [answeredState, setAnsweredState] = useState<{ isAnswered: boolean; isCorrect: boolean } | null>(null);

  const currentFood = FOOD_DATABASE[currentIndex % FOOD_DATABASE.length];

  const handleGuessFood = (type: 'healthy' | 'harmful') => {
    if (answeredState?.isAnswered) return;
    const isCorrect = currentFood.type === type;
    setAnsweredState({ isAnswered: true, isCorrect });

    if (isCorrect) {
      sounds.playCorrectSound();
      triggerConfetti();
      setFoodGameScore((s) => s + 20);
      if (onAddScore) onAddScore(20);
    } else {
      sounds.playWrongSound();
    }
  };

  const handleNextFood = () => {
    setAnsweredState(null);
    setCurrentIndex((prev) => (prev + 1) % FOOD_DATABASE.length);
  };

  const handleResetGame = () => {
    setCurrentIndex(0);
    setFoodGameScore(0);
    setAnsweredState(null);
  };

  return (
    <div className="space-y-6">
      {/* Navigation Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-3xl border border-sky-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl overflow-hidden border border-sky-200 dark:border-slate-700 bg-sky-50 shadow-xs shrink-0">
            <img
              src={cardToolsImg}
              alt="Logo Alat & Makanan Gigi"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
              01. Panduan Alat &amp; Makanan Sahabat Gigi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pemilihan sikat &amp; pasta gigi yang tepat, serta nutrisi pelindung enamel
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab('tools')}
            className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'tools'
                ? 'bg-gradient-to-r from-sky-600 to-teal-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <img
              src={brandLogoImg}
              alt="Ikon Sikat"
              referrerPolicy="no-referrer"
              className="w-4 h-4 rounded-sm object-cover shrink-0"
            />
            <span>Rekomendasi Sikat &amp; Pasta</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('food-sorter')}
            className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'food-sorter'
                ? 'bg-gradient-to-r from-sky-600 to-teal-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span>Kuis Pilah Makanan</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('food-catalog')}
            className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'food-catalog'
                ? 'bg-gradient-to-r from-sky-600 to-teal-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Apple className="w-3.5 h-3.5 shrink-0" />
            <span>Ensiklopedia Nutrisi</span>
          </button>
        </div>
      </div>

      {/* TAB 1: REKOMENDASI SIKAT & PASTA GIGI */}
      {activeTab === 'tools' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Condition Selector Deck */}
          <div className="lg:col-span-4 space-y-2.5">
            <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white mb-2">
              02. Pilih Kondisi Gigi Kamu:
            </h4>
            {TOOL_RECOMMENDATIONS.map((item) => {
              const active = item.id === selectedConditionId;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelectedConditionId(item.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all ${
                    active
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 shadow-xs ring-1 ring-sky-500'
                      : 'border-slate-200 dark:border-slate-800 hover:border-sky-300 bg-white dark:bg-slate-900'
                  }`}
                >
                  <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                    {item.userCondition}
                  </h5>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                    {item.recommendedBrush.type}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Condition Detail & Recommendations */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-sky-200 dark:border-slate-800 shadow-xs space-y-6">
            <div className="pb-3 border-b border-sky-100 dark:border-slate-800">
              <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider">
                Rekomendasi Medis Personal
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1">
                Perawatan untuk: {currentCondition.userCondition}
              </h3>
            </div>

            {/* Toothbrush card */}
            <div className="p-5 rounded-2xl bg-sky-50/70 dark:bg-slate-800/60 border border-sky-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl overflow-hidden border border-sky-200 dark:border-slate-600 bg-white shrink-0">
                  <img
                    src={brandLogoImg}
                    alt="Sikat Gigi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Sikat Gigi yang Dianjurkan
                </h4>
              </div>
              <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                {currentCondition.recommendedBrush.type}
              </p>
              <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                <p>
                  <strong>Karakter Bulu:</strong> {currentCondition.recommendedBrush.bristle}
                </p>
                <p>
                  <strong>Ukuran Kepala Sikat:</strong> {currentCondition.recommendedBrush.headSize}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {currentCondition.recommendedBrush.features.map((feat, idx) => (
                  <span
                    key={idx}
                    className="text-[11px] font-medium bg-white dark:bg-slate-700 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-slate-600 text-slate-700 dark:text-slate-200"
                  >
                    ✓ {feat}
                  </span>
                ))}
              </div>
            </div>

            {/* Toothpaste card */}
            <div className="p-5 rounded-2xl bg-teal-50/60 dark:bg-slate-800/60 border border-teal-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl overflow-hidden border border-teal-200 dark:border-slate-600 bg-teal-900 shrink-0">
                  <img
                    src={scannerLogoImg}
                    alt="Pasta Gigi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Kandungan Pasta Gigi yang Tepat
                </h4>
              </div>
              <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                {currentCondition.recommendedPaste.type}
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                {currentCondition.recommendedPaste.description}
              </p>
              <div>
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  Bahan Aktif Kunci:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {currentCondition.recommendedPaste.activeIngredients.map((ing, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] font-mono font-medium bg-white dark:bg-slate-700 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-slate-600 text-slate-800 dark:text-slate-200"
                    >
                      {ing}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Extra tips */}
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span><strong>Tips Spesialis:</strong> {currentCondition.extraTips}</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INTERACTIVE FOOD SORTER GAME */}
      {activeTab === 'food-sorter' && (
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-sky-200 dark:border-slate-800 shadow-sm flex flex-col items-center">
          <div className="w-full flex items-center justify-between pb-4 border-b border-sky-100 dark:border-slate-800 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl overflow-hidden border border-sky-200 dark:border-slate-700 shrink-0">
                <img
                  src={cardToolsImg}
                  alt="Kuis Pilah Makanan"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  Tantangan Edukasi Interaktif
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  Pilah Makanan: Sahabat Gigi vs Perusak Gigi
                </h3>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-amber-500 bg-amber-50 dark:bg-amber-950/40 px-3 py-1 rounded-lg border border-amber-200 dark:border-amber-800">
                Skor: {foodGameScore} Pts
              </span>
              <button
                onClick={handleResetGame}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                title="Mulai Ulang Kuis"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Current Food Card */}
          <div className="w-full max-w-sm p-6 rounded-3xl bg-gradient-to-b from-sky-50 to-blue-50 dark:from-slate-800 dark:to-slate-800/80 border-2 border-sky-300 dark:border-slate-700 shadow-md text-center flex flex-col items-center">
            <span className="text-6xl mb-3 animate-pulse">{currentFood.icon}</span>
            <h4 className="text-lg font-black text-slate-900 dark:text-white">
              {currentFood.name}
            </h4>
            <span className="text-xs text-sky-600 dark:text-sky-400 font-semibold mt-1">
              Kategori: {currentFood.category}
            </span>

            {/* Answer buttons */}
            {!answeredState?.isAnswered ? (
              <div className="grid grid-cols-2 gap-3 w-full mt-6">
                <button
                  type="button"
                  onClick={() => handleGuessFood('healthy')}
                  className="py-3 px-4 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/20 transition-all flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Sahabat Gigi
                </button>

                <button
                  type="button"
                  onClick={() => handleGuessFood('harmful')}
                  className="py-3 px-4 rounded-xl font-bold text-xs bg-rose-500 hover:bg-rose-600 text-white shadow-md shadow-rose-500/20 transition-all flex items-center justify-center gap-1.5"
                >
                  <ShieldAlert className="w-4 h-4" />
                  Perusak Gigi
                </button>
              </div>
            ) : (
              <div className="w-full mt-5 space-y-3 animate-in fade-in">
                <div
                  className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${
                    answeredState.isCorrect
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-rose-100 text-rose-800 border-rose-300'
                  }`}
                >
                  {answeredState.isCorrect ? (
                    <>
                      <Check className="w-4 h-4" />
                      Jawaban Benar! (+20 Poin)
                    </>
                  ) : (
                    <>
                      <X className="w-4 h-4" />
                      Kurang Tepat. Makanan ini adalah{' '}
                      {currentFood.type === 'healthy' ? 'Sahabat Gigi' : 'Perusak Gigi'}.
                    </>
                  )}
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-sky-100 dark:border-slate-700 text-left text-xs space-y-1.5">
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    <strong>Alasan Medis:</strong> {currentFood.why}
                  </p>
                  <p className="text-sky-600 dark:text-sky-400 font-medium">
                    💡 <strong>Fakta Gigi:</strong> {currentFood.dentalFact}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleNextFood}
                  className="w-full py-2.5 px-4 bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs rounded-xl shadow-md transition-all"
                >
                  Makanan Berikutnya ➔
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: COMPLETE FOOD CATALOG ENCYCLOPEDIA */}
      {activeTab === 'food-catalog' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Healthy section */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 pb-2 border-b border-emerald-200 dark:border-emerald-800">
                <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
                <h3 className="text-base font-extrabold text-emerald-700 dark:text-emerald-400">
                  Makanan Sahabat Gigi (Penguat Enamel)
                </h3>
              </div>
              <div className="space-y-3">
                {FOOD_DATABASE.filter((f) => f.type === 'healthy').map((food) => (
                  <div
                    key={food.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/40 shadow-xs space-y-1.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{food.icon}</span>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                          {food.name}
                        </h4>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                          {food.category}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      {food.why}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                      Fakta: {food.dentalFact}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Harmful section */}
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 pb-2 border-b border-rose-200 dark:border-rose-800">
                <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0" />
                <h3 className="text-base font-extrabold text-rose-700 dark:text-rose-400">
                  Makanan &amp; Minuman Perusak Gigi (Asam &amp; Gula)
                </h3>
              </div>
              <div className="space-y-3">
                {FOOD_DATABASE.filter((f) => f.type === 'harmful').map((food) => (
                  <div
                    key={food.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/40 shadow-xs space-y-1.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{food.icon}</span>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                          {food.name}
                        </h4>
                        <span className="text-[10px] text-rose-600 dark:text-rose-400 font-medium">
                          {food.category}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      {food.why}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                      Fakta: {food.dentalFact}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
