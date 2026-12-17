import React, { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, getRedirectResult, signOut, User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  ADMIN_OWNER_EMAIL,
  testConnection,
  recordGoogleUserAccess,
  recordGuestStudentAccess,
  flushPendingGuestLogs,
  flushPendingGuestPuzzleSyncs,
  fetchStudentScoreSummary,
  syncStudentScoreSummary,
  fetchUserPuzzleAttemptsFromCloud,
  syncUserProgressToCloud,
  fetchOperatorAccessStats,
  OperatorAccessStats,
  fetchSharedQuizzesFromCloud,
  upsertSharedQuizToCloud,
  deleteSharedQuizFromCloud,
  fetchSharedArticlesFromCloud,
  upsertSharedArticleToCloud,
  deleteSharedArticleFromCloud,
} from './firebase';
import {
  UserProfile,
  BrushingLog,
  BrushingScheduleSettings,
  AchievementBadge,
  CustomQuizQuestion,
  EducationalArticle,
  PuzzleAttemptRecord,
} from './types';
import {
  DEFAULT_PROFILE,
  getLocalDateString,
  loadUserProfile,
  saveUserProfile,
  loadBrushingLogs,
  saveBrushingLogs,
  loadSettings,
  saveSettings,
  loadAchievements,
  saveAchievements,
  loadCustomQuizzes,
  saveCustomQuizzes,
  loadEducationalArticles,
  saveEducationalArticles,
  loadPuzzleAttempts,
  savePuzzleAttempts,
  clearActivePuzzleSessionId,
  loadStudentArchive,
  saveStudentArchive,
  mergePuzzleAttemptLists,
  aggregatePuzzleAttemptsDaily,
  normalizeStudentNameKey,
  buildStudentKey,
  GuestSession,
  getOrCreateGuestSessionToken,
  loadGuestSession,
  saveGuestSession,
  clearGuestSession,
} from './utils/storage';
import { Header } from './components/Header';
import { LoginPage } from './components/LoginPage';
import { AccessMonitorModal } from './components/AccessMonitorModal';
import { ProfileModal } from './components/ProfileModal';
import { PuzzleSection } from './components/PuzzleSection';
import { EducationalModules, EducationSubTab } from './components/EducationalModules';
import { ToolsAndFoodGuide } from './components/ToolsAndFoodGuide';
import { OralScannerModal } from './components/OralScannerModal';
import { DentistConsultation } from './components/DentistConsultation';
import { CustomQuizMaker } from './components/CustomQuizMaker';
import { RoutineTrackerAndNotifications } from './components/RoutineTrackerAndNotifications';
import { LeaderboardAndAvatar } from './components/LeaderboardAndAvatar';
import { sounds } from './utils/soundEffects';
import { triggerConfetti } from './utils/confetti';
import {
  Sparkles,
  Trophy,
  Flame,
  Star,
  ArrowRight,
  CheckCircle2,
  Users,
  Loader2,
  Sun,
  Moon,
  HelpCircle,
  Shield,
  KeyRound,
  Eye,
} from 'lucide-react';
import cardPuzzleImg from './assets/images/icon_card_puzzle_mint_1796963845641.jpg';
import cardBrushingImg from './assets/images/icon_card_brushing_peach_1796963844619.jpg';
import cardEducationImg from './assets/images/icon_card_education_lavender_1796963845264.jpg';
import cardToolsImg from './assets/images/icon_card_tools_butter_1796963844315.jpg';
import quizLogoImg from './assets/images/icon_dental_quiz_coral_1796963848094.jpg';
import brandLogoImg from './assets/images/logo_gigisehat_brand_warm_1796963844077.jpg';
import teenMascotImg from './assets/images/teen_mascot_smile_flat_1796962674715.jpg';
import askDentistImg from './assets/images/icon_ask_dentist_emblem_1796970845886.jpg';

