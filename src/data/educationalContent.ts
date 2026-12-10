import {
  PuzzleLevelData,
  EducationalArticle,
  FoodItem,
  DentalToolRecommendation,
  AchievementBadge,
  LeaderboardEntry,
} from '../types';
import mascotChampionImg from '../assets/images/mascot_tooth_champion_1792925489190.jpg';
import puzzleGigiSuperImg from '../assets/images/puzzle_animasi_gigi_super_1792926410590.jpg';
import puzzleSikatCeriaImg from '../assets/images/puzzle_animasi_sikat_ceria_1792926411025.jpg';
import puzzleSahabatGigiImg from '../assets/images/puzzle_animasi_sahabat_gigi_1792926410749.jpg';
import posterInfografisImg from '../assets/images/poster_infografis_gigi_sehat_1792930456839.jpg';

export const MASCOT_IMAGE_URL = mascotChampionImg;

export const PUZZLE_LEVELS: PuzzleLevelData[] = [
  {
    id: 1,
    title: 'Si Gigi Super & Baju Zirah Pelindung',
    levelName: 'Level 1: Pemula (3x3)',
    difficulty: 'Pemula (3x3)',
    gridSize: 3,
    imageSrc: puzzleGigiSuperImg,
    description: 'Susun gambar Si Gigi Super berjubah merah yang ceria menjaga kebersihan mulutmu!',
    rewardPoints: 100,
    quizQuestion: {
      id: 'q1',
      question: 'Apa nama bagian terluar gigi yang berwarna putih berkilau dan berfungsi seperti "baju zirah" pelindung dari kuman?',
      options: [
        'Lapisan Enamel (Pelindung Luar Gigi)',
        'Saraf Gigi',
        'Gusi Merah',
        'Akar Gigi',
      ],
      correctIndex: 0,
      explanation: 'Hebat! Enamel adalah lapisan terluar gigi yang paling kuat, ibarat baju zirah pahlawan super yang melindungi gigi dari serangan asam makanan dan kuman.',
      hint: 'Bagian ini yang terlihat putih mengkilap saat kamu tersenyum di cermin!',
      relatedMaterialTopic: 'Struktur & Lapisan Perlindungan Enamel Gigi',
      materialSummary: 'Enamel adalah jaringan tubuh manusia yang paling keras dan padat mineral kalsium-fosfat. Enamel melindungi dentin dan saraf di dalamnya dari asam bakteri penyebab gigi berlubang.',
    },
  },
  {
    id: 2,
    title: 'Aksi Sikat Gigi Ceria di Depan Cermin',
    levelName: 'Level 2: Menengah (4x4)',
    difficulty: 'Menengah (4x4)',
    gridSize: 4,
    imageSrc: puzzleSikatCeriaImg,
    description: 'Susun gambar siswa yang asyik menyikat gigi dengan busa lembut dan air segar!',
    rewardPoints: 200,
    quizQuestion: {
      id: 'q2',
      question: 'Berapa lama waktu ideal menyikat gigi yang disarankan dokter gigi agar semua kuman terangkat bersih?',
      options: [
        'Cukup 15 detik saja',
        '1 menit cepat-cepat',
        'Minimal 2 menit (120 detik)',
        'Setengah jam',
      ],
      correctIndex: 2,
      explanation: 'Pintar sekali! 2 menit adalah waktu yang pas. Bagi mulutmu menjadi 4 bagian, lalu sikat masing-masing bagian santai selama 30 detik.',
      hint: 'Waktunya sama dengan menyanyikan lagu favoritmu selama 120 detik.',
      relatedMaterialTopic: 'Durasi & Teknik Sikat Gigi 2 Menit (4 Kuadran)',
      materialSummary: 'Menyikat gigi idealnya 120 detik (30 detik per kuadran mulut) dengan bulu lembut berujung membulat agar plak terangkat sempurna tanpa mengikis leher gusi.',
    },
  },
  {
    id: 3,
    title: 'Pesta Buah & Susu Sahabat Gigi',
    levelName: 'Level 3: Mahir (5x5)',
    difficulty: 'Mahir (5x5)',
    gridSize: 5,
    imageSrc: puzzleSahabatGigiImg,
    description: 'Tantangan 25 keping animasi! Sahabat gigi yang bergembira makan apel renyah dan minum susu.',
    rewardPoints: 350,
    quizQuestion: {
      id: 'q3',
      question: 'Kapan waktu yang paling wajib untuk menyikat gigi agar kuman tidak pesta semalaman?',
      options: [
        'Malam hari tepat sebelum tidur',
        'Saat jam istirahat sekolah',
        'Hanya saat mau jalan-jalan sore',
        'Cukup seminggu sekali',
      ],
      correctIndex: 0,
      explanation: 'Tepat sekali! Saat kita tidur malam, air liur berkurang drastis sehingga kuman sangat mudah merusak gigi. Makanya wajib sikat gigi sebelum tidur!',
      hint: 'Lakukan sebelum kamu naik ke tempat tidur untuk tidur malam.',
      relatedMaterialTopic: 'Jadwal Rutinitas: Pagi Setelah Sarapan & Malam Sebelum Tidur',
      materialSummary: 'Saat tidur malam, produksi air liur pembersih alami mulut menurun hingga 80%. Sikat gigi malam hari mencegah bakteri memfermentasi sisa makanan menjadi asam perusak gigi.',
    },
  },
];

