import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  getCountFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  UserProfile,
  CustomQuizQuestion,
  EducationalArticle,
  PuzzleAttemptRecord,
  StudentScoreSummary,
  StudentSessionSummaryItem,
} from './types';
import {
  loadPendingGuestLogs,
  enqueuePendingGuestLog,
  removePendingGuestLog,
  buildStudentKey,
  normalizeStudentNameKey,
  loadPendingGuestPuzzleSyncs,
  enqueuePendingGuestPuzzleSync,
  removePendingGuestPuzzleSync,
  aggregateDailyBestSessions,
  getLocalDateKeyFromTimestamp,
} from './utils/storage';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
auth.languageCode = 'id';
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const ADMIN_OWNER_EMAIL = 'rikaziaa906@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration or internet connection.');
    }
  }
}

export interface DeviceInfo {
  deviceType: 'Mobile (HP)' | 'Tablet' | 'Desktop';
  userAgentSummary: string;
}

export function detectDeviceInfo(): DeviceInfo {
  if (typeof navigator === 'undefined') {
    return { deviceType: 'Desktop', userAgentSummary: 'Browser' };
  }
  const ua = navigator.userAgent || '';
  const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const maxTouchPoints = typeof navigator.maxTouchPoints === 'number' ? navigator.maxTouchPoints : 0;
  const isIpadOS = /Macintosh/i.test(ua) && maxTouchPoints > 1;
  const isAndroidTablet = /Android/i.test(ua) && !/Mobile/i.test(ua);
  const isExplicitTablet = /iPad|Tablet|PlayBook|Silk|Kindle|SM-T|Galaxy Tab/i.test(ua) || isIpadOS || isAndroidTablet;
  const isMobilePhone =
    !isExplicitTablet &&
    (/Mobi|Android|iPhone|iPod|HarmonyOS|BlackBerry|IEMobile|Opera Mini|FBAN|FBAV|Instagram|Line\/|TikTok|WhatsApp/i.test(ua) ||
      width < 768);

  let deviceType: 'Mobile (HP)' | 'Tablet' | 'Desktop' = 'Desktop';
  if (isExplicitTablet) {
    deviceType = 'Tablet';
  } else if (isMobilePhone) {
    deviceType = 'Mobile (HP)';
  }

  let os = 'Perangkat';
  if (isIpadOS || /iPad/i.test(ua)) os = 'iPadOS';
  else if (/iPhone|iPod/i.test(ua)) os = 'iOS (iPhone)';
  else if (/HarmonyOS/i.test(ua)) os = 'HarmonyOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/CrOS/i.test(ua)) os = 'ChromeOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Browser';
  if (/WhatsApp/i.test(ua)) browser = 'WhatsApp';
  else if (/Instagram/i.test(ua)) browser = 'Instagram';
  else if (/TikTok|BytedanceWebview/i.test(ua)) browser = 'TikTok';
  else if (/SamsungBrowser/i.test(ua)) browser = 'Samsung Internet';
  else if (/EdgA|EdgiOS|Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
  else if (/UCBrowser/i.test(ua)) browser = 'UC Browser';
  else if (/CriOS|Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/FxiOS|Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome|CriOS/i.test(ua)) browser = 'Safari';

  const deviceLabel =
    deviceType === 'Mobile (HP)' ? 'HP' : deviceType === 'Tablet' ? 'Tablet' : 'Laptop/PC';
  const summary = `${os} · ${browser} (${deviceLabel})`.slice(0, 160);
  return { deviceType, userAgentSummary: summary };
}

export interface CloudUserAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  grade: string;
  age: number;
  school?: string;
  gender?: 'Laki-laki' | 'Perempuan';
  totalScore: number;
  stars: number;
  streakDays: number;
  avatarLevel: number;
  deviceType: 'Mobile (HP)' | 'Tablet' | 'Desktop';
  userAgentSummary?: string;
  loginCount: number;
  puzzleAccessCount?: number;
  lastPuzzlePoints?: number;
  lastPuzzleAnsweredCount?: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  lastLoginAt?: Timestamp | null;
}

