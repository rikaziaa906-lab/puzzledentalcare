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
  getDocFromServer,
  getCountFromServer,
  setDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { UserProfile } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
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
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  lastLoginAt?: Timestamp | null;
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