export const EDUCATIONAL_ARTICLES: EducationalArticle[] = [
  {
    id: 'art-poster-1',
    category: 'poster',
    title: 'Poster Edukasi: 6 Langkah Emas Gigi Sehat & Senyum Ceria',
    summary: 'Infografis lengkap tentang sikat gigi 2 menit, bulu sikat lembut, makanan bergizi, benang gigi, dan periksa rutin 6 bulan.',
    readTime: '1 menit',
    audioDurationSec: 80,
    posterUrl: posterInfografisImg,
    author: 'Kemenkes & Tim UKS SMP',
    createdAt: '2026-10-25',
    content: `Poster Edukasi Kesehatan Gigi Remaja:
1. Sikat Gigi 2 Menit: Lakukan dua kali sehari, pagi setelah sarapan dan malam sebelum tidur.
2. Sikat Gigi Berbulu Lembut: Gunakan sikat gigi lembut (soft) agar tidak melukai gusi.
3. Makan Makanan Bergizi: Perbanyak makan buah renyah seperti apel dan sayuran berserat, serta minum susu berkalsium.
4. Gunakan Benang Gigi (Dental Floss): Bersihkan sela-sela gigi yang tidak terjangkau bulu sikat.
5. Kunjungi Dokter Gigi Rutin: Periksa setiap 6 bulan sekali untuk pembersihan karang gigi dan deteksi dini karies.`,
    keyTakeaways: [
      '6 langkah mudah menjaga senyum tetap cerah dan percaya diri.',
      'Sikat gigi minimal 2 menit 2x sehari.',
      'Kombinasikan sikat gigi dengan pemakaian benang gigi dan makanan bergizi.',
    ],
  },
  {
    id: 'art-1',
    category: 'teknik',
    title: 'Cara Asyik Menyikat Gigi yang Benar untuk Remaja',
    summary: 'Kenali 3 cara menggosok gigi: Gerakan Gusi ke Gigi, Gerakan Mengunyah, dan Gerakan Memutar Lembut.',
    readTime: '2 menit',
    audioDurationSec: 120,
    content: `Menggosok gigi itu tidak boleh terlalu keras seperti menyikat lantai! Gigi dan gusi kita butuh sentuhan lembut.

1. Gerakan dari Gusi ke Gigi (Merah ke Putih):
Gerakkan sikat dari warna merah (gusi) menuju warna putih (gigi).
- Untuk gigi atas: sapu sikat ke arah bawah.
- Untuk gigi bawah: sapu sikat ke arah atas.
Gerakan ini membuat kotoran di sela gigi keluar tanpa melukai gusi!

2. Gerakan Maju-Mundur di Gigi Geraham:
Gunakan gerakan maju-mundur lurus KHUSUS pada permukaan kunyah gigi geraham belakang yang punya parit lekukan. Jangan gunakan cara ini di gigi depan ya, agar leher gigimu tidak terkikis.

3. Gerakan Memutar Lembut (Sudut Miring 45 Derajat):
Miringkan bulu sikat 45 derajat menyentuh garis gusi, lalu buat putaran lingkaran kecil secara lembut. Ini adalah cara paling jitu membersihkan sisa makanan yang ngumpet di tepi gusi.`,
    keyTakeaways: [
      'Ingat aturan "Merah ke Putih": dari gusi ke gigi.',
      'Sikat bagian kunyah geraham dengan gerakan maju-mundur.',
      'Gunakan gerakan memutar lembut dengan sikat berbulu halus.',
    ],
  },
  {
    id: 'art-2',
    category: 'alat',
    title: 'Memilih Sikat dan Pasta Gigi yang Pas Buat Kamu',
    summary: 'Pilihlah sikat berbulu lembut (soft) dan pasta gigi berfluoride agar gigimu tetap kuat.',
    readTime: '2 menit',
    audioDurationSec: 100,
    content: `Peralatan sikat gigi yang bagus tidak harus mahal, yang penting tepat:

1. Pilih Bulu Sikat yang Halus dan Lembut (Soft):
Jangan gunakan bulu sikat yang keras dan kaku karena bisa membuat gusi berdarah dan lapisan gigi terkikis. Cari tulisan "Soft" atau "Ultra Soft" di kemasannya.

2. Pasta Gigi Mengandung Fluoride:
Fluoride adalah mineral ajaib yang menguatkan kembali lapisan luar gigi dari asam makanan. Gunakan pasta gigi seukuran sebutir kacang polong.

3. Khusus yang Memakai Kawat Gigi (Behel):
Gunakan sikat gigi khusus behel yang bulu tengahnya berlubang (alur V) dan gunakan sikat kecil (interdental) untuk membersihkan celah di sela kawat.

4. Ganti Sikat Gigi Setiap 3 Bulan:
Kalau bulu sikatmu sudah mekar atau bengkok, segera ganti dengan yang baru karena sudah tidak bisa membersihkan gigi dengan bersih.`,
    keyTakeaways: [
      'Selalu cari sikat bertanda "Soft" atau lembut.',
      'Pasta gigi fluoride melindungi gigi dari lubang.',
      'Ganti sikat gigi setiap 3 bulan sekali.',
    ],
  },
  {
    id: 'art-3',
    category: 'makanan',
    title: 'Makanan Sahabat Gigi vs Makanan Perusak Gigi',
    summary: 'Makanan yang bikin gigi kuat seperti keju, apel, susu vs makanan manis dan minuman bersoda.',
    readTime: '2 menit',
    audioDurationSec: 110,
    content: `Gigi kita sangat suka dengan makanan bergizi dan segar:

Makanan Sahabat Gigi:
- Keju dan Susu: Kaya kalsium yang menutrisi gigi dan cepat menetralkan rasa asam di mulut.
- Buah Apel dan Pir Renyah: Membantu memijat gusi dan merangsang air liur pembersih alami mulut.
- Sayuran Hijau: Menjaga gusi tetap kenyal dan tidak mudah berdarah.
- Air Putih: Membilas sisa manis setelah makan.

Makanan yang Perlu Dibatasi:
- Minuman Bersoda: Sangat asam dan manis, bisa membuat lapisan gigi tipis dan ngilu.
- Permen Lengket dan Cokelat Manis: Menempel lama di parit gigi geraham.
- Menggigit Es Batu: Es batu yang keras bisa membuat gigi retak atau sompal!`,
    keyTakeaways: [
      'Minum air putih setelah makan manis untuk membilas asam.',
      'Apel dan keju adalah camilan terbaik untuk gigi sehat.',
      'Hindari kebiasaan menggigit es batu yang keras.',
    ],
  },
  {
    id: 'art-4',
    category: 'kebiasaan',
    title: 'Kenapa Perlu Periksa ke Dokter Gigi Setiap 6 Bulan?',
    summary: 'Periksa gigi rutin itu tidak sakit, justru mencegah gigi berlubang sebelum terasa sakit.',
    readTime: '2 menit',
    audioDurationSec: 90,
    content: `Banyak teman-teman yang baru ke dokter gigi saat giginya sudah bengkak atau sakit sekali. Padahal periksa rutin jauh lebih nyaman!

1. Deteksi Dini:
Dokter gigi bisa melihat calon lubang kecil sebelum lubang itu membesar dan terasa sakit.

2. Membersihkan Karang Gigi:
Sisa makanan yang menempel lama bisa mengeras menjadi batu karang gigi. Karang gigi ini tidak bisa lepas hanya dengan sikat gigi di rumah, dan butuh dibersihkan oleh dokter gigi.

3. Nafas Jadi Lebih Segar:
Setelah karang gigi dan kuman dibersihkan, mulut terasa ringan, bersih, dan nafas segar penuh percaya diri!`,
    keyTakeaways: [
      'Periksa ke dokter gigi tiap 6 bulan sekali.',
      'Mencegah selalu lebih mudah dan tidak sakit daripada mengobati.',
    ],
  },
];