export interface CloudPuzzleAttempt {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  grade: string;
  accessNumber: number;
  levelsPlayed: number[];
  questionsAnswered: number;
  correctAnswers: number;
  totalQuestions: number;
  earnedPoints: number;
  finalScorePercent: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CloudAccessLog {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  grade: string;
  age: number;
  deviceType: 'Mobile (HP)' | 'Tablet' | 'Desktop';
  userAgentSummary: string;
  accessedAt?: Timestamp | null;
}

export interface CloudGuestAccessLog {
  id: string;
  sessionToken: string;
  displayName: string;
  grade: string;
  age: number;
  gender: 'Laki-laki' | 'Perempuan';
  deviceType: 'Mobile (HP)' | 'Tablet' | 'Desktop';
  userAgentSummary: string;
  entryMode: 'direct_link';
  accessedAt?: Timestamp | null;
}

export interface CloudGuestPuzzleAttempt {
  id: string;
  attemptClientId: string;
  sessionToken: string;
  displayName: string;
  grade: string;
  accessNumber: number;
  levelsPlayed: number[];
  questionsAnswered: number;
  correctAnswers: number;
  totalQuestions: number;
  earnedPoints: number;
  finalScorePercent: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CloudStudentScoreSummary extends StudentScoreSummary {
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CloudLeaderboardItem {
  uid: string;
  displayName: string;
  grade: string;
  totalScore: number;
  stars: number;
  avatarLevel: number;
  streakDays: number;
}

function clampStr(value: string | undefined | null, maxLen: number, fallback: string): string {
  const cleaned = (value || '').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function clampAge(age: number | undefined): number {
  const num = Number(age);
  if (Number.isNaN(num)) return 14;
  return Math.max(8, Math.min(99, Math.round(num)));
}

function clampLevel(lvl: number | undefined): number {
  const num = Number(lvl);
  if (Number.isNaN(num)) return 1;
  return Math.max(1, Math.min(10, Math.round(num)));
}

/**
 * Records Google sign-in / app access to Firestore:
 * 1) Creates or updates /users/{uid} (Action 1)
 * 2) Appends /access_logs/{logId}
 * 3) Upserts /leaderboard/{uid} (Zero PII)
 * Returns merged UserProfile fields restored from Firestore if user already existed.
 */
export async function recordGoogleUserAccess(
  firebaseUser: FirebaseUser,
  localProfile: UserProfile
): Promise<Partial<UserProfile>> {
  const uid = firebaseUser.uid;
  const email = firebaseUser.email || '';
  if (!uid || !email) return {};

  const device = detectDeviceInfo();
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  const googleDisplayName = clampStr(firebaseUser.displayName, 100, localProfile.name || 'Siswa SMP');
  const safeGrade = clampStr(localProfile.grade, 60, 'Kelas 9 SMP');
  const safeAge = clampAge(localProfile.age);
  const safeSchool = clampStr(localProfile.school, 120, 'SMPN 1 Purwasari');
  const safePhoto =
    firebaseUser.photoURL && firebaseUser.photoURL.length <= 500
      ? firebaseUser.photoURL
      : undefined;
  const safeGender =
    localProfile.gender === 'Laki-laki' || localProfile.gender === 'Perempuan'
      ? localProfile.gender
      : undefined;

  let mergedProfile: Partial<UserProfile> = {
    name: googleDisplayName,
  };

  try {
    const snap = await getDoc(userRef);

    if (!snap.exists()) {
      const createPayload: Record<string, unknown> = {
        uid,
        email: email.slice(0, 160),
        displayName: googleDisplayName,
        grade: safeGrade,
        age: safeAge,
        school: safeSchool,
        totalScore: Math.max(0, Number(localProfile.totalScore) || 0),
        stars: Math.max(0, Number(localProfile.stars) || 0),
        streakDays: Math.max(0, Number(localProfile.streakDays) || 0),
        avatarLevel: clampLevel(localProfile.avatarLevel),
        deviceType: device.deviceType,
        userAgentSummary: device.userAgentSummary,
        loginCount: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      };
      if (safePhoto) createPayload.photoURL = safePhoto;
      if (safeGender) createPayload.gender = safeGender;

      await setDoc(userRef, createPayload);

      mergedProfile = {
        name: googleDisplayName,
        grade: safeGrade,
        age: safeAge,
        school: safeSchool,
        gender: safeGender,
      };
    } else {
      const existing = snap.data() as CloudUserAccount;
      const nextDisplayName = clampStr(existing.displayName || googleDisplayName, 100, googleDisplayName);
      const updatePayload: Record<string, unknown> = {
        displayName: nextDisplayName,
        deviceType: device.deviceType,
        userAgentSummary: device.userAgentSummary,
        loginCount: Math.max(1, (existing.loginCount || 1) + 1),
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safePhoto) {
        updatePayload.photoURL = safePhoto;
      }

      await updateDoc(userRef, updatePayload);

      mergedProfile = {
        name: nextDisplayName,
        grade: existing.grade || safeGrade,
        age: existing.age || safeAge,
        school: existing.school || safeSchool,
        gender: existing.gender || safeGender,
        totalScore: Math.max(existing.totalScore || 0, localProfile.totalScore || 0),
        stars: Math.max(existing.stars || 0, localProfile.stars || 0),
        streakDays: Math.max(existing.streakDays || 0, localProfile.streakDays || 0),
        avatarLevel: Math.max(existing.avatarLevel || 1, localProfile.avatarLevel || 1),
      };
    }

    // Append access log
    const cleanUidPrefix = uid.slice(0, 12).replace(/[^a-zA-Z0-9_-]/g, '');
    const logId = `log_${Date.now()}_${cleanUidPrefix}`;
    const logPath = `access_logs/${logId}`;
    try {
      await setDoc(doc(db, 'access_logs', logId), {
        uid,
        email: email.slice(0, 160),
        displayName: clampStr(mergedProfile.name || googleDisplayName, 100, 'Siswa'),
        grade: clampStr(mergedProfile.grade || safeGrade, 60, 'Kelas 9 SMP'),
        age: clampAge(mergedProfile.age || safeAge),
        deviceType: device.deviceType,
        userAgentSummary: device.userAgentSummary,
        accessedAt: serverTimestamp(),
      });
    } catch (logErr) {
      handleFirestoreError(logErr, OperationType.CREATE, logPath);
    }

    // Upsert zero-PII leaderboard entry
    const lbPath = `leaderboard/${uid}`;
    try {
      await setDoc(doc(db, 'leaderboard', uid), {
        uid,
        displayName: clampStr(mergedProfile.name || googleDisplayName, 100, 'Siswa'),
        grade: clampStr(mergedProfile.grade || safeGrade, 60, 'Kelas 9 SMP'),
        totalScore: Math.max(0, Number(mergedProfile.totalScore ?? localProfile.totalScore) || 0),
        stars: Math.max(0, Number(mergedProfile.stars ?? localProfile.stars) || 0),
        avatarLevel: clampLevel(mergedProfile.avatarLevel ?? localProfile.avatarLevel),
        streakDays: Math.max(0, Number(mergedProfile.streakDays ?? localProfile.streakDays) || 0),
        updatedAt: serverTimestamp(),
      });
    } catch (lbErr) {
      handleFirestoreError(lbErr, OperationType.WRITE, lbPath);
    }

    return mergedProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

/**
 * Syncs Action 2 biodata and score progress to /users/{uid} and /leaderboard/{uid}
 */
export async function syncUserProgressToCloud(
  firebaseUser: FirebaseUser,
  profile: UserProfile
): Promise<void> {
  const uid = firebaseUser.uid;
  if (!uid || !firebaseUser.emailVerified) return;

  const userPath = `users/${uid}`;
  const updatePayload: Record<string, unknown> = {
    displayName: clampStr(profile.name, 100, 'Siswa SMP'),
    grade: clampStr(profile.grade, 60, 'Kelas 9 SMP'),
    age: clampAge(profile.age),
    school: clampStr(profile.school, 120, 'SMPN 1 Purwasari'),
    totalScore: Math.max(0, Number(profile.totalScore) || 0),
    stars: Math.max(0, Number(profile.stars) || 0),
    streakDays: Math.max(0, Number(profile.streakDays) || 0),
    avatarLevel: clampLevel(profile.avatarLevel),
    updatedAt: serverTimestamp(),
  };

  if (profile.gender === 'Laki-laki' || profile.gender === 'Perempuan') {
    updatePayload.gender = profile.gender;
  }

  try {
    await updateDoc(doc(db, 'users', uid), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }

  const lbPath = `leaderboard/${uid}`;
  try {
    await setDoc(doc(db, 'leaderboard', uid), {
      uid,
      displayName: clampStr(profile.name, 100, 'Siswa SMP'),
      grade: clampStr(profile.grade, 60, 'Kelas 9 SMP'),
      totalScore: Math.max(0, Number(profile.totalScore) || 0),
      stars: Math.max(0, Number(profile.stars) || 0),
      avatarLevel: clampLevel(profile.avatarLevel),
      streakDays: Math.max(0, Number(profile.streakDays) || 0),
      updatedAt: serverTimestamp(),
    });
  } catch (lbErr) {
    handleFirestoreError(lbErr, OperationType.WRITE, lbPath);
  }
}

export interface OperatorAccessStats {
  totalUsers: number;
  totalAccessLogs: number;
  totalGoogleUsers: number;
  totalGuestEntries: number;
}

/**
 * Fetches exact counts of registered Google users, direct-link student entries, and access logs (Operator-only).
 */
export async function fetchOperatorAccessStats(): Promise<OperatorAccessStats> {
  try {
    const [usersCountSnap, logsCountSnap, guestLogsCountSnap] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(collection(db, 'access_logs')),
      getCountFromServer(collection(db, 'guest_access_logs')),
    ]);
    const totalGoogleUsers = usersCountSnap.data().count;
    const totalGuestEntries = guestLogsCountSnap.data().count;
    const totalGoogleLogs = logsCountSnap.data().count;
    return {
      totalUsers: totalGoogleUsers + totalGuestEntries,
      totalAccessLogs: totalGoogleLogs + totalGuestEntries,
      totalGoogleUsers,
      totalGuestEntries,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

function sanitizeDocId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `item_${Date.now()}`;
}

export async function fetchSharedQuizzesFromCloud(): Promise<CustomQuizQuestion[]> {
  try {
    const q = query(
      collection(db, 'shared_quizzes'),
      where('isPublished', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.id || d.id),
        question: String(data.question || ''),
        options: Array.isArray(data.options) ? data.options.map(String) : ['', '', '', ''],
        correctIndex: Number(data.correctIndex ?? 0),
        explanation: String(data.explanation || ''),
        hint: String(data.hint || ''),
        category: String(data.category || 'Umum'),
        author: String(data.author || 'Operator'),
        createdAt: new Date().toISOString().split('T')[0],
        rewardPoints: Number(data.rewardPoints ?? 100),
        relatedMaterialTopic: String(data.relatedMaterialTopic || ''),
        materialSummary: String(data.materialSummary || ''),
        audioNarrationUrl: typeof data.audioNarrationUrl === 'string' ? data.audioNarrationUrl : undefined,
        audioNarrationType:
          data.audioNarrationType === 'recorded' ||
          data.audioNarrationType === 'uploaded' ||
          data.audioNarrationType === 'tts'
            ? data.audioNarrationType
            : undefined,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'shared_quizzes');
  }
}

export async function upsertSharedQuizToCloud(quiz: CustomQuizQuestion): Promise<void> {
  const id = sanitizeDocId(quiz.id);
  const ref = doc(db, 'shared_quizzes', id);
  const safeOptions = [
    clampStr(quiz.options[0], 300, 'Pilihan A'),
    clampStr(quiz.options[1], 300, 'Pilihan B'),
    clampStr(quiz.options[2], 300, 'Pilihan C'),
    clampStr(quiz.options[3], 300, 'Pilihan D'),
  ];
  const baseData: Record<string, unknown> = {
    question: clampStr(quiz.question, 800, 'Pertanyaan'),
    options: safeOptions,
    correctIndex: Math.max(0, Math.min(3, Math.round(Number(quiz.correctIndex) || 0))),
    explanation: clampStr(quiz.explanation, 1200, 'Pelajari materi kebersihan gigi dan mulut.'),
    hint: clampStr(quiz.hint, 400, 'Ingat kebiasaan sikat gigi sehat.'),
    category: clampStr(quiz.category, 100, 'Umum'),
    author: clampStr(quiz.author, 100, 'Operator'),
    rewardPoints: Math.max(10, Math.min(1000, Math.round(Number(quiz.rewardPoints) || 100))),
    relatedMaterialTopic: clampStr(quiz.relatedMaterialTopic, 200, quiz.category || 'Umum'),
    materialSummary: clampStr(quiz.materialSummary, 800, quiz.explanation || 'Kebersihan gigi remaja.'),
    isPublished: true,
    updatedAt: serverTimestamp(),
  };
  if (quiz.audioNarrationUrl && quiz.audioNarrationUrl.length <= 450000) {
    baseData.audioNarrationUrl = quiz.audioNarrationUrl;
    if (quiz.audioNarrationType) {
      baseData.audioNarrationType = quiz.audioNarrationType;
    }
  }

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, baseData);
    } else {
      await setDoc(ref, {
        id,
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shared_quizzes/${id}`);
  }
}

export async function deleteSharedQuizFromCloud(quizId: string): Promise<void> {
  const id = sanitizeDocId(quizId);
  try {
    await deleteDoc(doc(db, 'shared_quizzes', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `shared_quizzes/${id}`);
  }
}

export async function fetchSharedArticlesFromCloud(): Promise<EducationalArticle[]> {
  try {
    const q = query(
      collection(db, 'shared_articles'),
      where('isPublished', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const validCategories = ['teknik', 'alat', 'makanan', 'kebiasaan', 'poster', 'infografis', 'umum'];
      const rawCat = String(data.category || 'poster');
      const category = (validCategories.includes(rawCat) ? rawCat : 'poster') as EducationalArticle['category'];
      return {
        id: String(data.id || d.id),
        title: String(data.title || ''),
        category,
        summary: String(data.summary || ''),
        content: String(data.content || ''),
        readTime: String(data.readTime || '2 menit'),
        audioDurationSec: 120,
        author: String(data.author || 'Operator'),
        posterUrl: typeof data.posterUrl === 'string' ? data.posterUrl : undefined,
        keyTakeaways: Array.isArray(data.keyTakeaways)
          ? data.keyTakeaways.map(String).slice(0, 5)
          : ['Rawat kebersihan gigi setiap hari.'],
        isCustom: true,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'shared_articles');
  }
}

export async function upsertSharedArticleToCloud(article: EducationalArticle): Promise<void> {
  const id = sanitizeDocId(article.id);
  const ref = doc(db, 'shared_articles', id);
  const takeaways = (article.keyTakeaways || [])
    .map((t) => clampStr(t, 300, ''))
    .filter(Boolean)
    .slice(0, 5);
  const safeTakeaways = takeaways.length > 0 ? takeaways : ['Rawat kebersihan gigi dan mulut setiap hari.'];

  const baseData: Record<string, unknown> = {
    title: clampStr(article.title, 200, 'Materi Edukasi Gigi'),
    category: article.category || 'poster',
    summary: clampStr(article.summary, 400, article.title || 'Materi edukasi'),
    content: clampStr(article.content, 8000, article.title || 'Materi kesehatan gigi.'),
    readTime: clampStr(article.readTime, 40, '2 menit'),
    author: clampStr(article.author, 100, 'Operator'),
    keyTakeaways: safeTakeaways,
    isPublished: true,
    updatedAt: serverTimestamp(),
  };
  if (article.posterUrl && article.posterUrl.length <= 450000) {
    baseData.posterUrl = article.posterUrl;
  }

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, baseData);
    } else {
      await setDoc(ref, {
        id,
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `shared_articles/${id}`);
  }
}

export async function deleteSharedArticleFromCloud(articleId: string): Promise<void> {
  const id = sanitizeDocId(articleId);
  try {
    await deleteDoc(doc(db, 'shared_articles', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `shared_articles/${id}`);
  }
}

/**
 * Saves or updates each puzzle access session (access number, answered count, earned points)
 * to /puzzle_attempts/{attemptId} and updates summary counters on /users/{uid}.
 */
export async function syncPuzzleAttemptToCloud(
  attempt: PuzzleAttemptRecord,
  totalPuzzleAccesses: number
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified || !fbUser.email) return;

  const uid = fbUser.uid;
  const email = fbUser.email.slice(0, 160);
  const safeId = sanitizeDocId(`${uid.slice(0, 20)}_${attempt.id}`);
  const ref = doc(db, 'puzzle_attempts', safeId);

  const safeLevels = (attempt.levelsPlayed || [1])
    .filter((n) => typeof n === 'number' && n >= 1 && n <= 3)
    .slice(0, 3);
  if (safeLevels.length === 0) safeLevels.push(1);

  const totalEarned = Math.max(
    0,
    Math.min(100000, Math.round((attempt.earnedPoints || 0) + (attempt.puzzleBonusPoints || 0)))
  );

  const sharedPayload = {
    displayName: clampStr(attempt.studentName || fbUser.displayName, 100, 'Siswa SMP'),
    grade: clampStr(attempt.studentGrade, 60, 'Kelas 9 SMP'),
    levelsPlayed: safeLevels,
    questionsAnswered: Math.max(0, Math.min(200, Math.round(attempt.questionsAnswered || 0))),
    correctAnswers: Math.max(0, Math.min(200, Math.round(attempt.correctAnswers || 0))),
    totalQuestions: Math.max(1, Math.min(200, Math.round(attempt.totalQuestions || 23))),
    earnedPoints: totalEarned,
    finalScorePercent: Math.max(0, Math.min(100, Math.round(attempt.finalScorePercent || 0))),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, sharedPayload);
    } else {
      await setDoc(ref, {
        id: safeId,
        uid,
        email,
        accessNumber: Math.max(1, Math.round(attempt.accessNumber || 1)),
        ...sharedPayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `puzzle_attempts/${safeId}`);
  }

  try {
    await updateDoc(doc(db, 'users', uid), {
      puzzleAccessCount: Math.max(1, Math.round(totalPuzzleAccesses)),
      lastPuzzlePoints: totalEarned,
      lastPuzzleAnsweredCount: Math.max(0, Math.round(attempt.questionsAnswered || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (userErr) {
    handleFirestoreError(userErr, OperationType.UPDATE, `users/${uid}`);
  }
}

/**
 * Records direct-link student check-ins ("Masuk Siswa Sekarang" without Google Auth)
 * into /guest_access_logs/{logId} so Operator can monitor everyone who accesses the app.
 */
export async function recordGuestStudentAccess(params: {
  logId?: string;
  sessionToken: string;
  displayName: string;
  grade: string;
  age: number;
  gender: 'Laki-laki' | 'Perempuan';
}): Promise<void> {
  const device = detectDeviceInfo();
  const safeToken = sanitizeDocId(params.sessionToken).slice(0, 64);
  const finalToken = safeToken.length >= 8 ? safeToken : `sess_${Date.now()}`;
  const rawName = clampStr(params.displayName, 100, 'Siswa SMP');
  const safeName = rawName.length >= 2 ? rawName : 'Siswa SMP';
  const safeGrade = clampStr(params.grade, 60, 'Kelas 9 SMP');
  const safeAge = clampAge(params.age);
  const safeGender: 'Laki-laki' | 'Perempuan' =
    params.gender === 'Perempuan' ? 'Perempuan' : 'Laki-laki';
  const logId = params.logId
    ? sanitizeDocId(params.logId)
    : sanitizeDocId(`guest_${Date.now()}_${finalToken.slice(-8)}`);
  const logPath = `guest_access_logs/${logId}`;

  enqueuePendingGuestLog({
    logId,
    sessionToken: finalToken,
    displayName: safeName,
    grade: safeGrade,
    age: safeAge,
    gender: safeGender,
  });

  try {
    await setDoc(doc(db, 'guest_access_logs', logId), {
      id: logId,
      sessionToken: finalToken,
      displayName: safeName,
      grade: safeGrade,
      age: safeAge,
      gender: safeGender,
      deviceType: device.deviceType,
      userAgentSummary: device.userAgentSummary,
      entryMode: 'direct_link',
      accessedAt: serverTimestamp(),
    });
    removePendingGuestLog(logId);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, logPath);
  }
}

export async function flushPendingGuestLogs(): Promise<number> {
  const pending = loadPendingGuestLogs();
  if (pending.length === 0) return 0;

  let synced = 0;
  for (const item of pending) {
    try {
      await recordGuestStudentAccess(item);
      synced += 1;
    } catch {
      // Leave remaining items in queue for next online retry
    }
  }
  return synced;
}

const createdGuestAttemptIds = new Set<string>();

/**
 * Records or updates a puzzle progress/score session for direct-link students (without Google Auth)
 * into /guest_puzzle_attempts/{recordId} so Operator tracks exact scores on every answer.
 */
export async function recordGuestPuzzleAttemptSnapshot(
  attempt: PuzzleAttemptRecord,
  sessionToken: string
): Promise<void> {
  const safeToken = sanitizeDocId(sessionToken).slice(0, 48);
  const finalToken = safeToken.length >= 8 ? safeToken : `sess_${Date.now()}`;
  const safeClientId = sanitizeDocId(attempt.id).slice(0, 72);
  const finalClientId = safeClientId.length >= 6 ? safeClientId : `att_${Date.now()}`;
  const recordId = sanitizeDocId(`gp_${finalToken.slice(-12)}_${finalClientId}`);
  const path = `guest_puzzle_attempts/${recordId}`;

  const rawName = clampStr(attempt.studentName, 100, 'Siswa SMP');
  const safeName = rawName.length >= 2 ? rawName : 'Siswa SMP';

  const safeLevels = (attempt.levelsPlayed || [1])
    .filter((n) => typeof n === 'number' && n >= 1 && n <= 3)
    .slice(0, 3);
  if (safeLevels.length === 0) safeLevels.push(1);

  const totalEarned = Math.max(
    0,
    Math.min(100000, Math.round((attempt.earnedPoints || 0) + (attempt.puzzleBonusPoints || 0)))
  );

  const sharedUpdatable = {
    displayName: safeName,
    grade: clampStr(attempt.studentGrade, 60, 'Kelas 9 SMP'),
    levelsPlayed: safeLevels,
    questionsAnswered: Math.max(0, Math.min(200, Math.round(attempt.questionsAnswered || 0))),
    correctAnswers: Math.max(0, Math.min(200, Math.round(attempt.correctAnswers || 0))),
    totalQuestions: Math.max(1, Math.min(200, Math.round(attempt.totalQuestions || 23))),
    earnedPoints: totalEarned,
    finalScorePercent: Math.max(0, Math.min(100, Math.round(attempt.finalScorePercent || 0))),
    updatedAt: serverTimestamp(),
  };

  enqueuePendingGuestPuzzleSync({ attempt, sessionToken: finalToken });

  const docRef = doc(db, 'guest_puzzle_attempts', recordId);

  try {
    if (createdGuestAttemptIds.has(recordId)) {
      await updateDoc(docRef, sharedUpdatable);
    } else {
      try {
        await updateDoc(docRef, sharedUpdatable);
        createdGuestAttemptIds.add(recordId);
      } catch (updErr: unknown) {
        const code = (updErr as { code?: string })?.code || '';
        if (code === 'not-found' || String(updErr).includes('No document to update')) {
          await setDoc(docRef, {
            id: recordId,
            attemptClientId: finalClientId,
            sessionToken: finalToken,
            accessNumber: Math.max(1, Math.min(10000, Math.round(attempt.accessNumber || 1))),
            ...sharedUpdatable,
            createdAt: serverTimestamp(),
          });
          createdGuestAttemptIds.add(recordId);
        } else {
          throw updErr;
        }
      }
    }
    removePendingGuestPuzzleSync(attempt.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function flushPendingGuestPuzzleSyncs(): Promise<number> {
  const pending = loadPendingGuestPuzzleSyncs();
  if (pending.length === 0) return 0;

  let synced = 0;
  for (const item of pending) {
    try {
      await recordGuestPuzzleAttemptSnapshot(item.attempt, item.sessionToken);
      synced += 1;
    } catch {
      // Keep in queue for next retry
    }
  }
  return synced;
}

/**
 * Fetches saved per-name score & session history from /student_score_summaries/{studentKey}
 * so students entering with the same name recover their previous points and scores across devices.
 */
export async function fetchStudentScoreSummary(
  studentName: string
): Promise<CloudStudentScoreSummary | null> {
  const normalized = normalizeStudentNameKey(studentName);
  if (!normalized || normalized.length < 2 || normalized === 'siswa smp') return null;

  const studentKey = buildStudentKey(studentName);
  const path = `student_score_summaries/${studentKey}`;
  try {
    const snap = await getDoc(doc(db, 'student_score_summaries', studentKey));
    if (!snap.exists()) return null;
    return snap.data() as CloudStudentScoreSummary;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * Syncs per-name score & session history into /student_score_summaries/{studentKey}
 * with monotonic merging so points/sessions from previous visits are never overwritten.
 */
export async function syncStudentScoreSummary(params: {
  displayName: string;
  grade: string;
  totalScore: number;
  attempts: PuzzleAttemptRecord[];
}): Promise<void> {
  const normalized = normalizeStudentNameKey(params.displayName);
  if (!normalized || normalized.length < 2 || normalized === 'siswa smp') return;

  const studentKey = buildStudentKey(params.displayName);
  const path = `student_score_summaries/${studentKey}`;
  const ref = doc(db, 'student_score_summaries', studentKey);
  const safeName = clampStr(params.displayName, 100, 'Siswa SMP');
  const safeGrade = clampStr(params.grade, 60, 'Kelas 9 SMP');

  const toSummaryItem = (a: PuzzleAttemptRecord): StudentSessionSummaryItem => ({
    id: sanitizeDocId(a.id).slice(0, 80),
    accessNumber: Math.max(1, Math.min(10000, Math.round(a.accessNumber || 1))),
    grade: clampStr(a.studentGrade || safeGrade, 60, safeGrade),
    levelsPlayed:
      (a.levelsPlayed || [1]).filter((n) => typeof n === 'number' && n >= 1 && n <= 3).slice(0, 3)
        .length > 0
        ? (a.levelsPlayed || [1]).filter((n) => typeof n === 'number' && n >= 1 && n <= 3).slice(0, 3)
        : [1],
    questionsAnswered: Math.max(0, Math.min(500, Math.round(a.questionsAnswered || 0))),
    correctAnswers: Math.max(0, Math.min(500, Math.round(a.correctAnswers || 0))),
    totalQuestions: Math.max(1, Math.min(500, Math.round(a.totalQuestions || 23))),
    earnedPoints: Math.max(
      0,
      Math.min(100000, Math.round((a.earnedPoints || 0) + (a.puzzleBonusPoints || 0)))
    ),
    finalScorePercent: Math.max(0, Math.min(100, Math.round(a.finalScorePercent || 0))),
    updatedAtIso: a.updatedAt || new Date().toISOString(),
  });

  try {
    const existingSnap = await getDoc(ref);
    const existingData = existingSnap.exists()
      ? (existingSnap.data() as CloudStudentScoreSummary)
      : null;

    const mergedMap = new Map<string, StudentSessionSummaryItem>();
    const upsertItem = (item: StudentSessionSummaryItem) => {
      if (!item || !item.id) return;
      const prev = mergedMap.get(item.id);
      if (
        !prev ||
        item.questionsAnswered > prev.questionsAnswered ||
        item.earnedPoints > prev.earnedPoints
      ) {
        mergedMap.set(item.id, item);
      }
    };

    (existingData?.recentSessions || []).forEach(upsertItem);
    params.attempts
      .filter(
        (a) =>
          (a.questionsAnswered || 0) > 0 ||
          (a.earnedPoints || 0) > 0 ||
          (a.puzzleBonusPoints || 0) > 0
      )
      .map(toSummaryItem)
      .forEach(upsertItem);

    const recentSessions = Array.from(mergedMap.values())
      .sort((a, b) => {
        const diffAcc = (b.accessNumber || 0) - (a.accessNumber || 0);
        if (diffAcc !== 0) return diffAcc;
        return new Date(b.updatedAtIso || 0).getTime() - new Date(a.updatedAtIso || 0).getTime();
      })
      .slice(0, 25);

    if (recentSessions.length === 0) return;

    const dailySummary = aggregateDailyBestSessions(
      recentSessions.map((r) => {
        const ms = r.updatedAtIso ? new Date(r.updatedAtIso).getTime() : 0;
        return {
          id: r.id,
          earnedPoints: r.earnedPoints || 0,
          finalScorePercent: r.finalScorePercent || 0,
          correctAnswers: r.correctAnswers || 0,
          questionsAnswered: r.questionsAnswered || 0,
          dateKey: getLocalDateKeyFromTimestamp(r.updatedAtIso || Date.now()),
          timestampMs: Number.isNaN(ms) ? 0 : ms,
        };
      })
    );
    const bestPct = Math.max(
      existingData?.bestScorePercent || 0,
      dailySummary.bestScorePercent
    );
    const latest = recentSessions[0];

    const payload = {
      displayName: safeName,
      grade: safeGrade,
      sessionsCount: dailySummary.countedDaysCount,
      totalScore: Math.max(dailySummary.totalPoints, Math.round(params.totalScore || 0)),
      totalEarnedPoints: dailySummary.totalPoints,
      bestScorePercent: Math.max(0, Math.min(100, bestPct)),
      latestScorePercent: latest.finalScorePercent,
      latestAnsweredCount: latest.questionsAnswered,
      latestCorrectCount: latest.correctAnswers,
      recentSessions,
      updatedAt: serverTimestamp(),
    };

    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        studentKey,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Fetches saved puzzle attempt history for a Google-authenticated user so their sessions restore on any device.
 */
export async function fetchUserPuzzleAttemptsFromCloud(
  uid: string
): Promise<PuzzleAttemptRecord[]> {
  if (!uid) return [];
  try {
    const q = query(
      collection(db, 'puzzle_attempts'),
      where('uid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as CloudPuzzleAttempt;
      const updatedIso =
        data.updatedAt && typeof data.updatedAt.toDate === 'function'
          ? data.updatedAt.toDate().toISOString()
          : new Date().toISOString();
      const createdIso =
        data.createdAt && typeof data.createdAt.toDate === 'function'
          ? data.createdAt.toDate().toISOString()
          : updatedIso;
      return {
        id: data.id || d.id,
        accessNumber: data.accessNumber || 1,
        studentName: data.displayName || 'Siswa SMP',
        studentGrade: data.grade || 'Kelas 9 SMP',
        levelsPlayed: data.levelsPlayed || [1],
        questionsAnswered: data.questionsAnswered || 0,
        correctAnswers: data.correctAnswers || 0,
        totalQuestions: data.totalQuestions || 23,
        earnedPoints: data.earnedPoints || 0,
        puzzleBonusPoints: 0,
        finalScorePercent: data.finalScorePercent || 0,
        answersByQuestionId: {},
        startedAt: createdIso,
        updatedAt: updatedIso,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'puzzle_attempts');
  }
}

/**
 * Operator-only utility: clears all recorded student visitor logs, user records,
 * puzzle attempt histories, student score summaries, and leaderboard entries in Firestore.
 */
export async function clearAllStudentAccessLogs(): Promise<number> {
  const fbUser = auth.currentUser;
  if (
    !fbUser ||
    !fbUser.emailVerified ||
    fbUser.email?.toLowerCase() !== ADMIN_OWNER_EMAIL.toLowerCase()
  ) {
    throw new Error('Hanya Operator resmi yang dapat mengosongkan data akses.');
  }

  const collectionsToClear = [
    'access_logs',
    'guest_access_logs',
    'puzzle_attempts',
    'guest_puzzle_attempts',
    'student_score_summaries',
    'leaderboard',
    'users',
  ] as const;

  let totalDeleted = 0;

  for (const colName of collectionsToClear) {
    let hasMore = true;
    while (hasMore) {
      let snap;
      try {
        snap = await getDocs(query(collection(db, colName), limit(300)));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, colName);
      }

      if (!snap || snap.empty) {
        hasMore = false;
        break;
      }

      const batch = writeBatch(db);
      snap.docs.forEach((d) => {
        batch.delete(d.ref);
      });

      try {
        await batch.commit();
        totalDeleted += snap.size;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, colName);
      }

      if (snap.size < 300) {
        hasMore = false;
      }
    }
  }

  return totalDeleted;
}

export interface AccessMonitorBundle {
  users: CloudUserAccount[];
  logs: CloudAccessLog[];
  guestLogs: CloudGuestAccessLog[];
  attempts: CloudPuzzleAttempt[];
  guestAttempts: CloudGuestPuzzleAttempt[];
  studentSummaries: CloudStudentScoreSummary[];
}

/**
 * Fetches all access monitoring collections directly using bounded index-free queries
 * so Firestore Enterprise never silently drops rows due to missing single-field/composite indexes.
 */
export async function fetchAllAccessMonitorData(): Promise<AccessMonitorBundle> {
  try {
    const [
      usersSnap,
      logsSnap,
      guestLogsSnap,
      attemptsSnap,
      guestAttemptsSnap,
      summariesSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(500))),
      getDocs(query(collection(db, 'access_logs'), limit(2500))),
      getDocs(query(collection(db, 'guest_access_logs'), limit(2500))),
      getDocs(query(collection(db, 'puzzle_attempts'), limit(2500))),
      getDocs(query(collection(db, 'guest_puzzle_attempts'), limit(2500))),
      getDocs(query(collection(db, 'student_score_summaries'), limit(500))),
    ]);

    return {
      users: usersSnap.docs.map((d) => d.data() as CloudUserAccount),
      logs: logsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CloudAccessLog, 'id'>),
      })),
      guestLogs: guestLogsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CloudGuestAccessLog, 'id'>),
      })),
      attempts: attemptsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CloudPuzzleAttempt, 'id'>),
      })),
      guestAttempts: guestAttemptsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CloudGuestPuzzleAttempt, 'id'>),
      })),
      studentSummaries: summariesSnap.docs.map(
        (d) => d.data() as CloudStudentScoreSummary
      ),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'guest_access_logs');
  }
}
