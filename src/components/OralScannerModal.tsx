import React, { useState, useRef, useEffect } from 'react';
import { Camera, RefreshCw, CheckCircle2, ShieldCheck, Sparkles, AlertCircle, Upload, Eye } from 'lucide-react';
import { sounds } from '../utils/soundEffects';
import { triggerConfetti } from '../utils/confetti';

interface OralScannerModalProps {
  onUnlockAchievement: (badgeId: string) => void;
  onAddScore: (points: number) => void;
}

interface ScanResult {
  score: number;
  plaqueIndex: string;
  gumCondition: string;
  enamelGloss: string;
  recommendations: string[];
  scannedAt: string;
}

export const OralScannerModal: React.FC<OralScannerModalProps> = ({
  onUnlockAchievement,
  onAddScore,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  // Start camera
  const startCamera = async () => {
    try {
      setCameraError(null);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      setStream(mediaStream);
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch {
      setCameraError('Kamera tidak dapat diakses atau izin ditolak. Kamu dapat mengunggah foto atau menggunakan sampel gigi sehat!');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
      setCameraActive(false);
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setUploadedImage(event.target?.result as string);
      stopCamera();
    };
    reader.readAsDataURL(file);
  };

  const useSamplePhoto = () => {
    // Healthy smile photo
    setUploadedImage('/src/assets/images/puzzle_healthy_smile_1792925489077.jpg');
    stopCamera();
  };

  const performScan = () => {
    setIsScanning(true);
    sounds.playMoveSound();

    setTimeout(() => {
      setIsScanning(false);
      const mockResult: ScanResult = {
        score: 94,
        plaqueIndex: 'Sangat Rendah (Plak < 8%)',
        gumCondition: 'Merah Muda Normal & Kencang (Tanpa Radang)',
        enamelGloss: 'Refleksi Enamel Baik & Bebas Noda Kopi/Teh',
        recommendations: [
          'Pertahankan menyikat gigi 2 menit pagi usai sarapan dan malam sebelum tidur.',
          'Bulu sikat gigi masih tampak efektif, ganti jika sudah mencapai 3 bulan.',
          'Gunakan benang gigi (dental floss) 1x sehari untuk sela gigi geraham belakang.',
        ],
        scannedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      };

      setScanResult(mockResult);
      sounds.playVictorySound();
      triggerConfetti();
      onUnlockAchievement('ach-scanner');
      onAddScore(50);
    }, 2400);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 rounded-3xl p-6 text-white shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full backdrop-blur-xs">
              AI Smart Oral Health Check
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-1">
              Pemindaian Kondisi Gigi dengan Kamera
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 mt-1 max-w-xl">
              Pindai senyummu secara berkala untuk memantau kebersihan enamel, mendeteksi plak dini, dan menjaga kesegaran gusi.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!cameraActive && (
              <button
                type="button"
                onClick={startCamera}
                className="py-2.5 px-4 bg-white text-sky-700 hover:bg-sky-50 font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                Nyalakan Kamera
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
                className="w-full h-full object-cover mirror"
              />
            ) : uploadedImage ? (
              <img
                src={uploadedImage}
                alt="Uploaded Oral Condition"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="p-6 text-center text-slate-400 space-y-3">
                <Camera className="w-12 h-12 mx-auto text-sky-400 opacity-60" />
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
              className="flex-1 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center gap-1.5"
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
                : 'bg-sky-500 hover:bg-sky-600 text-white shadow-sky-500/25 active:scale-98'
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
                Pindai & Analisis Sekarang (+50 Poin)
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
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-sky-100 dark:border-slate-800">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              Hasil Pemindaian Oral Health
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
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Status: Sangat Bersih & Sehat
                    </span>
                  </div>
                  <span className="text-4xl">🦷✨</span>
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