export const FOOD_DATABASE: FoodItem[] = [
  {
    id: 'f1',
    name: 'Keju Lezat & Gurih',
    type: 'healthy',
    icon: '🧀',
    category: 'Sumber Kalsium',
    why: 'Keju mengembalikan kalsium ke gigi dan membuat suasana mulut tidak asam.',
    dentalFact: 'Makan sepotong kecil keju setelah makan bisa menetralkan asam di mulut dalam 3 menit!',
  },
  {
    id: 'f2',
    name: 'Apel Merah Renyah',
    type: 'healthy',
    icon: '🍎',
    category: 'Buah Berserat',
    why: 'Serat renyahnya membersihkan sisa makanan dan memijat gusi secara alami.',
    dentalFact: 'Apel sering disebut sebagai sikat gigi alami karena membantu membersihkan sela gigi.',
  },
  {
    id: 'f3',
    name: 'Susu Segar',
    type: 'healthy',
    icon: '🥛',
    category: 'Minuman Sehat',
    why: 'Mengandung kalsium dan vitamin D untuk membuat tulang rahang dan gigi kokoh.',
    dentalFact: 'Protein susu membuat lapisan tipis pelindung yang menjaga gigi dari kuman.',
  },
  {
    id: 'f4',
    name: 'Wortel Segar',
    type: 'healthy',
    icon: '🥕',
    category: 'Sayuran Kaya Vitamin',
    why: 'Mengunyah wortel membuat air liur keluar lebih banyak untuk membilas kuman.',
    dentalFact: 'Banyak mengandung vitamin A yang menjaga gusi tetap merah muda dan sehat.',
  },
  {
    id: 'f5',
    name: 'Air Putih Bersih',
    type: 'healthy',
    icon: '💧',
    category: 'Minuman Terbaik',
    why: 'Membilas kuman dan sisa gula di mulut secara instan tanpa ada kalori manis.',
    dentalFact: 'Minum air putih setelah makan manis bisa membuang 60% sisa gula di sela gigi!',
  },
  {
    id: 'f6',
    name: 'Minuman Bersoda & Cola',
    type: 'harmful',
    icon: '🥤',
    category: 'Minuman Asam & Manis',
    why: 'Sangat asam dan banyak gula, bisa langsung mengikis lapisan luar gigi.',
    dentalFact: 'Kandungan asam pada minuman bersoda bisa mulai melarutkan lapisan enamel gigimu!',
  },
  {
    id: 'f7',
    name: 'Permen Manis & Karamel Lengket',
    type: 'harmful',
    icon: '🍬',
    category: 'Gula Lengket',
    why: 'Menempel erat di sela gigi dan jadi makanan empuk kuman penyebab lubang.',
    dentalFact: 'Permen yang lengket bisa bertahan berjam-jam di sela gigi jika tidak segera disikat.',
  },
  {
    id: 'f8',
    name: 'Es Batu (Bila Dikunyah Keras)',
    type: 'harmful',
    icon: '🧊',
    category: 'Benda Keras',
    why: 'Menggigit es batu keras bisa membuat gigimu retak halus atau sompal.',
    dentalFact: 'Suhu yang terlalu dingin dan keras bisa membuat saraf gigi kaget dan ngilu.',
  },
  {
    id: 'f9',
    name: 'Minuman Boba Ekstra Manis',
    type: 'harmful',
    icon: '🧋',
    category: 'Gula Cair & Tapioka',
    why: 'Gula sirupnya sangat pekat dan butiran bobanya mudah menempel di sekitar gusi.',
    dentalFact: 'Satu gelas boba manis bisa berisi sampai belasan sendok teh gula cair!',
  },
];

