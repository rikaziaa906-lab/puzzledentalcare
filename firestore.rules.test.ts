/**
 * Security Rules Test Specification (Dirty Dozen Verification Matrix)
 * Verifies that all 12 adversarial payloads fail with PERMISSION_DENIED under firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on /users/{uid}',
    operation: 'get',
    path: '/users/student_1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email spoofing admin email',
    operation: 'list',
    path: '/access_logs',
    auth: { uid: 'spoof_1', email: 'rikaziaa906@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user PII read by non-admin student',
    operation: 'get',
    path: '/users/student_2',
    auth: { uid: 'student_1', email: 's1@smpn1.sch.id', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unauthorized list scraping on /users',
    operation: 'list',
    path: '/users',
    auth: { uid: 'student_1', email: 's1@smpn1.sch.id', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'UID spoofing on access_logs create',
    operation: 'create',
    path: '/access_logs/log_1',
    auth: { uid: 'student_1', email: 's1@smpn1.sch.id', email_verified: true },
    payload: {
      uid: 'student_2',
      email: 's1@smpn1.sch.id',
      displayName: 'Budi',
      grade: 'Kelas 9 SMP',
      age: 15,
      deviceType: 'Mobile (HP)',
      userAgentSummary: 'Android Chrome',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow field injection on /users create',
    operation: 'create',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 's1@smpn1.sch.id', email_verified: true },
    payload: {
      uid: 'student_1',
      email: 's1@smpn1.sch.id',
      displayName: 'Budi',
      grade: 'Kelas 9 SMP',
      age: 15,
      totalScore: 0,
      stars: 0,
      streakDays: 0,
      avatarLevel: 1,
      deviceType: 'Mobile (HP)',
      loginCount: 1,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow field injection on /users update',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 's1@smpn1.sch.id', email_verified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable createdAt mutation on /users update',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 's1@smpn1.sch.id', email_verified: true },
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Forged client timestamp on /access_logs create',
    operation: 'create',
    path: '/access_logs/log_2',
    auth: { uid: 'student_1', email: 's1@smpn1.sch.id', email_verified: true },
    payload: {
      uid: 'student_1',
      email: 's1@smpn1.sch.id',
      displayName: 'Budi',
      grade: 'Kelas 9 SMP',
      age: 15,
      deviceType: 'Mobile (HP)',
      userAgentSummary: 'Android Chrome',
      accessedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Oversized displayName string (>100 chars)',
    operation: 'create',
    path: '/leaderboard/student_1',
    auth: { uid: 'student_1', email: 's1@smpn1.sch.id', email_verified: true },
    payload: {
      uid: 'student_1',
      displayName: 'A'.repeat(250),
      grade: 'Kelas 9 SMP',
      totalScore: 100,
      stars: 5,
      avatarLevel: 1,
      streakDays: 1,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Invalid document ID characters',
    operation: 'create',
    path: '/access_logs/bad$id!@#',
    auth: { uid: 'student_1', email: 's1@smpn1.sch.id', email_verified: true },
    payload: { uid: 'student_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Privilege escalation on /admins',
    operation: 'create',
    path: '/admins/student_1',
    auth: { uid: 'student_1', email: 's1@smpn1.sch.id', email_verified: true },
    payload: { uid: 'student_1', email: 's1@smpn1.sch.id' },
    expected: 'PERMISSION_DENIED',
  },
];