const TEEN_DENTAL_FACTS = [
  {
    id: 'fact-1',
    statement: 'Menyikat gigi tepat sebelum tidur malam lebih penting daripada sekadar kumur sebelum tidur.',
    isTrue: true,
    explanation: 'Benar! Saat tidur, produksi air liur turun hingga 80% sehingga bakteri bebas menghasilkan asam jika sisa makanan tidak disikat.',
  },
  {
    id: 'fact-2',
    statement: 'Menggosok gigi sekuat tenaga dengan bulu sikat keras membuat gigi lebih cepat bersih dan putih.',
    isTrue: false,
    explanation: 'Mitos! Bulu keras dan tekanan berlebihan mengikis lapisan enamel serta melukai gusi. Gunakan bulu lembut (soft) dengan gerakan ringan.',
  },
  {
    id: 'fact-3',
    statement: 'Tusuk gigi kayu aman dipakai rutin untuk membersihkan sisa daging di sela-sela gigi.',
    isTrue: false,
    explanation: 'Mitos! Tusuk gigi kayu bisa menusuk gusi dan merenggangkan celah gigi. Gunakan benang gigi (dental floss) yang lentur dan aman.',
  },
  {
    id: 'fact-4',
    statement: 'Waktu menyikat gigi pagi yang paling efektif adalah setelah sarapan pagi.',
    isTrue: true,
    explanation: 'Benar! Menyikat gigi setelah sarapan membersihkan sisa karbohidrat agar tidak difermentasi bakteri selama kamu belajar di sekolah.',
  },
];

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [guestSession, setGuestSession] = useState<GuestSession | null>(loadGuestSession);
  const [authInitializing, setAuthInitializing] = useState<boolean>(true);
  const recordedUidRef = useRef<string | null>(null);
  const returningLogInFlightRef = useRef<boolean>(false);
  const [previewAsStudent, setPreviewAsStudent] = useState<boolean>(false);
  const [operatorStats, setOperatorStats] = useState<OperatorAccessStats | null>(null);

  const [user, setUser] = useState<UserProfile>(loadUserProfile);
  const [logs, setLogs] = useState<BrushingLog[]>(loadBrushingLogs);
  const [settings, setSettings] = useState<BrushingScheduleSettings>(loadSettings);
  const [achievements, setAchievements] = useState<AchievementBadge[]>(loadAchievements);
  const [customQuizzes, setCustomQuizzes] = useState<CustomQuizQuestion[]>(loadCustomQuizzes);
  const [articles, setArticles] = useState<EducationalArticle[]>(loadEducationalArticles);
  const [savedAttempts, setSavedAttempts] = useState<PuzzleAttemptRecord[]>(loadPuzzleAttempts);

  // Navigation State (5 clean top-level views: Beranda, Materi & Video, Alat & Cek, Games, Kuis)
  const [currentTab, setCurrentTab] = useState<'home' | 'education' | 'tools-hub' | 'games' | 'quiz'>('home');
  const [educationSubTab, setEducationSubTab] = useState<EducationSubTab>('ebook');
  const [toolsSubTab, setToolsSubTab] = useState<'tools-food' | 'scanner' | 'consultation' | 'tracker' | 'leaderboard'>('tools-food');
  const [targetMaterial, setTargetMaterial] = useState<{ topic: string; nonce: number } | null>(null);

  // Modals & UI State
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [accessMonitorOpen, setAccessMonitorOpen] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Interactive Beranda Mini Fact Game
  const [factIndex, setFactIndex] = useState<number>(0);
  const [factAnswer, setFactAnswer] = useState<boolean | null>(null);

  // Strict Operator access: ONLY verified email rikaziaa906@gmail.com
  const isVerifiedOwnerAccount = Boolean(
    firebaseUser?.emailVerified &&
      firebaseUser.email?.toLowerCase() === ADMIN_OWNER_EMAIL.toLowerCase()
  );

  const isOperator = isVerifiedOwnerAccount && !previewAsStudent;

  // Sync dark mode class to root
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Firestore Startup Connection Check
  useEffect(() => {
    testConnection();
  }, []);

  // Refresh operator access stats exclusively for rikaziaa906@gmail.com (every 15s + on modal toggle)
  useEffect(() => {
    if (!isOperator) {
      setOperatorStats(null);
      return;
    }
    let active = true;
    const refreshStats = () => {
      fetchOperatorAccessStats()
        .then((stats) => {
          if (active) setOperatorStats(stats);
        })
        .catch(() => {
          // Handled cleanly
        });
    };

    refreshStats();
    const intervalId = window.setInterval(refreshStats, 15000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [isOperator, accessMonitorOpen]);

  // Flush any queued mobile/tablet/laptop guest access logs & puzzle syncs on startup, reconnect, or tab focus
  useEffect(() => {
    if (authInitializing) return;

    const tryFlush = () => {
      flushPendingGuestLogs().catch(() => {
        // Retry automatically on next online/focus event
      });
      flushPendingGuestPuzzleSyncs().catch(() => {
        // Retry automatically on next online/focus event
      });
    };

    tryFlush();

    const handleVisibility = () => {
      if (!document.hidden) tryFlush();
    };

    window.addEventListener('online', tryFlush);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('online', tryFlush);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [authInitializing]);

  // Firebase Auth Listener, Redirect Result, Access Recording & Cloud Curriculum Sync
  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      console.error('Google redirect sign-in check:', err);
    });

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthInitializing(false);

      if (fbUser && fbUser.emailVerified && recordedUidRef.current !== fbUser.uid) {
        recordedUidRef.current = fbUser.uid;
        try {
          const latestLocal = loadUserProfile();
          const merged = await recordGoogleUserAccess(fbUser, latestLocal);
          const resolvedName = merged.name || fbUser.displayName || latestLocal.name;
          const resolvedGrade = merged.grade || latestLocal.grade;
          const resolvedAge = merged.age || latestLocal.age;
          const resolvedGender = merged.gender || latestLocal.gender || 'Laki-laki';

          await restoreStudentProgressForName(resolvedName, resolvedGrade, resolvedAge, resolvedGender, {
            uid: fbUser.uid,
            mergedProfile: merged,
          });

          // Load shared quizzes and articles published by Operator
          Promise.all([fetchSharedQuizzesFromCloud(), fetchSharedArticlesFromCloud()])
            .then(([cloudQuizzes, cloudArticles]) => {
              if (cloudQuizzes.length > 0) {
                setCustomQuizzes((prev) => {
                  const map = new Map<string, CustomQuizQuestion>();
                  cloudQuizzes.forEach((q) => map.set(q.id, q));
                  prev.forEach((q) => {
                    if (!map.has(q.id)) map.set(q.id, q);
                  });
                  const combined = Array.from(map.values());
                  saveCustomQuizzes(combined);
                  return combined;
                });
              }
              if (cloudArticles.length > 0) {
                setArticles((prev) => {
                  const map = new Map<string, EducationalArticle>();
                  cloudArticles.forEach((a) => map.set(a.id, a));
                  prev.forEach((a) => {
                    if (!map.has(a.id)) map.set(a.id, a);
                  });
                  const combined = Array.from(map.values());
                  saveEducationalArticles(combined);
                  return combined;
                });
              }
            })
            .catch(() => {
              // Offline or permission fallback handled by localStorage defaults
            });

          const isOwner = fbUser.email?.toLowerCase() === ADMIN_OWNER_EMAIL.toLowerCase();
          if (isOwner) {
            setPreviewAsStudent(false);
            showToast('Akses Operator aktif untuk rikaziaa906@gmail.com.');
          } else {
            showToast(`Halo ${fbUser.displayName || 'Siswa'}! Akun Google berhasil masuk.`);
          }
        } catch (err) {
          console.error('Error recording user access:', err);
        }
      } else if (!fbUser) {
        recordedUidRef.current = null;
        setPreviewAsStudent(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Record returning direct-link student access once per browser session (across HP, tablet, laptop)
  useEffect(() => {
    if (authInitializing || firebaseUser || !guestSession || returningLogInFlightRef.current) return;
    const SESSION_LOG_FLAG = 'gigisehat_visit_logged_session_v1';
    try {
      if (sessionStorage.getItem(SESSION_LOG_FLAG) === '1') return;
    } catch {
      // Ignore sessionStorage restrictions (e.g. private browsing)
    }

    returningLogInFlightRef.current = true;
    const token = guestSession.sessionToken || getOrCreateGuestSessionToken();
    recordGuestStudentAccess({
      sessionToken: token,
      displayName: guestSession.name,
      grade: guestSession.grade,
      age: guestSession.age,
      gender: guestSession.gender,
    })
      .then(() => {
        try {
          sessionStorage.setItem(SESSION_LOG_FLAG, '1');
        } catch {
          // Ignore storage restrictions
        }
      })
      .catch((err) => {
        console.error('Failed to record returning guest visit (queued for retry):', err);
      })
      .finally(() => {
        returningLogInFlightRef.current = false;
      });
  }, [authInitializing, firebaseUser, guestSession]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  const syncCloudQuietly = (updatedUser: UserProfile) => {
    if (firebaseUser && firebaseUser.emailVerified) {
      syncUserProgressToCloud(firebaseUser, updatedUser).catch((err) => {
        console.error('Cloud progress sync failed:', err);
      });
    }
  };

  const handleUpdatePreLoginBiodata = (
    grade: string,
    age: number,
    gender: 'Laki-laki' | 'Perempuan'
  ) => {
    setUser((prev) => {
      const updated = { ...prev, grade, age, gender };
      saveUserProfile(updated);
      return updated;
    });
  };

  const restoreStudentProgressForName = async (
    name: string,
    grade: string,
    age: number,
    gender: 'Laki-laki' | 'Perempuan',
    options?: {
      uid?: string;
      mergedProfile?: Partial<UserProfile>;
    }
  ): Promise<{ restoredScore: number; playedSessionsCount: number }> => {
    const normalizedTarget = normalizeStudentNameKey(name);
    const localArchive = loadStudentArchive(name);
    const currentInStorage = loadPuzzleAttempts().filter(
      (a) =>
        !a.studentName ||
        normalizeStudentNameKey(a.studentName) === normalizedTarget ||
        normalizeStudentNameKey(a.studentName) === 'siswa smp'
    );

    const [cloudSummary, cloudUserAttempts] = await Promise.all([
      Promise.race([
        fetchStudentScoreSummary(name).catch(() => null),
        new Promise<null>((resolve) => {
          window.setTimeout(() => resolve(null), 2500);
        }),
      ]),
      options?.uid
        ? fetchUserPuzzleAttemptsFromCloud(options.uid).catch(() => [])
        : Promise.resolve([] as PuzzleAttemptRecord[]),
    ]);

    const summaryAsAttempts: PuzzleAttemptRecord[] = (cloudSummary?.recentSessions || []).map(
      (s) => ({
        id: s.id,
        accessNumber: s.accessNumber || 1,
        studentName: cloudSummary?.displayName || name,
        studentGrade: s.grade || cloudSummary?.grade || grade,
        levelsPlayed: s.levelsPlayed?.length ? s.levelsPlayed : [1],
        questionsAnswered: s.questionsAnswered || 0,
        correctAnswers: s.correctAnswers || 0,
        totalQuestions: s.totalQuestions || 23,
        earnedPoints: s.earnedPoints || 0,
        puzzleBonusPoints: 0,
        finalScorePercent: s.finalScorePercent || 0,
        answersByQuestionId: {},
        startedAt: s.updatedAtIso || new Date().toISOString(),
        updatedAt: s.updatedAtIso || new Date().toISOString(),
      })
    );

    let mergedAttempts = mergePuzzleAttemptLists(
      currentInStorage,
      localArchive?.puzzleAttempts || []
    );
    mergedAttempts = mergePuzzleAttemptLists(mergedAttempts, cloudUserAttempts);
    mergedAttempts = mergePuzzleAttemptLists(mergedAttempts, summaryAsAttempts);

    savePuzzleAttempts(mergedAttempts);
    setSavedAttempts(mergedAttempts);

    const dailyPuzzleAgg = aggregatePuzzleAttemptsDaily(mergedAttempts);
    const sumAttemptsPoints = mergedAttempts.reduce(
      (sum, a) => sum + (a.earnedPoints || 0) + (a.puzzleBonusPoints || 0),
      0
    );
    const legacyBaseline = Math.max(sumAttemptsPoints, cloudSummary?.totalEarnedPoints || 0);
    const nonPuzzleBonus = Math.max(
      0,
      Math.max(
        localArchive?.totalScore || 0,
        options?.mergedProfile?.totalScore || 0,
        cloudSummary?.totalScore || 0
      ) - legacyBaseline
    );
    const restoredScore = dailyPuzzleAgg.totalPoints + nonPuzzleBonus;

    let nextLevel = Math.max(localArchive?.avatarLevel || 1, options?.mergedProfile?.avatarLevel || 1);
    if (restoredScore >= 1000) nextLevel = Math.max(nextLevel, 4);
    else if (restoredScore >= 600) nextLevel = Math.max(nextLevel, 3);
    else if (restoredScore >= 250) nextLevel = Math.max(nextLevel, 2);

    const restoredStars = Math.max(
      localArchive?.stars || 0,
      options?.mergedProfile?.stars || 0,
      Math.floor(restoredScore / 50)
    );
    const restoredStreak = Math.max(
      localArchive?.streakDays || 0,
      options?.mergedProfile?.streakDays || 0
    );

    const baseProfile = loadUserProfile();
    const updatedUser: UserProfile = {
      ...baseProfile,
      ...(options?.mergedProfile || {}),
      name: name.trim(),
      grade: grade || localArchive?.grade || options?.mergedProfile?.grade || baseProfile.grade,
      age: age || localArchive?.age || options?.mergedProfile?.age || baseProfile.age,
      gender: gender || localArchive?.gender || options?.mergedProfile?.gender || baseProfile.gender,
      totalScore: restoredScore,
      stars: restoredStars,
      streakDays: restoredStreak,
      avatarLevel: nextLevel,
    };

    saveUserProfile(updatedUser);
    setUser(updatedUser);
    saveStudentArchive(updatedUser, mergedAttempts);

    const playedSessionsCount = dailyPuzzleAgg.countedDaysCount;

    return { restoredScore, playedSessionsCount };
  };

  const handleDirectStudentEnter = async (
    name: string,
    grade: string,
    age: number,
    gender: 'Laki-laki' | 'Perempuan'
  ) => {
    const prevProfile = loadUserProfile();
    if (
      normalizeStudentNameKey(prevProfile.name) &&
      normalizeStudentNameKey(prevProfile.name) !== normalizeStudentNameKey(name)
    ) {
      saveStudentArchive(prevProfile, loadPuzzleAttempts());
      savePuzzleAttempts([]);
      setSavedAttempts([]);
    }

    clearActivePuzzleSessionId();

    const sessionToken = getOrCreateGuestSessionToken();
    const session: GuestSession = {
      sessionToken,
      name: name.trim(),
      grade,
      age,
      gender,
      enteredAt: new Date().toISOString(),
    };
    saveGuestSession(session);

    const syncAccessWrite = recordGuestStudentAccess({
      sessionToken,
      displayName: name.trim(),
      grade,
      age,
      gender,
    })
      .then(() => {
        try {
          sessionStorage.setItem('gigisehat_visit_logged_session_v1', '1');
        } catch {
          // Ignore storage error
        }
      })
      .catch((err) => {
        console.error('Failed to record guest student access immediately (queued for retry):', err);
      });

    const restorePromise = restoreStudentProgressForName(name, grade, age, gender);

    const [, restoredInfo] = await Promise.all([
      Promise.race([
        syncAccessWrite,
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, 3500);
        }),
      ]),
      restorePromise,
    ]);

    setGuestSession(session);
    if (restoredInfo.playedSessionsCount > 0 || restoredInfo.restoredScore > 0) {
      showToast(
        `Selamat datang kembali, ${name.split(' ')[0]}! Riwayat ${restoredInfo.playedSessionsCount} sesi (${restoredInfo.restoredScore} Poin) terbaca.`
      );
    } else {
      showToast(`Selamat datang, ${name.split(' ')[0]}! Selamat belajar.`);
    }
  };

  const handleSignOut = async () => {
    try {
      const currentAttempts = loadPuzzleAttempts();
      saveStudentArchive(user, currentAttempts);
      if (
        normalizeStudentNameKey(user.name) &&
        normalizeStudentNameKey(user.name) !== 'siswa smp' &&
        currentAttempts.some((a) => a.questionsAnswered > 0 || a.earnedPoints > 0)
      ) {
        syncStudentScoreSummary({
          displayName: user.name,
          grade: user.grade,
          totalScore: user.totalScore,
          attempts: currentAttempts,
        }).catch(() => {});
      }

      clearGuestSession();
      clearActivePuzzleSessionId();
      savePuzzleAttempts([]);
      setSavedAttempts([]);
      saveUserProfile(DEFAULT_PROFILE);
      setUser(DEFAULT_PROFILE);

      try {
        sessionStorage.removeItem('gigisehat_visit_logged_session_v1');
      } catch {
        // Ignore storage error
      }
      setGuestSession(null);
      if (firebaseUser) {
        await signOut(auth);
      }
      setCurrentTab('home');
      showToast('Poin & nilai sesi tersimpan. Berhasil keluar ke halaman masuk.');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  // Score & Level Management
  const handleUpdateScore = (points: number, stars: number) => {
    setUser((prev) => {
      const nextScore = prev.totalScore + points;
      const nextStars = prev.stars + stars;
      let nextLevel = prev.avatarLevel;
      if (nextScore >= 1000) nextLevel = 4;
      else if (nextScore >= 600) nextLevel = 3;
      else if (nextScore >= 250) nextLevel = 2;

      const updated = {
        ...prev,
        totalScore: nextScore,
        stars: nextStars,
        avatarLevel: nextLevel,
      };
      saveUserProfile(updated);
      saveStudentArchive(updated, loadPuzzleAttempts());
      syncCloudQuietly(updated);
      return updated;
    });
    showToast(`+${points} Poin diraih!`);
  };

  // Unlock Achievements
  const handleUnlockAchievement = (badgeId: string) => {
    setAchievements((prev) => {
      const target = prev.find((b) => b.id === badgeId);
      if (!target || target.isUnlocked) return prev;

      const updated = prev.map((b) =>
        b.id === badgeId ? { ...b, isUnlocked: true, unlockedAt: new Date().toISOString() } : b
      );
      saveAchievements(updated);
      sounds.playVictorySound();
      triggerConfetti();
      showToast(`🏆 Lencana Baru Diraih: "${target.title}"!`);
      return updated;
    });
  };

  // Log Brushing 2-minute session
  const handleLogBrushing = (
    sessionType: 'morning' | 'night',
    durationSec: number,
    technique: 'vertical' | 'horizontal' | 'combination'
  ) => {
    const now = new Date();
    const todayStr = getLocalDateString(now);
    const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

    const newLog: BrushingLog = {
      id: `log-${Date.now()}`,
      date: todayStr,
      time: timeStr,
      sessionType,
      durationSeconds: durationSec,
      techniqueUsed: technique,
      completedQuadrantCount: 4,
    };

    const nextLogs = [newLog, ...logs];
    setLogs(nextLogs);
    saveBrushingLogs(nextLogs);

    setUser((prev) => {
      const nextStreak = prev.streakDays + 1;
      const updated = {
        ...prev,
        streakDays: nextStreak,
        totalScore: prev.totalScore + 40,
        stars: prev.stars + 2,
        lastBrushedDate: todayStr,
        morningCheckedToday: sessionType === 'morning' ? true : prev.morningCheckedToday,
        nightCheckedToday: sessionType === 'night' ? true : prev.nightCheckedToday,
      };
      saveUserProfile(updated);
      syncCloudQuietly(updated);
      return updated;
    });

    handleUnlockAchievement('ach-brush-2min');
    if (user.streakDays + 1 >= 3) {
      handleUnlockAchievement('ach-streak-3');
    }
  };

  const handleQuickBrushToggle = (session: 'morning' | 'night') => {
    const todayStr = getLocalDateString();
    const quickLogId = `quick-${session}-${todayStr}`;
    const isNowChecked = session === 'morning' ? !user.morningCheckedToday : !user.nightCheckedToday;

    setLogs((prevLogs) => {
      let nextLogs: BrushingLog[];
      if (isNowChecked) {
        const alreadyLogged = prevLogs.some(
          (l) => l.date === todayStr && l.sessionType === session
        );
        if (alreadyLogged) return prevLogs;
        nextLogs = [
          {
            id: quickLogId,
            date: todayStr,
            time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            sessionType: session,
            durationSeconds: 120,
            techniqueUsed: 'combination',
            completedQuadrantCount: 4,
          },
          ...prevLogs,
        ];
      } else {
        nextLogs = prevLogs.filter((l) => l.id !== quickLogId);
      }
      saveBrushingLogs(nextLogs);
      return nextLogs;
    });

    setUser((prev) => {
      const isDone = session === 'morning' ? !prev.morningCheckedToday : !prev.nightCheckedToday;
      const updated = {
        ...prev,
        lastBrushedDate: todayStr,
        morningCheckedToday: session === 'morning' ? isDone : prev.morningCheckedToday,
        nightCheckedToday: session === 'night' ? isDone : prev.nightCheckedToday,
        streakDays: isDone ? prev.streakDays + 1 : Math.max(0, prev.streakDays - 1),
        totalScore: isDone ? prev.totalScore + 15 : Math.max(0, prev.totalScore - 15),
      };
      saveUserProfile(updated);
      syncCloudQuietly(updated);
      if (isDone) {
        sounds.playCorrectSound();
        triggerConfetti();
        showToast(
          session === 'morning'
            ? 'Sikat gigi pagi selesai! (+15 Poin)'
            : 'Sikat gigi malam selesai! (+15 Poin)'
        );
      }
      return updated;
    });
  };

  const handleSaveSettings = (newSettings: BrushingScheduleSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
    showToast('Jadwal pengingat & periksa gigi berhasil diperbarui!');
  };

  const handleSaveUser = (updated: UserProfile) => {
    setUser(updated);
    saveUserProfile(updated);
    syncCloudQuietly(updated);
    showToast('Profil siswa berhasil diperbarui!');
  };

  const handleSaveCustomQuizzes = (updated: CustomQuizQuestion[]) => {
    const prevList = customQuizzes;
    setCustomQuizzes(updated);
    saveCustomQuizzes(updated);

    if (isVerifiedOwnerAccount) {
      const prevMap = new Map(prevList.map((q) => [q.id, q]));
      const nextIds = new Set(updated.map((q) => q.id));

      updated.forEach((quiz) => {
        const prevItem = prevMap.get(quiz.id);
        if (!prevItem || JSON.stringify(prevItem) !== JSON.stringify(quiz)) {
          upsertSharedQuizToCloud(quiz).catch((err) => {
            console.error('Cloud quiz upsert error:', err);
          });
        }
      });

      prevList.forEach((oldQuiz) => {
        if (!nextIds.has(oldQuiz.id)) {
          deleteSharedQuizFromCloud(oldQuiz.id).catch((err) => {
            console.error('Cloud quiz delete error:', err);
          });
        }
      });
    }

    showToast('Bank soal kuis berhasil disimpan!');
  };

  const handleSaveArticles = (updated: EducationalArticle[]) => {
    const prevList = articles;
    setArticles(updated);
    saveEducationalArticles(updated);

    if (isVerifiedOwnerAccount) {
      const prevMap = new Map(prevList.map((a) => [a.id, a]));
      const nextIds = new Set(updated.map((a) => a.id));

      updated
        .filter((a) => a.isCustom)
        .forEach((article) => {
          const prevItem = prevMap.get(article.id);
          if (!prevItem || JSON.stringify(prevItem) !== JSON.stringify(article)) {
            upsertSharedArticleToCloud(article).catch((err) => {
              console.error('Cloud article upsert error:', err);
            });
          }
        });

      prevList
        .filter((a) => a.isCustom)
        .forEach((oldArticle) => {
          if (!nextIds.has(oldArticle.id)) {
            deleteSharedArticleFromCloud(oldArticle.id).catch((err) => {
              console.error('Cloud article delete error:', err);
            });
          }
        });
    }

    showToast('Materi edukasi & poster berhasil diperbarui!');
  };

  const handleNavigateTab = (tabId: string) => {
    if (
      tabId === 'home' ||
      tabId === 'education' ||
      tabId === 'tools-hub' ||
      tabId === 'games' ||
      tabId === 'quiz'
    ) {
      setCurrentTab(tabId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tabId === 'puzzle') {
      setCurrentTab('games');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tabId === 'brushing') {
      setEducationSubTab('brushing');
      setCurrentTab('education');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Deep-link from wrong quiz answer to exact study material
  const handleOpenMaterialFromQuiz = (topic: string) => {
    setTargetMaterial({ topic, nonce: Date.now() });
    setEducationSubTab('ebook');
    setCurrentTab('education');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Membuka materi: ${topic}`);
  };

  const reloadFromStorage = () => {
    setUser(loadUserProfile());
    setLogs(loadBrushingLogs());
    setSettings(loadSettings());
    setAchievements(loadAchievements());
    setCustomQuizzes(loadCustomQuizzes());
    setArticles(loadEducationalArticles());
    showToast('Data berhasil dimuat dari cadangan!');
  };

  const handleAnswerTeenFact = (guess: boolean) => {
    if (factAnswer !== null) return;
    setFactAnswer(guess);
    const currentFact = TEEN_DENTAL_FACTS[factIndex];
    if (guess === currentFact.isTrue) {
      sounds.playCorrectSound();
      handleUpdateScore(15, 1);
    } else {
      sounds.playWrongSound();
    }
  };

  const handleNextTeenFact = () => {
    setFactAnswer(null);
    setFactIndex((prev) => (prev + 1) % TEEN_DENTAL_FACTS.length);
  };

  // Loading Screen while checking Firebase Auth session
  if (authInitializing) {
    return (
      <div className="min-h-screen bg-[#EAF3FF] dark:bg-slate-950 flex flex-col items-center justify-center p-4 text-center space-y-3">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Menyiapkan media belajar GigiSehat...
        </p>
      </div>
    );
  }

  // Student Access Gate (front screen shows ONLY Akses Siswa)
  if (!firebaseUser && !guestSession) {
    return (
      <LoginPage
        onUpdatePreLoginBiodata={handleUpdatePreLoginBiodata}
        onDirectStudentEnter={handleDirectStudentEnter}
        authLoading={authInitializing}
      />
    );
  }

  const unlockedBadgesCount = achievements.filter((a) => a.isUnlocked).length;
  const currentFact = TEEN_DENTAL_FACTS[factIndex];

  return (
    <div
      className={`min-h-screen flex flex-col font-sans transition-colors duration-200 ${
        darkMode ? 'bg-[#0B1220] text-slate-100' : 'bg-[#EAF3FF] text-slate-900'
      }`}
    >
      {/* Top 3-Zone Header */}
      <Header
        currentTab={currentTab}
        setCurrentTab={handleNavigateTab}
        user={user}
        onOpenProfile={() => setProfileModalOpen(true)}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        isOperator={isOperator}
        operatorVisitorCount={isOperator ? operatorStats?.totalUsers ?? null : null}
        onOpenAccessMonitor={() => setAccessMonitorOpen(true)}
        googlePhotoUrl={firebaseUser?.photoURL ?? null}
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 dark:bg-emerald-700 text-white px-4 py-3 rounded-2xl shadow-xl border border-amber-400/60 text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-bottom-4">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Exclusive Return-to-Operator Button (ONLY rendered when rikaziaa906@gmail.com is previewing student view) */}
      {isVerifiedOwnerAccount && previewAsStudent && (
        <button
          type="button"
          onClick={() => setPreviewAsStudent(false)}
          className="fixed bottom-5 left-5 z-50 px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shadow-xl border border-amber-500 flex items-center gap-2 cursor-pointer"
        >
          <Shield className="w-4 h-4" />
          <span>Kembali ke Mode Operator</span>
        </button>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* ======================================================== */}
        {/* VIEW 1: BERANDA RINGKAS, BERSIH & INTERAKTIF             */}
        {/* ======================================================== */}
        {currentTab === 'home' && (
          <div className="space-y-6">
            {/* Operator-only Access Count & Answer Key Quick Bar */}
            {isOperator && (
              <div className="bg-gradient-to-r from-amber-50 via-[#FFFDF9] to-emerald-50 dark:from-slate-900 dark:to-slate-900 rounded-3xl p-4 sm:p-5 border border-amber-300 dark:border-amber-700/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300 block">
                      Dashboard Khusus Operator
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      Total Pengakses:{' '}
                      <span className="font-mono text-violet-700 dark:text-violet-400">
                        {operatorStats ? `${operatorStats.totalUsers} Akun` : 'Memuat...'}
                      </span>{' '}
                      ·{' '}
                      <span className="font-mono text-emerald-700 dark:text-emerald-400">
                        {operatorStats ? `${operatorStats.totalAccessLogs} Sesi Masuk` : '...'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAccessMonitorOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Lihat Pengakses</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentTab('quiz');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Kunci Jawaban & Bank Soal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewAsStudent(true)}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-amber-50 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Pratinjau Siswa</span>
                  </button>
                </div>
              </div>
            )}

            {/* Compact Hero Greeting + Daily 1-Tap Check-in */}
            <div className="bg-gradient-to-br from-[#FFFDF8] via-amber-50/50 to-emerald-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 rounded-3xl p-5 sm:p-7 border border-amber-200/90 dark:border-slate-800 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-3 py-1 rounded-lg border border-emerald-300 dark:border-emerald-800">
                      {isOperator ? 'Mode Operator / TGM' : user.grade} · {user.school}
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    Halo, {user.name.split(' ')[0]}!
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 max-w-xl leading-relaxed">
                    Pilih misi belajar kebersihan gigi di bawah ini. Selesaikan puzzle, tonton tutorial sikat gigi 2 menit, dan kumpulkan poinmu.
                  </p>

                  {/* 3 Clean Inline Stats */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <div className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-slate-800 border border-amber-200 dark:border-slate-700 flex items-center gap-2">
                      <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
                        {user.totalScore} Poin
                      </span>
                    </div>
                    <div className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-slate-800 border border-rose-200 dark:border-slate-700 flex items-center gap-2">
                      <Flame className="w-4 h-4 text-rose-500 fill-rose-500" />
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
                        {user.streakDays} Hari Streak
                      </span>
                    </div>
                    <div className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
                        {unlockedBadgesCount}/{achievements.length} Lencana
                      </span>
                    </div>
                    {(() => {
                      const playedSessions = savedAttempts.filter(
                        (a) => a.questionsAnswered > 0 || a.earnedPoints > 0
                      );
                      if (playedSessions.length === 0) return null;
                      const dailyAgg = aggregatePuzzleAttemptsDaily(playedSessions);
                      const bestScore = dailyAgg.bestScorePercent;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentTab('games');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="px-3.5 py-2 rounded-xl bg-violet-50 hover:bg-violet-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-violet-200 dark:border-slate-700 flex items-center gap-2 cursor-pointer transition-colors"
                          title="Hanya 1 sesi nilai tertinggi per hari yang masuk rekap poin Juara"
                        >
                          <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white font-mono tabular-nums">
                            {dailyAgg.countedDaysCount} Hari Valid ({playedSessions.length}x Main) · Terbaik {bestScore}/100
                          </span>
                        </button>
                      );
                    })()}
                  </div>
                </div>

                {/* Interactive Daily Brushing Check-in Widget */}
                <div className="bg-white/90 dark:bg-slate-800/70 rounded-2xl p-4 border border-amber-200/90 dark:border-slate-700 lg:w-80 shrink-0 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Ceklis Sikat Gigi Hari Ini
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      +15 Poin/sesi
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickBrushToggle('morning')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        user.morningCheckedToday
                          ? 'bg-amber-200 text-slate-950 border-amber-500 shadow-xs dark:bg-amber-300 dark:text-slate-950'
                          : 'bg-amber-50/40 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-amber-200 dark:border-slate-700 hover:bg-amber-100 hover:border-amber-400 active:bg-amber-200 active:text-slate-950'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Sun className={`w-4 h-4 ${user.morningCheckedToday ? 'text-amber-700' : 'text-amber-600'}`} />
                        {user.morningCheckedToday && <CheckCircle2 className="w-4 h-4 text-emerald-700" />}
                      </div>
                      <span className="text-xs font-extrabold block">Sikat Pagi</span>
                      <span className="text-[10px] opacity-85">Usai sarapan</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickBrushToggle('night')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        user.nightCheckedToday
                          ? 'bg-emerald-200 text-slate-950 border-emerald-500 shadow-xs dark:bg-emerald-300 dark:text-slate-950'
                          : 'bg-emerald-50/40 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-emerald-200 dark:border-slate-700 hover:bg-emerald-100 hover:border-emerald-400 active:bg-emerald-200 active:text-slate-950'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Moon className={`w-4 h-4 ${user.nightCheckedToday ? 'text-emerald-800' : 'text-violet-600'}`} />
                        {user.nightCheckedToday && <CheckCircle2 className="w-4 h-4 text-emerald-800" />}
                      </div>
                      <span className="text-xs font-extrabold block">Sikat Malam</span>
                      <span className="text-[10px] opacity-85">Sebelum tidur</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Interactive Learning Hub Cards matching the new Navigation Flow */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Card 01: Materi, Video, Syarat Sikat & Sikat 2 Menit */}
              <button
                type="button"
                onClick={() => {
                  setEducationSubTab('ebook');
                  setCurrentTab('education');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-left bg-[#FFF7F0] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-orange-300/90 dark:border-slate-800 hover:bg-orange-100 hover:border-orange-400 active:bg-orange-200 dark:hover:bg-orange-300 dark:active:bg-orange-300 shadow-xs hover:shadow-md transition-all group cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-16 h-16 sm:w-18 sm:h-18 p-1.5 rounded-2xl shrink-0 border-2 border-amber-400 dark:border-slate-700 bg-amber-200 shadow-xs group-hover:scale-105 transition-transform">
                      <div className="w-full h-full rounded-xl overflow-hidden">
                        <img
                          src={cardEducationImg}
                          alt="Ikon Materi Video dan Sikat 2 Menit"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <span className="text-base sm:text-lg font-extrabold text-orange-800 dark:text-orange-300 dark:group-hover:text-slate-950 block leading-snug">
                        01. Materi &amp; Video
                      </span>
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white dark:group-hover:text-slate-950 leading-snug">
                        Buku Saku, Sikat 2 Menit &amp; Syarat Sikat
                      </h2>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-orange-600 group-hover:text-slate-950 group-hover:translate-x-1 transition-all shrink-0 mt-1" />
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 group-hover:text-slate-950 dark:group-hover:text-slate-950 leading-relaxed">
                  Pelajari E-Book 6 bab, syarat sikat gigi yang baik, urutan permukaan luar-dalam-kunyah, timer sikat 2 menit, poster, dan video edukasi.
                </p>
              </button>

              {/* Card 02: Alat & Cek Kesehatan Gigi */}
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('tools-hub');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-left bg-[#F9F5FF] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-violet-300/90 dark:border-slate-800 hover:bg-violet-100 hover:border-violet-400 active:bg-violet-200 dark:hover:bg-violet-300 dark:active:bg-violet-300 shadow-xs hover:shadow-md transition-all group cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-16 h-16 sm:w-18 sm:h-18 p-1.5 rounded-2xl shrink-0 border-2 border-orange-400 dark:border-slate-700 bg-orange-200 shadow-xs group-hover:scale-105 transition-transform">
                      <div className="w-full h-full rounded-xl overflow-hidden">
                        <img
                          src={cardToolsImg}
                          alt="Ikon Gigi Alat Pindai dan Konsultasi Dokter"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <span className="text-base sm:text-lg font-extrabold text-violet-800 dark:text-violet-300 dark:group-hover:text-slate-950 block leading-snug">
                        02. Alat &amp; Cek
                      </span>
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white dark:group-hover:text-slate-950 leading-snug">
                        Cek Alat, Pindai Gigi &amp; Tanya Dokter
                      </h2>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-violet-600 group-hover:text-slate-950 group-hover:translate-x-1 transition-all shrink-0 mt-1" />
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 group-hover:text-slate-950 dark:group-hover:text-slate-950 leading-relaxed">
                  Pilih sikat &amp; makanan ramah enamel, simulasi pemindaian gigi, tanya dokter gigi, pantau jadwal 6 bulan, dan lihat peringkat teman.
                </p>
              </button>

              {/* Card 03: Games (Permainan Puzzle Digital) */}
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('games');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-left bg-[#FFFDF2] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-amber-300/90 dark:border-slate-800 hover:bg-amber-100 hover:border-amber-400 active:bg-amber-200 dark:hover:bg-amber-300 dark:active:bg-amber-300 shadow-xs hover:shadow-md transition-all group cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-16 h-16 sm:w-18 sm:h-18 p-1.5 rounded-2xl shrink-0 border-2 border-orange-400 dark:border-slate-700 bg-orange-200 shadow-xs group-hover:scale-105 transition-transform">
                      <div className="w-full h-full rounded-xl overflow-hidden">
                        <img
                          src={cardPuzzleImg}
                          alt="Ikon Gigi Games Puzzle"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <span className="text-base sm:text-lg font-extrabold text-amber-800 dark:text-amber-300 dark:group-hover:text-slate-950 block leading-snug">
                        03. Games
                      </span>
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white dark:group-hover:text-slate-950 leading-snug">
                        Permainan Puzzle Digital (3x3 → 5x5)
                      </h2>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-amber-600 group-hover:text-slate-950 group-hover:translate-x-1 transition-all shrink-0 mt-1" />
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 group-hover:text-slate-950 dark:group-hover:text-slate-950 leading-relaxed">
                  Susun kepingan puzzle bertema kesehatan gigi, baca pesan edukasi gambar setelah selesai, dan buka kunci soal secara bertahap.
                </p>
              </button>

              {/* Card 04: Kuis Evaluasi 23 Soal */}
              <button
                type="button"
                onClick={() => {
                  setCurrentTab('quiz');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-left bg-[#F2FBF6] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-emerald-300/90 dark:border-slate-800 hover:bg-emerald-100 hover:border-emerald-400 active:bg-emerald-200 dark:hover:bg-emerald-300 dark:active:bg-emerald-300 shadow-xs hover:shadow-md transition-all group cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-16 h-16 sm:w-18 sm:h-18 p-1.5 rounded-2xl shrink-0 border-2 border-violet-400 dark:border-slate-700 bg-violet-200 shadow-xs group-hover:scale-105 transition-transform">
                      <div className="w-full h-full rounded-full overflow-hidden">
                        <img
                          src={quizLogoImg}
                          alt="Ikon Kuis Gigi"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover scale-[1.16]"
                        />
                      </div>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <span className="text-base sm:text-lg font-extrabold text-emerald-800 dark:text-emerald-300 dark:group-hover:text-slate-950 block leading-snug">
                        04. Kuis
                      </span>
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white dark:group-hover:text-slate-950 leading-snug">
                        Kuis 23 Soal &amp; Pembahasan
                      </h2>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-emerald-600 group-hover:text-slate-950 group-hover:translate-x-1 transition-all shrink-0 mt-1" />
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 group-hover:text-slate-950 dark:group-hover:text-slate-950 leading-relaxed">
                  Jawab kuis pilihan ganda seputar kebersihan gigi, lihat pembahasan lengkap, dan buka materi belajar terkait.
                </p>
              </button>
            </div>

            {/* Interactive Mini Activity: Tebak Mitos vs Fakta Remaja */}
            <div className="bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-amber-200/90 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Tantangan Cepat: Fakta atau Mitos? (+15 Poin)
                  </h3>
                </div>
                <span className="text-[11px] font-mono font-bold text-slate-500 tabular-nums">
                  {factIndex + 1} / {TEEN_DENTAL_FACTS.length}
                </span>
              </div>

              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed bg-amber-50/60 dark:bg-slate-800/60 p-4 rounded-2xl border border-amber-200/80 dark:border-slate-700">
                &ldquo;{currentFact.statement}&rdquo;
              </p>

              {factAnswer === null ? (
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleAnswerTeenFact(true)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-lime-600 hover:from-emerald-700 hover:to-lime-700 text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    ✓ Benar (Fakta Medis)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAnswerTeenFact(false)}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-rose-100 hover:bg-rose-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-950 dark:text-slate-200 font-bold text-xs border border-rose-300 dark:border-slate-700 transition-colors cursor-pointer"
                  >
                    ✕ Salah (Mitos)
                  </button>
                </div>
              ) : (
                <div
                  className={`p-4 rounded-2xl border text-xs space-y-2 animate-in fade-in ${
                    factAnswer === currentFact.isTrue
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
                      : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <p className="font-bold">
                    {factAnswer === currentFact.isTrue
                      ? 'Tepat sekali! (+15 Poin)'
                      : 'Kurang tepat, yuk simak faktanya:'}
                  </p>
                  <p className="leading-relaxed">{currentFact.explanation}</p>
                  <button
                    type="button"
                    onClick={handleNextTeenFact}
                    className="mt-1 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                  >
                    <span>Lanjut ke Pernyataan Berikutnya</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW 2: MATERI, VIDEO, SIKAT 2 MENIT & SYARAT SIKAT GIGI */}
        {/* ======================================================== */}
        {currentTab === 'education' && (
          <EducationalModules
            articles={articles}
            onSaveArticles={handleSaveArticles}
            onAddScore={(p) => handleUpdateScore(p, 1)}
            targetMaterial={targetMaterial}
            isOperator={isOperator}
            user={user}
            onLogBrushing={handleLogBrushing}
            onUnlockAchievement={handleUnlockAchievement}
            activeSubTab={educationSubTab}
            onSubTabChange={setEducationSubTab}
            onNavigateToQuiz={() => {
              setCurrentTab('quiz');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* ======================================================== */}
        {/* VIEW 3: ALAT, PEMINDAIAN, KONSULTASI, JADWAL & PERINGKAT */}
        {/* ======================================================== */}
        {currentTab === 'tools-hub' && (
          <div className="space-y-5">
            <div className="flex items-center gap-1.5 p-1.5 bg-[#FFFDF9] dark:bg-slate-900 rounded-2xl border border-amber-200/90 dark:border-slate-800 shadow-2xs overflow-x-auto scrollbar-none">
              {[
                {
                  id: 'tools-food',
                  label: 'Alat & Makanan',
                  icon: cardToolsImg,
                  frameCls: 'bg-orange-200 border-orange-400',
                  roundFull: false,
                  activeCls:
                    'bg-violet-200 text-slate-950 border-violet-500 shadow-xs dark:bg-violet-300 dark:text-slate-950',
                },
                {
                  id: 'scanner',
                  label: 'Pindai Gigi',
                  icon: cardPuzzleImg,
                  frameCls: 'bg-orange-200 border-orange-400',
                  roundFull: false,
                  activeCls:
                    'bg-amber-200 text-slate-950 border-amber-500 shadow-xs dark:bg-amber-300 dark:text-slate-950',
                },
                {
                  id: 'consultation',
                  label: 'Tanya Dokter',
                  icon: askDentistImg,
                  frameCls: 'bg-orange-200 border-orange-400',
                  roundFull: false,
                  activeCls:
                    'bg-emerald-200 text-slate-950 border-emerald-500 shadow-xs dark:bg-emerald-300 dark:text-slate-950',
                },
                {
                  id: 'tracker',
                  label: 'Jadwal & Progres',
                  icon: cardBrushingImg,
                  frameCls: 'bg-violet-200 border-violet-400',
                  roundFull: true,
                  activeCls:
                    'bg-lime-200 text-slate-950 border-lime-500 shadow-xs dark:bg-lime-300 dark:text-slate-950',
                },
                {
                  id: 'leaderboard',
                  label: 'Peringkat & Avatar',
                  icon: brandLogoImg || teenMascotImg,
                  frameCls: 'bg-orange-200 border-orange-400',
                  roundFull: false,
                  activeCls:
                    'bg-rose-200 text-slate-950 border-rose-500 shadow-xs dark:bg-rose-300 dark:text-slate-950',
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setToolsSubTab(tab.id as typeof toolsSubTab)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                    toolsSubTab === tab.id
                      ? tab.activeCls
                      : 'border-transparent text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800 active:bg-amber-200 active:text-slate-950'
                  }`}
                >
                  <span
                    className={`w-6 h-6 p-0.5 border shrink-0 inline-flex items-center justify-center ${
                      tab.roundFull ? 'rounded-full' : 'rounded-lg'
                    } ${tab.frameCls}`}
                  >
                    <img
                      src={tab.icon}
                      alt={tab.label}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${
                        tab.roundFull ? 'rounded-full scale-[1.18]' : 'rounded-sm scale-[1.08]'
                      }`}
                    />
                  </span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            {toolsSubTab === 'tools-food' && (
              <ToolsAndFoodGuide onAddScore={(p) => handleUpdateScore(p, 1)} />
            )}

            {toolsSubTab === 'scanner' && (
              <OralScannerModal
                onUnlockAchievement={handleUnlockAchievement}
                onAddScore={(p) => handleUpdateScore(p, 2)}
              />
            )}

            {toolsSubTab === 'consultation' && <DentistConsultation />}

            {toolsSubTab === 'tracker' && (
              <RoutineTrackerAndNotifications
                user={user}
                brushingLogs={logs}
                settings={settings}
                achievements={achievements}
                onUpdateSettings={handleSaveSettings}
                onQuickBrushToggle={handleQuickBrushToggle}
                onNavigateToBrushing={() => {
                  setEducationSubTab('brushing');
                  setCurrentTab('education');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {toolsSubTab === 'leaderboard' && <LeaderboardAndAvatar user={user} />}
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW 4: GAMES (PERMAINAN PUZZLE DIGITAL)                 */}
        {/* ======================================================== */}
        {currentTab === 'games' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFDF9] dark:bg-slate-900 px-3.5 py-2.5 rounded-2xl border border-amber-200/90 dark:border-slate-800 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 p-0.5 rounded-lg bg-orange-200 border border-orange-400 shrink-0 inline-flex items-center justify-center">
                  <img
                    src={cardPuzzleImg}
                    alt="Puzzle Digital"
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-sm object-cover"
                  />
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  Games: Puzzle Edukasi Gigi (Level 3x3 → 5x5)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleNavigateTab('quiz')}
                  className="px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-900 dark:text-emerald-300 text-xs font-extrabold border border-emerald-300 dark:border-slate-700 cursor-pointer transition-colors"
                >
                  Ke Menu Kuis →
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigateTab('home')}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 dark:text-slate-400 cursor-pointer"
                >
                  ← Beranda
                </button>
              </div>
            </div>

            <PuzzleSection
              key={buildStudentKey(user.name)}
              user={user}
              customQuizzes={customQuizzes}
              isOperator={isOperator}
              onUpdateScore={handleUpdateScore}
              onUnlockAchievement={handleUnlockAchievement}
              onOpenMaterial={handleOpenMaterialFromQuiz}
              onAttemptsUpdated={setSavedAttempts}
            />
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW 5: KUIS 23 SOAL & PEMBAHASAN                        */}
        {/* ======================================================== */}
        {currentTab === 'quiz' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFDF9] dark:bg-slate-900 px-3.5 py-2.5 rounded-2xl border border-amber-200/90 dark:border-slate-800 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 p-0.5 rounded-full bg-amber-200 border border-amber-400 shrink-0 inline-flex items-center justify-center">
                  <img
                    src={quizLogoImg}
                    alt="Kuis Gigi"
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover scale-[1.16]"
                  />
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                  {isOperator ? 'Bank Soal & Kunci Jawaban (Operator)' : 'Kuis 23 Soal Kesehatan Gigi'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleNavigateTab('games')}
                  className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-950 dark:text-amber-300 text-xs font-extrabold border border-amber-300 dark:border-slate-700 cursor-pointer transition-colors"
                >
                  Main Puzzle (Games) →
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigateTab('home')}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 dark:text-slate-400 cursor-pointer"
                >
                  ← Beranda
                </button>
              </div>
            </div>

            <CustomQuizMaker
              user={user}
              customQuizzes={customQuizzes}
              onSaveQuizzes={handleSaveCustomQuizzes}
              onAddScore={(p, s) => handleUpdateScore(p, s)}
              onUnlockAchievement={handleUnlockAchievement}
              isOperator={isOperator}
              onOpenMaterial={handleOpenMaterialFromQuiz}
            />
          </div>
        )}
      </main>

      {/* Modals */}
      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        user={user}
        onSaveUser={handleSaveUser}
        onDataImported={reloadFromStorage}
        isOperator={isOperator}
        googleEmail={firebaseUser?.email ?? null}
        googlePhotoUrl={firebaseUser?.photoURL ?? null}
        onSignOut={handleSignOut}
      />

      <AccessMonitorModal
        isOpen={accessMonitorOpen}
        onClose={() => setAccessMonitorOpen(false)}
        isOwnerAdmin={isOperator}
        onLogsCleared={() => {
          setOperatorStats({
            totalUsers: 0,
            totalAccessLogs: 0,
            totalGoogleUsers: 0,
            totalGuestEntries: 0,
          });
          showToast('Seluruh riwayat akses masuk siswa telah dikosongkan.');
        }}
      />

      {/* Clean Footer */}
      <footer className="mt-auto border-t border-amber-200/90 dark:border-slate-800 bg-[#FFFDF8]/90 dark:bg-slate-900/80 py-5 text-center text-xs text-slate-600 dark:text-slate-400">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            © 2026 GigiSehat Edu-Puzzle · SMPN 1 Purwasari (Remaja Usia 14–15 Tahun)
          </p>
          <div className="flex items-center gap-3 text-[11px]">
            <span>Sikat 2 Menit (2x Sehari)</span>
            <span>·</span>
            <span>Kontrol Dokter 6 Bulan Sekali</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