export const TOOL_RECOMMENDATIONS: DentalToolRecommendation[] = [
  {
    id: 'rec-normal',
    userCondition: 'Gigi & Gusi Sehat Normal',
    recommendedBrush: {
      type: 'Sikat Gigi Berbulu Lembut (Soft)',
      bristle: 'Bulu halus lembut yang nyaman di gusi',
      headSize: 'Ukuran kepala sikat sedang agar bisa menjangkau gigi geraham paling belakang',
      features: ['Gagang sikat anti-slip', 'Pembersih lidah di belakang sikat'],
    },
    recommendedPaste: {
      type: 'Pasta Gigi Fluoride Pencegah Gigi Berlubang',
      activeIngredients: ['Fluoride Penguat Enamel', 'Xylitol Alami'],
      description: 'Menjaga gigi tetap kuat, mencegah kuman berkembang biak, dan nafas wangi segar.',
    },
    extraTips: 'Sikat gigi 2 kali sehari: pagi usai sarapan dan malam sebelum tidur.',
  },
  {
    id: 'rec-braces',
    userCondition: 'Memakai Kawat Gigi (Behel)',
    recommendedBrush: {
      type: 'Sikat Gigi Khusus Behel (Bulu Alur Huruf V) + Sikat Celah Kecil',
      bristle: 'Bulu dengan alur huruf V yang pas melewati kawat dan braket behel',
      headSize: 'Kepala sikat ramping dan fleksibel',
      features: ['Alur khusus kawat behel', 'Dilengkapi sikat interdental mini untuk sela kawat'],
    },
    recommendedPaste: {
      type: 'Pasta Gigi Perlindungan Ekstra dengan Fluoride',
      activeIngredients: ['Fluoride Tinggi', 'Antibakteri Alami'],
      description: 'Mencegah munculnya bercak putih atau karang gigi di sekitar braket behel.',
    },
    extraTips: 'Gunakan sikat celah kecil untuk membersihkan makanan yang tersangkut di bawah kawat behel.',
  },
  {
    id: 'rec-sensitive',
    userCondition: 'Gigi Mudah Ngilu saat Minum Dingin',
    recommendedBrush: {
      type: 'Sikat Gigi Ekstra Lembut (Ultra Soft)',
      bristle: 'Bulu sangat lembut yang tidak menggores leher gigi',
      headSize: 'Kepala sikat kecil bulat',
      features: ['Bantalan lembut peredam tekanan'],
    },
    recommendedPaste: {
      type: 'Pasta Gigi Khusus Gigi Sensitif / Anti-Ngilu',
      activeIngredients: ['Potassium Nitrate', 'Fluoride'],
      description: 'Menenangkan saraf gigi dan menutup celah kecil penyebab rasa ngilu.',
    },
    extraTips: 'Jangan menggosok gigi terlalu keras dengan gerakan maju mundur horizontal di gigi depan.',
  },
  {
    id: 'rec-bleeding-gums',
    userCondition: 'Gusi Sering Berdarah saat Menyikat',
    recommendedBrush: {
      type: 'Sikat Gigi Perawatan Gusi (Gum Care Soft)',
      bristle: 'Bulu lembut berujung membulat halus',
      headSize: 'Kepala sikat fleksibel',
      features: ['Bulu halus untuk memijat gusi'],
    },
    recommendedPaste: {
      type: 'Pasta Gigi Kesehatan Gusi & Anti-Radang',
      activeIngredients: ['Zinc Alami', 'Ekstrak Herbal', 'Fluoride'],
      description: 'Menenangkan gusi yang merah dan mempercepat gusi sehat kembali.',
    },
    extraTips: 'Gusi berdarah bukan berarti harus berhenti sikat gigi, tapi bersihkanlah dengan lembut dan memutar.',
  },
];

