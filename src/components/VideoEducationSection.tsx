import React, { useState } from 'react';
import { EducationalVideo } from '../types';
import { EDUCATIONAL_VIDEOS } from '../data/researchQuestionnaire';
import { Play, ExternalLink, Youtube, Clock, CheckCircle2, Sparkles, Film, ArrowRight } from 'lucide-react';

interface VideoEducationSectionProps {
  onAddScore?: (points: number) => void;
}

export const VideoEducationSection: React.FC<VideoEducationSectionProps> = ({ onAddScore }) => {
  const [activeVideoId, setActiveVideoId] = useState<string>(EDUCATIONAL_VIDEOS[0].id);
  const [watchedVideos, setWatchedVideos] = useState<Set<string>>(new Set());

  const currentVideo = EDUCATIONAL_VIDEOS.find((v) => v.id === activeVideoId) || EDUCATIONAL_VIDEOS[0];

  const handleOpenYoutubeDirectly = (url: string, videoId: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
    markAsWatched(videoId);
  };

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
      {/* Banner */}
      <div className="bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 rounded-3xl p-6 text-white shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full backdrop-blur-xs flex items-center gap-1.5">
                <Youtube className="w-3.5 h-3.5 text-rose-300" />
                Video Pembelajaran Interaktif
              </span>
              <span className="text-[10px] font-bold bg-amber-400 text-slate-900 px-2.5 py-0.5 rounded-full">
                {watchedVideos.size} / {EDUCATIONAL_VIDEOS.length} Ditonton
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black">
              Pusat Video Edukasi YouTube Sikat Gigi
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 mt-1 max-w-xl">
              Tonton panduan visual cara menyikat gigi yang benar dari dokter gigi dan pakar kesehatan. Klik untuk memutar langsung di sini atau terhubung ke YouTube!
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleOpenYoutubeDirectly(currentVideo.youtubeUrl, currentVideo.id)}
            className="py-2.5 px-4 bg-white text-rose-600 hover:bg-rose-50 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Youtube className="w-4 h-4 fill-rose-600 text-white" />
            <span>Buka Langsung di YouTube</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Video Player & Selector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active Video Player */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-sky-200 dark:border-slate-800 shadow-sm space-y-4">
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
                  <span className="text-[11px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider block">
                    {currentVideo.channel}
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
                    {currentVideo.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenYoutubeDirectly(currentVideo.youtubeUrl, currentVideo.id)}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-xs font-bold transition-colors flex items-center gap-1.5 self-start shrink-0 cursor-pointer"
                  title="Klik untuk membuka video ini langsung di aplikasi atau situs YouTube"
                >
                  <Youtube className="w-4 h-4 fill-rose-600 text-white" />
                  <span>Tonton di YouTube</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {currentVideo.description}
              </p>

              {/* Key takeaways from video */}
              <div className="p-3.5 rounded-2xl bg-sky-50/70 dark:bg-slate-800/60 border border-sky-200/80 dark:border-slate-700 space-y-2">
                <span className="text-xs font-bold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                  Poin Kognitif Penting untuk Siswa Kelas 9:
                </span>
                <ul className="space-y-1.5">
                  {currentVideo.keyPoints.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Official Scientific Source Citation */}
              {currentVideo.sourceCitation && (
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
                  <Youtube className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      Sumber & Rujukan Resmi:
                    </span>
                    <span className="text-[11px] text-slate-600 dark:text-slate-400">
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
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Daftar Video Edukasi Gigi ({EDUCATIONAL_VIDEOS.length})
            </h4>
            <span className="text-[11px] text-sky-600 dark:text-sky-400 font-medium">
              Pilih & Tonton
            </span>
          </div>

          <div className="space-y-2.5">
            {EDUCATIONAL_VIDEOS.map((video) => {
              const isSelected = video.id === activeVideoId;
              const isWatched = watchedVideos.has(video.id);

              return (
                <div
                  key={video.id}
                  className={`p-3 rounded-2xl border transition-all text-left flex gap-3 ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50/80 dark:bg-sky-950/40 ring-2 ring-sky-500/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-300 hover:bg-slate-50/60 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {/* Thumbnail / Play button (Crisp SVG/CSS Card without external URL fragility) */}
                  <div
                    onClick={() => {
                      setActiveVideoId(video.id);
                      markAsWatched(video.id);
                    }}
                    className="relative w-24 h-16 rounded-xl overflow-hidden bg-gradient-to-br from-sky-600 to-blue-700 shrink-0 cursor-pointer group flex items-center justify-center border border-sky-400/40"
                  >
                    <div className="w-7 h-7 rounded-full bg-white/95 text-sky-600 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </div>
                    <span className="absolute top-1 left-1.5 text-[9px] font-bold uppercase text-sky-100/90">
                      {video.category}
                    </span>
                    <span className="absolute bottom-1 right-1 bg-slate-950/75 text-white text-[9px] font-mono px-1 rounded-xs">
                      {video.duration}
                    </span>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h5
                        onClick={() => {
                          setActiveVideoId(video.id);
                          markAsWatched(video.id);
                        }}
                        className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 cursor-pointer hover:text-sky-600"
                      >
                        {video.title}
                      </h5>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                        {video.channel}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      {isWatched ? (
                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Sudah Ditonton
                        </span>
                      ) : (
                        <span className="text-[10px] text-sky-600 dark:text-sky-400 font-semibold">
                          +25 Poin
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenYoutubeDirectly(video.youtubeUrl, video.id);
                        }}
                        className="text-[10px] font-bold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                        title="Buka langsung di YouTube"
                      >
                        <span>YouTube</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </button>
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
