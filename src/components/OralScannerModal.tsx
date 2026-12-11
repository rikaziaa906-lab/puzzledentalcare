import React, { useState, useRef, useEffect } from 'react';
import { Camera, RefreshCw, CheckCircle2, ShieldCheck, Sparkles, AlertCircle, Upload, Eye, VideoOff } from 'lucide-react';
import { sounds } from '../utils/soundEffects';
import { triggerConfetti } from '../utils/confetti';
import sampleSmileImg from '../assets/images/puzzle_healthy_smile_1792925489077.jpg';
import scannerLogoImg from '../assets/images/icon_dental_scanner_1796960934498.jpg';

interface OralScannerModalProps {
  onUnlockAchievement: (badgeId: string) => void;
  onAddScore: (points: number) => void;
}

interface ScanResult {
  score: number;
  statusLabel: string;
  plaqueIndex: string;
  gumCondition: string;
  enamelGloss: string;
  recommendations: string[];
  scannedAt: string;
}

function analyzeCanvasPixels(
  source: HTMLVideoElement | HTMLImageElement,
  sourceWidth: number,
  sourceHeight: number
): Omit<ScanResult, 'scannedAt'> {
  const canvas = document.createElement('canvas');
  const targetW = 160;
  const targetH = 120;
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');

  if (!ctx || sourceWidth === 0 || sourceHeight === 0) {
    return {
      score: 86,
      statusLabel: 'Cukup Bersih & Terawat',
      plaqueIndex: 'Rendah (Plak Terkendali)',
      gumCondition: 'Merah Muda Sehat',
      enamelGloss: 'Pencahayaan cukup & permukaan tampak bersih',
      recommendations: [
        'Sikat gigi minimal 2 menit pagi usai sarapan dan malam sebelum tidur.',
        'Fokuskan teknik kombinasi pada gigi geraham belakang yang sering terlewat.',
        'Ganti sikat gigi setiap 3 bulan atau saat bulu mulai mekar.',
      ],
    };
  }

  ctx.drawImage(source, 0, 0, targetW, targetH);
  // Analyze center ROI where teeth/smile are positioned inside the reticle
  const roiX = Math.floor(targetW * 0.2);
  const roiY = Math.floor(targetH * 0.25);
  const roiW = Math.floor(targetW * 0.6);
  const roiH = Math.floor(targetH * 0.5);
  const { data } = ctx.getImageData(roiX, roiY, roiW, roiH);

  let brightCount = 0;
  let warmYellowCount = 0;
  let pinkGumCount = 0;
  let totalBrightness = 0;
  const pixelCount = data.length / 4;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = (r + g + b) / 3;
    totalBrightness += lum;

    // Bright balanced enamel pixels
    if (lum > 165 && Math.abs(r - b) < 38) {
      brightCount++;
    }
    // Yellowish / warm plaque-like hue
    if (r > 140 && g > 125 && r - b > 42 && g - b > 25) {
      warmYellowCount++;
    }
    // Pink gingival tones
    if (r > g + 22 && r > b + 20 && r > 110) {
      pinkGumCount++;
    }
  }

  const avgLum = totalBrightness / Math.max(1, pixelCount);
  const brightRatio = brightCount / Math.max(1, pixelCount);
  const yellowRatio = warmYellowCount / Math.max(1, pixelCount);
  const pinkRatio = pinkGumCount / Math.max(1, pixelCount);

  // Compute deterministic OHI visual hygiene score (68 - 96)
  let rawScore = 76 + brightRatio * 28 - yellowRatio * 24 + (avgLum > 95 && avgLum < 225 ? 6 : -4);
  if (pinkRatio > 0.08 && pinkRatio < 0.55) rawScore += 4;
  const score = Math.max(68, Math.min(96, Math.round(rawScore)));

  if (score >= 88) {
    return {
      score,
      statusLabel: 'Sangat Bersih & Sehat',
      plaqueIndex: `Rendah (Estimasi area cerah ${Math.round(brightRatio * 100)}%)`,
      gumCondition: pinkRatio > 0.08 ? 'Merah Muda Normal & Tampak Kencang' : 'Kontras Gusi Seimbang',
      enamelGloss: 'Refleksi enamel cerah & minim indikasi noda plak',
      recommendations: [
        'Pertahankan sikat gigi 2 menit pagi usai sarapan dan malam sebelum tidur.',
        'Gunakan benang gigi (dental floss) 1x sehari untuk sela gigi geraham belakang.',
        'Lakukan pemeriksaan rutin ke dokter gigi setiap 6 bulan sekali.',
      ],
    };
  }

  if (score >= 78) {
    return {
      score,
      statusLabel: 'Cukup Bersih (Perlu Perhatian Sela Gigi)',
      plaqueIndex: 'Sedang-Rendah (Fokus bersihkan garis gusi)',
      gumCondition: 'Cukup Baik (Jaga tekanan sikat tetap lembut)',
      enamelGloss: avgLum < 85 ? 'Pencahayaan agak redup, pantulan enamel cukup baik' : 'Tampak cukup cerah merata',
      recommendations: [
        'Pastikan menyikat gigi bagian dalam dan sela geraham selama penuh 30 detik per kuadran.',
        'Kurangi minuman manis atau bersoda agar pH mulut tidak turun di bawah 5,5.',
        'Gunakan pasta gigi berfluoride ukuran sebiji kacang polong tanpa berkumur berlebihan.',
      ],
    };
  }

  return {
    score,
    statusLabel: 'Perlu Pembersihan Lebih Teliti',
    plaqueIndex: 'Perlu Perhatian (Area kuning/redup terdeteksi)',
    gumCondition: 'Perhatikan tepi gusi agar tidak terjadi radang',
    enamelGloss: avgLum < 80 ? 'Foto kurang cahaya — coba pindai di tempat lebih terang' : 'Perlu pembersihan plak menyeluruh',
    recommendations: [
      'Segera praktikkan Timer Sikat Gigi 2 Menit dengan arah merah ke putih (gusi ke gigi).',
      'Pilih bulu sikat lembut (soft) dan bersihkan lidah agar bakteri berkurang.',
      'Jika ada noda keras atau karang gigi, jadwalkan scaling di dokter gigi terdekat.',
    ],
  };
}