export const DENTIST_PROFILES = [
  {
    id: 'doc-1',
    name: 'drg. Sarah Adistya, Sp.KGA',
    specialty: 'Spesialis Gigi Anak & Remaja',
    sip: 'SIP: 446/092/DINKES/2024',
    avatar: '👩‍⚕️',
    hospital: 'Klinik Gigi Sahabat Remaja',
    online: true,
  },
  {
    id: 'doc-2',
    name: 'drg. Budi Pratama, Sp.Ort',
    specialty: 'Spesialis Kawat Gigi (Ortodonsia)',
    sip: 'SIP: 503/118/DINKES/2023',
    avatar: '👨‍⚕️',
    hospital: 'Dental Care Remaja',
    online: true,
  },
];

export const INITIAL_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, name: 'Bima Satria', grade: 'Kelas 9 SMP', score: 1450, streak: 14 },
  { rank: 2, name: 'Nabila Putri', grade: 'Kelas 8 SMP', score: 1280, streak: 11 },
  { rank: 3, name: 'Kenzo Alfarizi', grade: 'Kelas 7 SMP', score: 1120, streak: 9 },
  { rank: 4, name: 'Siti Rahma', grade: 'Kelas 8 SMP', score: 980, streak: 7 },
  { rank: 5, name: 'Adit Maulana', grade: 'Kelas 7 SMP', score: 850, streak: 6 },
  { rank: 6, name: 'Dhea Ananda', grade: 'Kelas 9 SMP', score: 720, streak: 5 },
];

