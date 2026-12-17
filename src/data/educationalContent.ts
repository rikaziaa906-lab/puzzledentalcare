import {
  PuzzleLevelData,
  EducationalArticle,
  FoodItem,
  DentalToolRecommendation,
  AchievementBadge,
  LeaderboardEntry,
} from '../types';
import teenMascotImg from '../assets/images/teen_mascot_smile_flat_1796962674715.jpg';
import puzzleTeenEnamelImg from '../assets/images/puzzle_teen_enamel_style_1796962676404.jpg';
import puzzleBrushingActionImg from '../assets/images/puzzle_brushing_action_1792925489099.jpg';
import puzzleTeenNutritionImg from '../assets/images/puzzle_teen_nutrition_pop_1796962677221.jpg';
import posterInfografisImg from '../assets/images/poster_infografis_gigi_sehat_1792930456839.jpg';
import avatarDentistSarahImg from '../assets/images/avatar_dentist_sarah_1796970846639.jpg';
import avatarDentistBudiImg from '../assets/images/avatar_dentist_budi_1796970847077.jpg';

export const MASCOT_IMAGE_URL = teenMascotImg;

// Single source of truth untuk poin per soal pada setiap tingkat kesulitan
export const LEVEL_QUIZ_POINTS: Record<1 | 2 | 3, number> = {
  1: 100,
  2: 125,
  3: 150,
};

export function getLevelQuizPoints(levelId: number): number {
  if (levelId === 1) return LEVEL_QUIZ_POINTS[1];
  if (levelId === 3) return LEVEL_QUIZ_POINTS[3];
  return LEVEL_QUIZ_POINTS[2];
}

export interface GoodToothbrushCriterion {
  id: string;
  title: string;
  highlight: string;
  description: string;
  avoidTip: string;
}

export const GOOD_TOOTHBRUSH_CRITERIA: GoodToothbrushCriterion[] = [
  {
    id: 'handle',
    title: '1. Tangkai Lurus & Mudah Digenggam',
    highlight: 'Nyaman dikendalikan di tangan',
    description:
      'Pilih tangkai atau gagang sikat yang lurus, tidak licin, dan pas di genggaman tanganmu. Tangkai yang stabil memudahkan kamu mengarahkan sikat ke semua sisi gigi tanpa menekan terlalu keras.',
    avoidTip: 'Hindari tangkai yang terlalu pendek, licin saat basah, atau sulit dikontrol.',
  },
  {
    id: 'head',
    title: '2. Kepala Sikat Kecil & Ujung Membulat',
    highlight: 'Menjangkau gigi paling belakang',
    description:
      'Ukuran kepala sikat harus kecil atau ramping dengan sudut membulat agar leluasa masuk hingga ke gigi geraham paling belakang tanpa menyenggol dinding pipi bagian dalam.',
    avoidTip: 'Kepala sikat yang terlalu besar sering melewatkan gigi belakang tempat kuman menumpuk.',
  },
  {
    id: 'bristles',
    title: '3. Bulu Sikat Lembut (Soft) & Permukaan Rata',
    highlight: 'Bersih maksimal tanpa melukai gusi',
    description:
      'Pastikan tertera tulisan "Soft" atau "Ultra Soft" dengan permukaan bulu yang rata dan ujung halus. Bulu yang lembut aman membersihkan batas antara gigi dan gusi tanpa membuat gusi berdarah.',
    avoidTip: 'Jangan pakai bulu sikat keras (Hard) karena bisa mengikis leher gigi dan membuat gusi perih.',
  },
  {
    id: 'replace',
    title: '4. Ganti Rutin Maksimal Setiap 3 Bulan',
    highlight: 'Jaga kebersihan & kelenturan bulu',
    description:
      'Segera ganti sikat gigimu setiap 3 bulan sekali, atau lebih cepat jika bulu sikat sudah mekar dan bengkok ke samping. Bulu yang mekar tidak lagi mampu membersihkan sela gigi secara tuntas.',
    avoidTip: 'Sikat gigi yang dipakai terlalu lama bisa menjadi sarang kuman dan melukai tepi gusi.',
  },
];

