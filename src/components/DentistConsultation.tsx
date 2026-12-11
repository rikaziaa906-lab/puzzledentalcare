import React, { useState } from 'react';
import { ChatMessage } from '../types';
import { DENTIST_PROFILES } from '../data/educationalContent';
import { sounds } from '../utils/soundEffects';
import {
  Send,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';
import askDentistImg from '../assets/images/icon_ask_dentist_emblem_1796970845886.jpg';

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
      {/* Header Banner (Fresh Mint-Lavender Pastel contrasting with Yellow Ask-Dentist Logo) */}
      <div className="bg-gradient-to-r from-emerald-100 via-teal-50 to-violet-100 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-2 border-emerald-300 dark:border-slate-700 rounded-3xl p-6 text-slate-950 dark:text-white shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-16 h-16 sm:w-18 sm:h-18 p-1.5 rounded-2xl border-2 border-orange-400 dark:border-slate-600 bg-orange-200 shadow-sm shrink-0">
              <div className="w-full h-full rounded-xl overflow-hidden">
                <img
                  src={askDentistImg}
                  alt="Logo Tanya Dokter Gigi"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.08]"
                />
              </div>
            </div>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider bg-white/90 dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-slate-600 px-3 py-1 rounded-full">
                Konsultasi Medis Tersertifikasi
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-1.5 text-slate-950 dark:text-white">
                Tanya Dokter Gigi Ahli Remaja
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 max-w-xl">
                Konsultasikan keluhan seputar gigi ngilu, kawat behel, gusi berdarah, dan tips senyum percaya diri langsung di aplikasi.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-white/90 dark:bg-slate-800 px-3 py-2 rounded-2xl border border-emerald-300 dark:border-slate-600 text-xs text-emerald-900 dark:text-emerald-300 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-bold">Dokter Siaga Online</span>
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
          {DENTIST_PROFILES.map((doc, idx) => {
            const isSelected = selectedDentist.id === doc.id;
            const selectedColor =
              idx % 2 === 0
                ? 'border-emerald-500 bg-emerald-200 dark:bg-emerald-300 shadow-xs ring-1 ring-emerald-500'
                : 'border-violet-500 bg-violet-200 dark:bg-violet-300 shadow-xs ring-1 ring-violet-500';
            return (
              <button
                key={doc.id}
                onClick={() => setSelectedDentist(doc)}
                className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer group ${
                  isSelected
                    ? selectedColor
                    : 'border-amber-200/80 dark:border-slate-800 hover:border-amber-400 hover:bg-amber-100 active:bg-amber-200 bg-[#FFFDF9] dark:bg-slate-900 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-14 h-14 p-1 rounded-2xl shrink-0 border-2 shadow-2xs flex items-center justify-center ${
                    idx % 2 === 0
                      ? 'bg-orange-200 border-orange-400 dark:bg-orange-300/80 dark:border-orange-500'
                      : 'bg-emerald-200 border-emerald-400 dark:bg-emerald-300/80 dark:border-emerald-500'
                  }`}>
                    {doc.photoUrl ? (
                      <div className="w-full h-full rounded-xl overflow-hidden bg-white">
                        <img
                          src={doc.photoUrl}
                          alt={doc.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    ) : (
                      <span className="text-2xl">{doc.avatar || '🩺'}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h5 className={`text-xs font-extrabold truncate ${
                      isSelected ? 'text-slate-950' : 'text-slate-900 dark:text-white group-hover:text-slate-950 dark:group-hover:text-white'
                    }`}>
                      {doc.name}
                    </h5>
                    <p className={`text-[11px] font-bold truncate ${
                      isSelected ? 'text-slate-900' : 'text-emerald-700 dark:text-emerald-400 group-hover:text-slate-900'
                    }`}>
                      {doc.specialty}
                    </p>
                    <span className={`text-[10px] block mt-0.5 ${
                      isSelected ? 'text-slate-800 font-semibold' : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-300'
                    }`}>
                      {doc.sip}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}

          {/* Quick FAQ Questions */}
          <div className="p-4 rounded-2xl bg-[#FFFDF9] dark:bg-slate-900 border border-amber-200 dark:border-slate-800 space-y-2.5">
            <h5 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
              02. Pertanyaan Sering Ditanyakan:
            </h5>
            <div className="space-y-1.5">
              {quickQuestions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(q)}
                  className="w-full text-left p-2.5 rounded-xl border border-stone-200/70 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-stone-50 dark:bg-slate-800 hover:bg-amber-200 hover:text-slate-950 hover:border-amber-400 active:bg-emerald-200 active:text-slate-950 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Live Chat Stream */}
        <div className="lg:col-span-8 bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl border border-amber-200/90 dark:border-slate-800 shadow-xs flex flex-col h-[580px] overflow-hidden">
          {/* Active Doctor Header */}
          <div className="p-4 border-b border-amber-100 dark:border-slate-800 bg-amber-50/70 dark:bg-slate-800/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 p-1 rounded-2xl border-2 flex items-center justify-center shadow-xs shrink-0 ${
                selectedDentist.id === 'doc-1'
                  ? 'bg-orange-200 border-orange-400 dark:bg-orange-300/80 dark:border-orange-500'
                  : 'bg-emerald-200 border-emerald-400 dark:bg-emerald-300/80 dark:border-emerald-500'
              }`}>
                {selectedDentist.photoUrl ? (
                  <div className="w-full h-full rounded-xl overflow-hidden bg-white">
                    <img
                      src={selectedDentist.photoUrl}
                      alt={selectedDentist.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                ) : (
                  <span className="text-2xl">{selectedDentist.avatar || '🩺'}</span>
                )}
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  {selectedDentist.name}
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {selectedDentist.hospital} · {selectedDentist.sip}
                </p>
              </div>
            </div>

            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg">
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
                        ? 'bg-emerald-600 text-white rounded-tr-xs shadow-xs'
                        : 'bg-stone-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-xs whitespace-pre-line border border-amber-200/70 dark:border-slate-700 shadow-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-2 p-3 text-xs text-slate-500 italic">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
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
            className="p-3 border-t border-amber-100 dark:border-slate-800 bg-[#FFFDF9] dark:bg-slate-900 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ketik pertanyaan seputar kesehatan gigi & mulut kamu di sini..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-amber-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className="py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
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