export const DEFAULT_ACHIEVEMENTS: AchievementBadge[] = [
  {
    id: 'ach-first-puzzle',
    title: 'Penakluk Puzzle Animasi',
    description: 'Selesaikan puzzle animasi pertamamu dengan berhasil.',
    iconName: 'Puzzle',
    isUnlocked: false,
    category: 'puzzle',
  },
  {
    id: 'ach-brush-2min',
    title: 'Pahlawan 2 Menit',
    description: 'Selesaikan sikat gigi 2 menit penuh 4 bagian mulut.',
    iconName: 'Timer',
    isUnlocked: false,
    category: 'brushing',
  },
  {
    id: 'ach-quiz-master',
    title: 'Juara Kuis Gigi',
    description: 'Jawab kuis kebersihan gigi dengan benar.',
    iconName: 'Brain',
    isUnlocked: false,
    category: 'quiz',
  },
  {
    id: 'ach-streak-3',
    title: 'Disiplin 3 Hari Berturut',
    description: 'Sikat gigi pagi & malam konsisten selama 3 hari berturut-turut.',
    iconName: 'Flame',
    isUnlocked: false,
    category: 'streak',
  },
  {
    id: 'ach-scanner',
    title: 'Detektif Senyum AI',
    description: 'Cek kebersihan gigimu menggunakan pemindai kamera.',
    iconName: 'Camera',
    isUnlocked: false,
    category: 'brushing',
  },
  {
    id: 'ach-all-levels',
    title: 'Bintang Senyum Cemerlang',
    description: 'Taklukkan semua level puzzle animasi (Pemula, Menengah, Mahir).',
    iconName: 'Crown',
    isUnlocked: false,
    category: 'puzzle',
  },
];