export interface ToothSurfaceStep {
  id: string;
  stepNumber: number;
  surfaceName: string;
  locationNote: string;
  movementGuide: string;
  tip: string;
}

export const TOOTH_SURFACE_ORDER: ToothSurfaceStep[] = [
  {
    id: 'outer',
    stepNumber: 1,
    surfaceName: 'Permukaan Gigi Bagian Luar',
    locationNote: 'Bagian yang menghadap ke pipi dan bibir',
    movementGuide:
      'Posisikan bulu sikat miring sedikit (sekitar 45°) ke arah batas antara gigi dan gusi. Sapukan lembut dari arah gusi ke gigi (merah ke putih) atau dengan gerakan memutar kecil perlahan.',
    tip: 'Jangan menggosok ke kiri dan kanan dengan keras pada gigi depan karena bisa mengikis leher gigi.',
  },
  {
    id: 'inner',
    stepNumber: 2,
    surfaceName: 'Permukaan Gigi Bagian Dalam',
    locationNote: 'Bagian yang menghadap ke lidah dan langit-langit',
    movementGuide:
      'Untuk gigi belakang sisi dalam, sikat dengan arah dari gusi ke gigi. Khusus bagian dalam gigi depan, posisikan gagang sikat agak tegak lalu lakukan gerakan menyapu keluar secara perlahan.',
    tip: 'Area belakang gigi bawah paling dekat dengan air liur sehingga sering cepat berkarang jika terlewat.',
  },
  {
    id: 'chewing',
    stepNumber: 3,
    surfaceName: 'Permukaan Kunyah Gigi',
    locationNote: 'Bagian atas gigi geraham yang dipakai mengunyah makanan',
    movementGuide:
      'Tempelkan bulu sikat tepat di atas permukaan kunyah gigi geraham kanan dan kiri, lalu bersihkan dengan gerakan maju-mundur secara perlahan dan teratur.',
    tip: 'Gerakan maju-mundur perlahan membantu mengangkat sisa makanan yang terselip di lekukan gigi geraham.',
  },
];

