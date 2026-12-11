import React, { useState } from 'react';
import { EducationalVideo } from '../types';
import { EDUCATIONAL_VIDEOS } from '../data/researchQuestionnaire';
import { Play, ExternalLink, Youtube, CheckCircle2 } from 'lucide-react';
import brandLogoImg from '../assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';
import quizLogoImg from '../assets/images/icon_dental_quiz_coral_1796963848094.jpg';

interface VideoEducationSectionProps {
  onAddScore?: (points: number) => void;
}

export const VideoEducationSection: React.FC<VideoEducationSectionProps> = ({ onAddScore }) => {
  const [activeVideoId, setActiveVideoId] = useState<string>(EDUCATIONAL_VIDEOS[0].id);
  const [watchedVideos, setWatchedVideos] = useState<Set<string>>(new Set());

  const currentVideo = EDUCATIONAL_VIDEOS.find((v) => v.id === activeVideoId) || EDUCATIONAL_VIDEOS[0];

  const markAsWatched = (videoId: string) => {
    if (!watchedVideos.has(videoId)) {
      const next = new Set(watchedVideos);
      next.add(videoId);
      setWatchedVideos(next);
      if (onAddScore) {
        onAddScore(25);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner (Soft Coral-Rose Pastel) */}
      <div className="bg-gradient-to-r from-rose-100 via-pink-50 to-amber-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 rounded-3xl p-6 text-slate-950 dark:text-white border-2 border-rose-300 dark:border-slate-700 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl border-2 border-rose-300 dark:border-slate-600 bg-gradient-to-tr from-rose-500 to-orange-400 text-white flex items-center justify-center shadow-sm shrink-0">
              <Youtube className="w-8 h-8" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-sm sm:text-base font-extrabold text-rose-800 dark:text-rose-300 leading-snug">
                  Video Pembelajaran Interaktif
                </span>
                <span className="text-xs font-extrabold bg-amber-300 text-slate-950 px-3 py-0.5 rounded-full border border-amber-400">
                  {watchedVideos.size} / {EDUCATIONAL_VIDEOS.length} Ditonton
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black leading-snug">
                Pusat Video Edukasi YouTube Sikat Gigi
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 max-w-xl">
                Tonton panduan visual cara menyikat gigi yang benar dari dokter gigi dan pakar kesehatan. Klik untuk memutar langsung di sini atau terhubung ke YouTube!
              </p>
            </div>
          </div>

          <a
            href={currentVideo.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => markAsWatched(currentVideo.id)}
            className="py-2.5 px-4 bg-rose-600 text-white hover:bg-rose-700 font-extrabold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer shrink-0"
          >
            <Youtube className="w-4 h-4 text-white" />
            <span>Buka Langsung di YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Main Video Player & Selector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active Video Player */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-amber-200/90 dark:border-slate-800 shadow-sm space-y-4">
            {/* 16:9 Video Embed Container */}
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-inner group">
              <iframe
                src={`${currentVideo.embedUrl}?rel=0`}
                title={currentVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
                onLoad={() => markAsWatched(currentVideo.id)}
              />
            </div>

            {/* Video Details & Action */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider block">
                    {currentVideo.channel}
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
                    {currentVideo.title}
                  </h3>
                </div>

                <a
                  href={currentVideo.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markAsWatched(currentVideo.id)}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-xs font-bold transition-colors flex items-center gap-1.5 self-start shrink-0 cursor-pointer"
                  title="Klik untuk membuka video ini langsung di aplikasi atau situs YouTube"
                >
                  <Youtube className="w-4 h-4 fill-rose-600 text-white" />
                  <span>Tonton di YouTube</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {currentVideo.description}
              </p>

              {/* Key takeaways from video */}
              <div className="p-4 rounded-2xl bg-violet-50/80 dark:bg-slate-800/60 border border-violet-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 p-1 rounded-xl border-2 border-orange-400 dark:border-slate-600 bg-orange-200 shrink-0">
                    <div className="w-full h-full rounded-lg overflow-hidden">
                      <img
                        src={brandLogoImg}
                        alt="Logo Poin Kognitif Video"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover scale-[1.14]"
                      />
                    </div>
                  </div>
                  <span className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-amber-200 leading-snug">
                    Poin Kognitif Penting untuk Siswa Kelas 9
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {currentVideo.keyPoints.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Official Scientific Source Citation */}
              {currentVideo.sourceCitation && (
                <div className="p-3.5 rounded-xl bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
                  <Youtube className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      Sumber &amp; Rujukan Resmi:
                    </span>
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      {currentVideo.sourceCitation}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 1 Col: Video Playlist */}
        <div className="space-y-3">
          <div className="flex items-center justify-between pb-1">
            <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Daftar Video Edukasi ({EDUCATIONAL_VIDEOS.length})
            </h4>
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold">
              Pilih &amp; Tonton
            </span>
          </div>

          <div className="space-y-2.5">
            {EDUCATIONAL_VIDEOS.map((video) => {
              const isSelected = video.id === activeVideoId;
              const isWatched = watchedVideos.has(video.id);

              return (
                <div
                  key={video.id}
                  onClick={() => {
                    setActiveVideoId(video.id);
                    markAsWatched(video.id);
                  }}
                  className={`p-3 rounded-2xl border transition-all text-left flex gap-3 cursor-pointer group ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-200 dark:bg-emerald-300 ring-2 ring-emerald-500/30 shadow-xs'
                      : 'border-amber-200/80 dark:border-slate-800 bg-[#FFFDF9] dark:bg-slate-900 hover:border-amber-400 hover:bg-amber-100 active:bg-amber-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {/* Mint-Emerald Thumbnail contrasting with Coral-Pink Quiz Logo */}
                  <div
                    className="relative w-24 h-16 rounded-xl overflow-hidden bg-gradient-to-br from-emerald-100 via-lime-50 to-amber-100 shrink-0 flex items-center justify-center border border-emerald-400"
                  >
                    <img
                      src={quizLogoImg}
                      alt={video.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-[1.15] opacity-95 group-hover:scale-[1.22] transition-transform"
                    />
                    <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center">
                      <div className="w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-sm">
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </div>
                    </div>
                    <span className="absolute bottom-1 right-1 bg-slate-950/80 text-white text-[10px] font-mono font-bold px-1.5 rounded-xs">
                      {video.duration}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h5
                        className={`text-xs font-extrabold line-clamp-2 ${
                          isSelected
                            ? 'text-slate-950'
                            : 'text-slate-900 dark:text-white group-hover:text-slate-950 dark:group-hover:text-white'
                        }`}
                      >
                        {video.title}
                      </h5>
                      <span className={`text-[10px] block mt-0.5 truncate ${
                        isSelected
                          ? 'text-slate-800 font-semibold'
                          : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-300'
                      }`}>
                        {video.channel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      {isWatched ? (
                        <span className={`text-[10px] font-extrabold flex items-center gap-1 ${
                          isSelected ? 'text-emerald-950' : 'text-emerald-600 dark:text-emerald-400'
                        }`}>
                          <CheckCircle2 className="w-3 h-3" />
                          Sudah Ditonton
                        </span>
                      ) : (
                        <span className={`text-[10px] font-bold ${
                          isSelected ? 'text-slate-900' : 'text-amber-700 dark:text-amber-400 group-hover:text-slate-950'
                        }`}>
                          +25 Poin
                        </span>
                      )}

                      <a
                        href={video.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsWatched(video.id);
                        }}
                        className={`text-[10px] font-extrabold hover:underline flex items-center gap-0.5 cursor-pointer ${
                          isSelected ? 'text-rose-800' : 'text-rose-600 dark:text-rose-400'
                        }`}
                        title="Buka langsung di YouTube"
                      >
                        <span>YouTube</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
