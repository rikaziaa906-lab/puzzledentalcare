import React, { useState } from 'react';
import { ChatMessage } from '../types';
import { DENTIST_PROFILES } from '../data/educationalContent';
import { sounds } from '../utils/soundEffects';
import {
  Send,
  MessageSquare,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Clock,
  User,
  HelpCircle,
} from 'lucide-react';
import dentistLogoImg from '../assets/images/icon_dental_dentist_1796960934522.jpg';

export const DentistConsultation: React.FC = () => {
  const [selectedDentist, setSelectedDentist] = useState(DENTIST_PROFILES[0]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'dentist',
      senderName: DENTIST_PROFILES[0].name,
      text: `Halo adik! Selamat datang di layanan konsultasi GigiSehat Edu. Saya ${DENTIST_PROFILES[0].name}, spesialis kesehatan gigi remaja. Ada keluhan tentang gigi ngilu, gusi berdarah, atau tips menyikat gigi yang ingin kamu tanyakan hari ini?`,
      timestamp: '08:00',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const quickQuestions = [
    'Gigi saya sering ngilu saat minum dingin, ini kenapa dok?',
    'Bagaimana cara sikat gigi yang benar jika pakai behel kawat gigi?',
    'Kenapa gusi saya suka berdarah saat sikat gigi?',
    'Berapa bulan sekali sebaiknya ganti sikat gigi?',
    'Apakah gigi berlubang kecil bisa sembuh sendiri?',
  ];

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text) return;

    const time = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      senderName: 'Kamu',
      text,
      timestamp: time,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    sounds.playMoveSound();
    setIsTyping(true);

    // Generate intelligent clinical response
    setTimeout(() => {
      let reply = '';
      const lower = text.toLowerCase();

      if (lower.includes('ngilu') || lower.includes('dingin') || lower.includes('sensitif')) {
        reply = `Rasa ngilu saat minum dingin umumnya terjadi karena lapisan terluar enamel terkikis atau gusi sedikit menyusut, sehingga saluran saraf kecil di lapisan dentin (dentinal tubules) terekspos.

Langkah yang disarankan:
1. Hindari sikat gigi berbulu keras (hard) dan jangan menyikat dengan gerakan horizontal menggosok kencang.
2. Gunakan pasta gigi khusus gigi sensitif yang mengandung Potassium Nitrate 5% atau NovaMin selama 2-4 minggu secara teratur.
3. Hindari makanan/minuman yang terlalu asam seperti soda atau jeruk tanpa berkumur air putih setelahnya.`;
      } else if (lower.includes('behel') || lower.includes('kawat') || lower.includes('orto')) {
        reply = `Untuk pengguna behel, kebersihan gigi harus 2x lebih teliti karena sisa makanan sangat mudah tersangkut di braket:

1. Gunakan sikat gigi khusus ortodonti dengan bulu berbentuk huruf 'V' (alur tengah lebih pendek).
2. Bersihkan celah di bawah kawat menggunakan 'sikat interdental' mini.
3. Selalu bersihkan dengan sudut 45 derajat dari atas braket ke bawah, dan dari bawah braket ke atas.
4. Gunakan dental floss benang gigi khusus dengan threader minimal setiap malam sebelum tidur!`;
      } else if (lower.includes('berdarah') || lower.includes('gusi') || lower.includes('radang')) {
        reply = `Gusi yang mudah berdarah saat menyikat gigi adalah tanda awal Gingivitis (radang gusi), yang disebabkan oleh tumpukan plak bakteri di garis gusi.

Jangan takut untuk menyikat gigi! Justru bila tidak disikat, bakteri akan semakin banyak dan gusi makin bengkak.
Gunakan sikat berbulu 'Soft', lakukan teknik 'Modified Bass' (sudut 45 derajat memutar lembut), dan berkumurlah dengan air garam hangat atau obat kumur antiseptik tanpa alkohol. Bila dalam 1 minggu masih berdarah, segera periksa untuk pembersihan karang gigi (scaling).`;
      } else if (lower.includes('ganti') || lower.includes('sikat gigi')) {
        reply = `Sikat gigi wajib diganti setiap 3 bulan sekali, atau LEBIH CEPAT jika bulu sikat sudah mekar/bengkok!
Bulu sikat yang sudah mekar tidak lagi efektif mengangkat plak, malah bisa melukai jaringan gusi yang lembut.`;
      } else if (lower.includes('sembuh') || lower.includes('lubang') || lower.includes('karies')) {
        reply = `Gigi yang sudah berlubang (terbentuk kavitasi/rongga) TIDAK BISA menutup atau sembuh sendiri seperti luka kulit, karena sel enamel tidak memiliki kemampuan regenerasi langsung.

Lubang gigi harus dibersihkan oleh dokter gigi dan ditambal dengan bahan sewarna gigi (resin komposit). Namun, jika baru berupa bercak putih (white spot) awal, proses demineralisasi masih bisa diperbaiki dengan aplikasi Fluoride rutin!`;
      } else {
        reply = `Pertanyaan yang sangat bagus! Menjaga kebersihan gigi dan mulut di masa remaja (12-15 tahun) adalah fondasi senyum sehat seumur hidup.

Kuncinya adalah:
1. Menyikat gigi minimal 2 menit penuh dengan metode 4 kuadran.
2. Sikat 2 kali sehari: pagi setelah sarapan dan malam tepat sebelum tidur.
3. Batasi camilan manis lengket dan minuman bersoda.
4. Jangan lupa periksa rutin ke dokter gigi setiap 6 bulan sekali ya!`;
      }

      const dentistMsg: ChatMessage = {
        id: `dentist-${Date.now()}`,
        sender: 'dentist',
        senderName: selectedDentist.name,
        text: reply,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, dentistMsg]);
      setIsTyping(false);
      sounds.playQuadrantChangeSound();
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-sky-600 via-sky-700 to-teal-600 rounded-3xl p-6 text-white shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-white/40 bg-teal-900 shadow-md shrink-0">
              <img
                src={dentistLogoImg}
                alt="Logo Konsultasi Dokter Gigi"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full backdrop-blur-xs">
                Konsultasi Medis Tersertifikasi
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-1.5">
                Tanya Dokter Gigi Ahli Remaja
              </h2>
              <p className="text-xs sm:text-sm text-sky-100 mt-1 max-w-xl">
                Konsultasikan keluhan seputar gigi ngilu, kawat behel, gusi berdarah, dan tips senyum percaya diri langsung di aplikasi.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-xs px-3 py-2 rounded-2xl border border-white/20 text-xs shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="font-semibold">Dokter Siaga Online</span>
          </div>
        </div>
      </div>

      {/* Main Chat Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Doctor Selection Card */}
        <div className="lg:col-span-4 space-y-3">
          <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            01. Pilih Dokter Gigi Spesialis:
          </h4>
          {DENTIST_PROFILES.map((doc) => {
            const isSelected = selectedDentist.id === doc.id;
            return (
              <button
                key={doc.id}
                onClick={() => setSelectedDentist(doc)}
                className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 shadow-xs ring-1 ring-sky-500'
                    : 'border-slate-200 dark:border-slate-800 hover:border-sky-300 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-teal-900 shrink-0 border border-sky-200 dark:border-slate-700 shadow-2xs">
                    <img
                      src={dentistLogoImg}
                      alt={doc.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {doc.name}
                    </h5>
                    <p className="text-[11px] text-sky-600 dark:text-sky-400 font-medium truncate">
                      {doc.specialty}
                    </p>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
                      {doc.sip}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}

          {/* Quick FAQ Questions */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 space-y-2.5">
            <h5 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-sky-600 shrink-0" />
              02. Pertanyaan Sering Ditanyakan:
            </h5>
            <div className="space-y-1.5">
              {quickQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(q)}
                  className="w-full text-left p-2.5 rounded-xl text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 hover:bg-sky-50 hover:text-sky-600 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Live Chat Stream */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl border border-sky-200 dark:border-slate-800 shadow-xs flex flex-col h-[580px] overflow-hidden">
          {/* Active Doctor Header */}
          <div className="p-4 border-b border-sky-100 dark:border-slate-800 bg-sky-50/50 dark:bg-slate-800/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl overflow-hidden bg-teal-900 border border-sky-200 dark:border-slate-700 shadow-xs shrink-0">
                <img
                  src={dentistLogoImg}
                  alt={selectedDentist.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  {selectedDentist.name}
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {selectedDentist.hospital} · {selectedDentist.sip}
                </p>
              </div>
            </div>

            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg">
              ● Siap Menjawab
            </span>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 mb-1 px-1">
                    {msg.senderName} · {msg.timestamp}
                  </span>
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      isUser
                        ? 'bg-sky-500 text-white rounded-tr-xs shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-xs whitespace-pre-line border border-slate-200/80 dark:border-slate-700 shadow-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-2 p-3 text-xs text-slate-400 italic">
                <span className="w-2 h-2 rounded-full bg-sky-500 animate-ping"></span>
                {selectedDentist.name} sedang mengetik tanggapan medis...
              </div>
            )}
          </div>

          {/* Chat Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 border-t border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ketik pertanyaan seputar kesehatan gigi & mulut kamu di sini..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="py-2.5 px-4 bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Kirim
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