export const PUZZLE_LEVELS: PuzzleLevelData[] = [
  {
    id: 1,
    title: 'Perisai Enamel & Senyum Percaya Diri',
    levelName: 'Level 1: Pemula (3x3)',
    difficulty: 'Pemula (3x3)',
    gridSize: 3,
    imageSrc: puzzleTeenEnamelImg,
    description: 'Susun ilustrasi gaya vektor remaja menjaga lapisan enamel tetap kuat dan berkilau!',
    rewardPoints: LEVEL_QUIZ_POINTS[1],
    eduPopupTitle: 'Enamel: Perisai Alami Gigimu!',
    eduPopupSummary:
      'Gambar yang baru saja kamu susun menceritakan tentang lapisan terluar gigi bernama Enamel. Enamel adalah pelindung paling keras di tubuh yang menjaga bagian dalam gigi agar tidak mudah berlubang atau ngilu.',
    eduPopupKeyPoints: [
      'Sikat gigi minimal 2 kali sehari (pagi setelah sarapan & malam sebelum tidur) agar bakteri tidak membuat asam perusak enamel.',
      'Gunakan pasta gigi mengandung Fluoride secukupnya untuk memperkuat perisai enamel setiap hari.',
      'Enamel yang sudah rusak atau berlubang besar tidak bisa tumbuh sendiri, jadi rawat sejak sekarang!',
    ],
    eduPopupTakeaway:
      'Senyum percaya diri dimulai dari enamel yang bersih dan kuat. Yuk uji pemahamanmu di kuis sekarang!',
    quizQuestion: {
      id: 'q1',
      question: 'Apa nama bagian terluar gigi yang berwarna putih berkilau dan berfungsi sebagai pelindung utama dari kuman?',
      options: [
        'Lapisan Enamel (Pelindung Luar Gigi)',
        'Saraf Gigi',
        'Gusi Merah',
        'Akar Gigi',
      ],
      correctIndex: 0,
      explanation: 'Hebat! Enamel adalah lapisan terluar gigi yang paling kuat, berperan melindungi bagian dalam dan saraf gigi dari serangan asam makanan serta bakteri.',
      hint: 'Bagian ini yang terlihat putih mengkilap saat kamu tersenyum di cermin!',
      relatedMaterialTopic: 'Struktur & Lapisan Perlindungan Enamel Gigi',
      materialSummary: 'Enamel adalah jaringan tubuh manusia yang paling keras dan padat mineral kalsium-fosfat. Enamel melindungi dentin dan saraf di dalamnya dari asam bakteri penyebab gigi berlubang.',
    },
  },
  {
    id: 2,
    title: 'Teknik Sikat 45° & Rutinitas 2 Menit',
    levelName: 'Level 2: Menengah (4x4)',
    difficulty: 'Menengah (4x4)',
    gridSize: 4,
    imageSrc: puzzleBrushingActionImg,
    description: 'Susun ilustrasi komik remaja menyikat gigi dengan miring 45° selama 2 menit di depan cermin!',
    rewardPoints: LEVEL_QUIZ_POINTS[2],
    eduPopupTitle: 'Rahasia Sikat Gigi 2 Menit yang Benar',
    eduPopupSummary:
      'Gambar ini menunjukkan cara menyikat gigi yang tepat untuk anak SMP: tidak terburu-buru dan tidak ditekan keras! Sikat gigi cukup 2 menit (30 detik untuk tiap 4 sisi mulut) agar seluruh permukaan gigi benar-benar bersih.',
    eduPopupKeyPoints: [
      'Bersihkan urut mulai dari permukaan luar (menghadap pipi & bibir), permukaan dalam (menghadap lidah & langit-langit), lalu permukaan kunyah gigi.',
      'Arahkan sikat sedikit miring 45° ke batas antara gigi dan gusi dengan gerakan lembut dari gusi ke gigi (merah ke putih).',
      'Gunakan sikat berkepala kecil, tangkai lurus nyaman digenggam, dan bulu lembut (soft) agar gusi tidak terluka.',
    ],
    eduPopupTakeaway:
      'Menyikat gigi bukan soal seberapa kuat tenagamu, melainkan ketelitian gerakan selama 2 menit!',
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
      explanation: 'Tepat sekali! 2 menit adalah waktu yang pas. Bagi mulutmu menjadi 4 bagian, lalu sikat masing-masing bagian selama 30 detik.',
      hint: 'Waktunya sama dengan durasi singkat sekitar 120 detik (30 detik per kuadran).',
      relatedMaterialTopic: 'Durasi & Teknik Sikat Gigi 2 Menit (4 Kuadran)',
      materialSummary: 'Menyikat gigi idealnya 120 detik (30 detik per sisi mulut) dengan bulu lembut dan rata agar plak terangkat sempurna tanpa mengikis tepi gusi.',
    },
  },
  {
    id: 3,
    title: 'Pop-Art Nutrisi & Benang Gigi',
    levelName: 'Level 3: Mahir (5x5)',
    difficulty: 'Mahir (5x5)',
    gridSize: 5,
    imageSrc: puzzleTeenNutritionImg,
    description: 'Tantangan 25 keping gaya pop-art! Padukan buah berserat, kalsium susu, dan dental floss.',
    rewardPoints: LEVEL_QUIZ_POINTS[3],
    eduPopupTitle: 'Combo Makanan Sehat & Benang Gigi!',
    eduPopupSummary:
      'Puzzle ini merangkum dua rahasia agar gigi bebas lubang: pilih makanan sahabat gigi serta bersihkan sela-sela sempit memakai benang gigi (dental floss), bukan tusuk gigi kayu.',
    eduPopupKeyPoints: [
      'Buah renyah (apel, wortel), sayuran, keju, susu, dan air putih membantu menguatkan gigi dan membilas sisa manis.',
      'Batasi minuman bersoda, boba ekstra manis, dan permen lengket yang membuat bakteri cepat menghasilkan asam.',
      'Sikat gigi saja hanya membersihkan sekitar 60% permukaan; pakai benang gigi untuk membersihkan 40% sela antar gigi dengan aman.',
    ],
    eduPopupTakeaway:
      'Pola makan bijak + benang gigi + periksa dokter gigi tiap 6 bulan adalah kombinasi terbaik untuk remaja!',
    quizQuestion: {
      id: 'q3',
      question: 'Kapan waktu yang paling wajib untuk menyikat gigi agar kuman tidak merusak gigi semalaman?',
      options: [
        'Malam hari tepat sebelum tidur',
        'Saat jam istirahat sekolah',
        'Hanya saat mau jalan-jalan sore',
        'Cukup seminggu sekali',
      ],
      correctIndex: 0,
      explanation: 'Tepat sekali! Saat kita tidur malam, air liur berkurang drastis sehingga kuman sangat mudah merusak gigi. Karena itu wajib menyikat gigi sebelum tidur!',
      hint: 'Lakukan tepat sebelum kamu beristirahat tidur di malam hari.',
      relatedMaterialTopic: 'Jadwal Rutinitas: Pagi Setelah Sarapan & Malam Sebelum Tidur',
      materialSummary: 'Saat tidur malam, produksi air liur pembersih alami mulut menurun hingga 80%. Sikat gigi malam hari mencegah bakteri mengubah sisa makanan menjadi asam perusak gigi.',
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
    id: 'art-syarat-sikat',
    category: 'alat',
    title: 'Syarat Sikat Gigi yang Baik untuk Remaja SMP',
    summary: 'Kenali 4 ciri utama sikat gigi yang tepat: tangkai lurus nyaman digenggam, kepala sikat kecil, bulu lembut (soft) & rata, serta rutin diganti tiap 3 bulan.',
    readTime: '2 menit',
    audioDurationSec: 110,
    author: 'Tim UKS & Edukasi Gigi SMPN 1 Purwasari',
    createdAt: '2026-11-10',
    content: `Memilih sikat gigi tidak bisa asal pilih warna atau merek terkenal saja. Ada syarat penting agar sikat gigi membersihkan kotoran dengan tuntas tanpa melukai gusi:

1. Tangkai Lurus dan Mudah Digenggam:
Pilih tangkai sikat yang lurus, ergonomis, dan tidak licin saat terkena air. Tangkai yang mudah digenggam membantu tangan mengontrol arah gerakan sikat dengan stabil.

2. Kepala Sikat Kecil atau Ramping dengan Ujung Membulat:
Kepala sikat yang kecil mampu masuk ke sudut sempit dan menjangkau gigi geraham paling belakang tanpa menyenggol dinding pipi bagian dalam.

3. Bulu Sikat Lembut (Soft) dan Permukaannya Rata:
Gunakan sikat bertuliskan "Soft" atau "Ultra Soft" dengan potongan bulu yang rata dan ujung halus. Bulu lembut efektif membersihkan sisa makanan di batas antara gigi dan gusi tanpa membuat gusi berdarah atau mengikis lapisan gigi.

4. Ganti Setiap 3 Bulan Sekali:
Jika bulu sikat sudah mekar atau bengkok ke samping, segera ganti yang baru agar kebersihan mulut tetap terjaga.`,
    keyTakeaways: [
      'Tangkai sikat lurus dan nyaman digenggam agar gerakan stabil.',
      'Kepala sikat kecil agar bisa menjangkau gigi paling belakang.',
      'Bulu sikat lembut (soft) dan rata supaya tidak melukai gusi.',
    ],
  },
  {
    id: 'art-1',
    category: 'teknik',
    title: 'Urutan & Cara Asyik Menyikat Gigi yang Benar untuk Remaja',
    summary: 'Bersihkan berurutan mulai dari permukaan luar (pipi & bibir), permukaan dalam (lidah & langit-langit), dan permukaan kunyah dengan gerakan lembut.',
    readTime: '2 menit',
    audioDurationSec: 120,
    content: `Menggosok gigi tidak boleh terlalu keras seperti menyikat lantai! Gigi dan gusi kita butuh sentuhan lembut serta urutan yang rapi agar tidak ada sisi yang terlewat:

1. Permukaan Gigi Bagian Luar (Menghadap Pipi & Bibir):
Posisikan sikat sedikit miring (45°) di batas antara gigi dan gusi. Sapukan lembut dari warna merah (gusi) ke warna putih (gigi) atau gerakan memutar kecil. Untuk gigi atas sapu ke bawah, untuk gigi bawah sapu ke atas.

2. Permukaan Gigi Bagian Dalam (Menghadap Lidah & Langit-langit):
Untuk gigi belakang sisi dalam, sikat dengan arah dari gusi ke gigi. Untuk bagian dalam gigi depan, posisikan sikat agak tegak lalu lakukan gerakan menyapu keluar secara perlahan.

3. Permukaan Kunyah Gigi (Gigi Geraham):
Letakkan bulu sikat di atas permukaan kunyah gigi geraham, lalu bersihkan dengan gerakan maju-mundur secara perlahan agar sisa makanan di lekukan geraham ikut terangkat bersih.`,
    keyTakeaways: [
      'Bersihkan urut: permukaan luar, permukaan dalam, lalu permukaan kunyah.',
      'Ingat aturan "Merah ke Putih": dari gusi ke gigi di batas antara gigi dan gusi.',
      'Sikat permukaan kunyah geraham dengan gerakan maju-mundur secara perlahan.',
    ],
  },
  {
    id: 'art-2',
    category: 'alat',
    title: 'Memilih Sikat dan Pasta Gigi yang Pas Buat Kamu',
    summary: 'Pilihlah sikat berkepala kecil, bertangkai lurus, berbulu lembut (soft) & rata, serta pasta gigi berfluoride.',
    readTime: '2 menit',
    audioDurationSec: 100,
    content: `Peralatan sikat gigi yang bagus tidak harus mahal, yang penting memenuhi syarat kesehatan:

1. Syarat Sikat Gigi yang Baik:
Pilih tangkai yang lurus agar mudah digenggam, kepala sikat kecil supaya bisa menjangkau gigi paling belakang, serta bulu sikat lembut (Soft) dan rata agar tidak melukai gusi.

2. Pasta Gigi Mengandung Fluoride:
Fluoride adalah mineral pelindung yang menguatkan kembali lapisan luar gigi dari asam makanan. Gunakan pasta gigi seukuran sebutir kacang polong.

3. Khusus yang Memakai Kawat Gigi (Behel):
Gunakan sikat gigi khusus behel yang bulu tengahnya berbentuk huruf V dan gunakan sikat celah kecil untuk membersihkan kotoran di sela kawat.

4. Ganti Sikat Gigi Setiap 3 Bulan:
Kalau bulu sikatmu sudah mekar atau bengkok, segera ganti dengan yang baru karena sudah tidak bisa membersihkan gigi dengan bersih.`,
    keyTakeaways: [
      'Tangkai lurus, kepala kecil, dan bulu lembut (soft) & rata.',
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
    photoUrl: avatarDentistSarahImg,
    hospital: 'Klinik Gigi Sahabat Remaja',
    online: true,
  },
  {
    id: 'doc-2',
    name: 'drg. Budi Pratama, Sp.Ort',
    specialty: 'Spesialis Kawat Gigi (Ortodonsia)',
    sip: 'SIP: 503/118/DINKES/2023',
    avatar: '👨‍⚕️',
    photoUrl: avatarDentistBudiImg,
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
