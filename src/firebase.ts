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
} from './types';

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

  let deviceType: 'Mobile (HP)' | 'Tablet' | 'Desktop' = 'Desktop';
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    deviceType = 'Tablet';
  } else if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || width < 768) {
    deviceType = 'Mobile (HP)';
  }

  let os = 'Perangkat';
  if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS (iPhone/iPad)';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';

  const summary = `${os} · ${browser} (${deviceType})`.slice(0, 160);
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
}

/**
 * Fetches exact counts of registered users and access logs (Operator-only).
 */
export async function fetchOperatorAccessStats(): Promise<OperatorAccessStats> {
  try {
    const [usersCountSnap, logsCountSnap] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(collection(db, 'access_logs')),
    ]);
    return {
      totalUsers: usersCountSnap.data().count,
      totalAccessLogs: logsCountSnap.data().count,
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