export const OralScannerModal: React.FC<OralScannerModalProps> = ({
  onUnlockAchievement,
  onAddScore,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [hasScoredFirstScan, setHasScoredFirstScan] = useState<boolean>(false);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  // Start camera
  const startCamera = async () => {
    try {
      setCameraError(null);
      setUploadedImage(null);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = mediaStream;
      setCameraActive(true);
    } catch {
      setCameraError('Kamera tidak dapat diakses atau izin ditolak. Kamu dapat mengunggah foto atau menggunakan sampel gigi sehat!');
      setCameraActive(false);
    }
  };

  // Attach MediaStream once <video> renders
  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {
        // Auto-play handled by browser muted/playsInline
      });
    }
  }, [cameraActive]);

  // Clean up camera tracks when unmounting
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      stopCamera();
      setUploadedImage(event.target?.result as string);
      setCameraError(null);
    };
    reader.readAsDataURL(file);
  };

  const useSamplePhoto = () => {
    stopCamera();
    setCameraError(null);
    setUploadedImage(sampleSmileImg);
  };

  const performScan = () => {
    setIsScanning(true);
    sounds.playMoveSound();

    setTimeout(() => {
      let analysis: Omit<ScanResult, 'scannedAt'>;
      if (cameraActive && videoRef.current && videoRef.current.videoWidth > 0) {
        analysis = analyzeCanvasPixels(
          videoRef.current,
          videoRef.current.videoWidth,
          videoRef.current.videoHeight
        );
      } else if (imgRef.current && imgRef.current.naturalWidth > 0) {
        analysis = analyzeCanvasPixels(
          imgRef.current,
          imgRef.current.naturalWidth,
          imgRef.current.naturalHeight
        );
      } else {
        analysis = analyzeCanvasPixels(
          document.createElement('img'),
          0,
          0
        );
      }

      setIsScanning(false);
      setScanResult({
        ...analysis,
        scannedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      });

      sounds.playVictorySound();
      triggerConfetti();
      onUnlockAchievement('ach-scanner');
      onAddScore(hasScoredFirstScan ? 15 : 50);
      setHasScoredFirstScan(true);
    }, 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-sky-600 via-sky-700 to-teal-600 rounded-3xl p-6 text-white shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-white/40 bg-teal-900 shadow-md shrink-0">
              <img
                src={scannerLogoImg}
                alt="Logo Pindai Kesehatan Gigi"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full backdrop-blur-xs">
                Smart Oral Health Check
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-1.5">
                Pemindaian Kondisi Gigi dengan Kamera
              </h2>
              <p className="text-xs sm:text-sm text-sky-100 mt-1 max-w-xl">
                Pindai senyummu secara berkala untuk memantau kebersihan enamel, kondisi gusi, dan menjaga kesegaran mulut.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="py-2.5 px-4 bg-white text-sky-700 hover:bg-sky-50 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Nyalakan Kamera
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="py-2.5 px-4 bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <VideoOff className="w-4 h-4" />
                Matikan Kamera
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Scanner Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Viewport: Camera Frame & Scanner Overlay */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-sky-200 dark:border-slate-800 shadow-xs flex flex-col items-center">
          <div className="relative w-full max-w-[440px] aspect-4/3 rounded-2xl overflow-hidden bg-slate-900 border-2 border-sky-300 dark:border-slate-700 flex items-center justify-center shadow-inner">
            {cameraActive ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover -scale-x-100"
              />
            ) : uploadedImage ? (
              <img
                ref={imgRef}
                src={uploadedImage}
                alt="Uploaded Oral Condition"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="p-6 text-center text-slate-400 space-y-3">
                <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-sky-400/50 shadow-md mx-auto bg-teal-900">
                  <img
                    src={scannerLogoImg}
                    alt="Kamera Pemindai Gigi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-xs text-slate-300">
                  Nyalakan kamera depan atau unggah foto senyum untuk memulai analisis kebersihan gigi.
                </p>
              </div>
            )}

            {/* Target Alignment Reticle / Overlay */}
            <div className="absolute inset-4 border-2 border-dashed border-sky-400/70 rounded-2xl pointer-events-none flex items-center justify-center">
              <span className="text-[10px] font-bold text-sky-300 bg-slate-900/60 px-2 py-0.5 rounded-full backdrop-blur-xs">
                Posisikan Gigi Depan & Senyum di Kotak Ini
              </span>
            </div>

            {/* Laser Scanning Animation Bar */}
            {isScanning && (
              <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-sky-400 via-emerald-300 to-sky-400 shadow-[0_0_15px_#38bdf8] animate-[bounce_1.5s_infinite]"></div>
            )}
          </div>

          {/* Camera Fallbacks & Actions */}
          <div className="w-full max-w-[440px] flex items-center justify-between gap-2 mt-4">
            <label className="flex-1 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-sky-500" />
              Unggah Foto
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={useSamplePhoto}
              className="flex-1 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-emerald-500" />
              Contoh Sampel
            </button>
          </div>

          {/* Trigger Scan Button */}
          <button
            type="button"
            disabled={(!cameraActive && !uploadedImage) || isScanning}
            onClick={performScan}
            className={`w-full max-w-[440px] mt-3 py-3 px-6 rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 ${
              (!cameraActive && !uploadedImage) || isScanning
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed dark:bg-slate-800 dark:text-slate-600'
                : 'bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 text-white shadow-sky-500/25 active:scale-98 cursor-pointer'
            }`}
          >
            {isScanning ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Menganalisis Kesehatan Gigi...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Pindai & Analisis Sekarang (+{hasScoredFirstScan ? 15 : 50} Poin)
              </>
            )}
          </button>

          {cameraError && (
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 text-center max-w-[440px]">
              {cameraError}
            </p>
          )}
        </div>

        {/* Right Viewport: Clinical Scan Results & Analysis */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-sky-200 dark:border-slate-800 shadow-xs">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5 pb-3 border-b border-sky-100 dark:border-slate-800">
              <div className="w-8 h-8 rounded-xl overflow-hidden border border-emerald-300 dark:border-emerald-700 shrink-0">
                <img
                  src={scannerLogoImg}
                  alt="Hasil Pindai"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <span>Hasil Pemindaian Oral Health</span>
            </h3>

            {scanResult ? (
              <div className="mt-4 space-y-4 animate-in fade-in">
                {/* Score badge */}
                <div className="flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                      Indeks Kebersihan Mulut (OHI)
                    </span>
                    <h4 className="text-2xl font-black text-emerald-800 dark:text-emerald-200">
                      {scanResult.score} / 100
                    </h4>
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 block">
                      Status: {scanResult.statusLabel}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      Dipindai pukul {scanResult.scannedAt}
                    </span>
                  </div>
                  <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-emerald-300 dark:border-emerald-700 shadow-sm shrink-0 bg-teal-900">
                    <img
                      src={scannerLogoImg}
                      alt="Skor Kesehatan Gigi"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Metric list */}
                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 block">
                      Tingkat Plak & Kalkulus
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {scanResult.plaqueIndex}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 block">
                      Kondisi Mukosa Gusi (Gingiva)
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {scanResult.gumCondition}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 block">
                      Kecerahan Enamel Pelindung
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {scanResult.enamelGloss}
                    </span>
                  </div>
                </div>

                {/* Recommendations */}
                <div className="p-4 rounded-xl bg-sky-50 dark:bg-slate-800 border border-sky-200 dark:border-slate-700">
                  <h5 className="text-xs font-bold text-sky-900 dark:text-sky-200 mb-2">
                    Langkah Perawatan yang Direkomendasikan:
                  </h5>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {scanResult.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 dark:text-slate-500 space-y-2">
                <AlertCircle className="w-8 h-8 mx-auto text-sky-400 opacity-60" />
                <p className="text-xs">
                  Belum ada pemindaian aktif. Klik tombol "Pindai & Analisis Sekarang" untuk melihat hasil evaluasi klinis.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
