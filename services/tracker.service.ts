import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type {
  ActiveTimerState,
  AttemptRecord,
  BillingEntitlement,
  DayEntry,
  GoalItem,
  StudySession,
  TrackerData,
} from "@/types/tracker";
import { STARTER_TEMPLATES } from "@/lib/templates";

export function localDateString(d: Date = new Date()): string {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

export function parseLocalDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function offsetLocalDate(s: string, days: number): string {
  const d = parseLocalDate(s);
  d.setDate(d.getDate() + days);
  return localDateString(d);
}

export function createId(prefix = "item"): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getDefaultEntitlement(): BillingEntitlement {
  return {
    plan: "free",
    status: "none",
    validUntil: null,
  };
}

export function getDefaultTrackerData(): TrackerData {
  const today = localDateString();
  const tpl = STARTER_TEMPLATES[1]; // Exam / Study Hard default preview
  return {
    config: {
      title: "LearningOrbit",
      subtitle: "90-Day Hard Edition · Habits, Focus & Study",
      heroEyebrow: "90-Day Challenge",
      heroHeading: tpl.heroHeading,
      heroDescription: tpl.heroDescription,
      durationDays: 90,
      startDate: today,
      dailyStudyTargetHours: tpl.dailyStudyTargetHours,
      mode: "builder",
      templateId: tpl.id,
      attemptNumber: 1,
      onboardingCompleted: false,
      gracePassUsed: false,
      activeTimer: null,
      lastCheckedDate: today,
    },
    habits: tpl.habits.map((h, i) => ({ ...h, id: `h_${i + 1}` })),
    routine: tpl.routine.map((r, i) => ({ ...r, id: `r_${i + 1}` })),
    goals: tpl.goals.map((g, i) => ({ ...g, id: `g_${i + 1}` })),
    studySessions: [],
    days: {},
    attempts: [],
    entitlement: getDefaultEntitlement(),
    updatedAt: Date.now(),
  };
}

function localFallbackKey(uid: string) {
  return `learningorbit_90h_${uid}`;
}

export function readLocalFallback(uid: string): TrackerData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(localFallbackKey(uid));
    if (!raw) return null;
    return normalizeTrackerData(JSON.parse(raw) as Partial<TrackerData>);
  } catch {
    return null;
  }
}

export function writeLocalFallback(uid: string, data: TrackerData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(localFallbackKey(uid), JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function normalizeTrackerData(raw: Partial<TrackerData>): TrackerData {
  const defaults = getDefaultTrackerData();
  return {
    config: {
      ...defaults.config,
      ...(raw.config ?? {}),
      mode: raw.config?.mode === "strict" ? "strict" : "builder",
      attemptNumber: Math.max(1, Number(raw.config?.attemptNumber) || 1),
      onboardingCompleted: Boolean(raw.config?.onboardingCompleted),
    },
    habits: Array.isArray(raw.habits) ? raw.habits : defaults.habits,
    routine: Array.isArray(raw.routine) ? raw.routine : defaults.routine,
    goals: Array.isArray(raw.goals) ? raw.goals : defaults.goals,
    studySessions: Array.isArray(raw.studySessions) ? raw.studySessions : [],
    days: raw.days && typeof raw.days === "object" ? raw.days : {},
    attempts: Array.isArray(raw.attempts) ? raw.attempts : [],
    entitlement: raw.entitlement ?? getDefaultEntitlement(),
    updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
  };
}

// ---------- Subcollection Firestore Refs ----------
const userDocRef = (uid: string) => doc(db, "users", uid);
const dayDocRef = (uid: string, dateKey: string) => doc(db, "users", uid, "days", dateKey);
const sessionDocRef = (uid: string, id: string) => doc(db, "users", uid, "sessions", id);
const goalDocRef = (uid: string, id: string) => doc(db, "users", uid, "goals", id);
const attemptDocRef = (uid: string, id: string) => doc(db, "users", uid, "attempts", id);
const entitlementDocRef = (uid: string) => doc(db, "users", uid, "billing", "entitlement");
const legacyDocRef = (uid: string) => doc(db, "users", uid, "tracker", "data");

/**
 * Loads the full tracker state from the scalable shallow subcollection schema.
 * Falls back gracefully to legacy `users/{uid}/tracker/data` (one-time migration)
 * and `localStorage` if Firestore is unavailable or permission-denied.
 */
export async function loadTrackerData(uid: string): Promise<TrackerData> {
  const fallback = readLocalFallback(uid) ?? getDefaultTrackerData();
  try {
    const userSnap = await getDoc(userDocRef(uid));
    const userData = userSnap.exists() ? userSnap.data() : null;

    // Check if new subcollection workspace has been initialized
    if (userData?.trackerConfig) {
      const [daysSnap, sessionsSnap, goalsSnap, attemptsSnap, entSnap] = await Promise.all([
        getDocs(collection(db, "users", uid, "days")),
        getDocs(collection(db, "users", uid, "sessions")),
        getDocs(collection(db, "users", uid, "goals")),
        getDocs(collection(db, "users", uid, "attempts")),
        getDoc(entitlementDocRef(uid)).catch(() => null),
      ]);

      const days: Record<string, DayEntry> = {};
      daysSnap.forEach((d) => {
        days[d.id] = d.data() as DayEntry;
      });

      const studySessions: StudySession[] = [];
      sessionsSnap.forEach((d) => {
        studySessions.push(d.data() as StudySession);
      });
      studySessions.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));

      const goals: GoalItem[] = [];
      goalsSnap.forEach((d) => {
        goals.push(d.data() as GoalItem);
      });

      const attempts: AttemptRecord[] = [];
      attemptsSnap.forEach((d) => {
        attempts.push(d.data() as AttemptRecord);
      });
      attempts.sort((a, b) => b.attemptNumber - a.attemptNumber);

      const entitlement: BillingEntitlement = entSnap?.exists()
        ? (entSnap.data() as BillingEntitlement)
        : getDefaultEntitlement();

      const loaded = normalizeTrackerData({
        config: userData.trackerConfig,
        habits: userData.habits,
        routine: userData.routine,
        goals,
        studySessions,
        days,
        attempts,
        entitlement,
        updatedAt: Date.now(),
      });
      writeLocalFallback(uid, loaded);
      return loaded;
    }

    // One-time migration from legacy single doc `users/{uid}/tracker/data`
    const legSnap = await getDoc(legacyDocRef(uid));
    if (legSnap.exists()) {
      const migrated = normalizeTrackerData({
        ...(legSnap.data() as Partial<TrackerData>),
        config: {
          ...fallback.config,
          ...((legSnap.data() as Partial<TrackerData>)?.config ?? {}),
          onboardingCompleted: true,
        },
      });
      writeLocalFallback(uid, migrated);
      // Persist into new subcollection schema in background
      void saveTrackerData(uid, migrated).catch(() => undefined);
      return migrated;
    }
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "permission-denied") {
      console.warn(
        "Firestore permission denied. Using local storage fallback until firestore.rules are published.",
      );
    } else {
      console.warn("Could not load tracker data from Firestore, using local backup.", err);
    }
  }
  return fallback;
}

/**
 * Persists tracker workspace config + habits + routine to `users/{uid}`
 * and writes individual subcollection records for days/goals/sessions/attempts.
 */
export async function saveWorkspaceMeta(uid: string, data: TrackerData): Promise<void> {
  writeLocalFallback(uid, data);
  await setDoc(
    userDocRef(uid),
    {
      trackerConfig: data.config,
      habits: data.habits,
      routine: data.routine,
      trackerUpdatedAt: Date.now(),
    },
    { merge: true },
  );
}

export async function saveDayEntry(uid: string, dateKey: string, entry: DayEntry): Promise<void> {
  await setDoc(dayDocRef(uid, dateKey), entry, { merge: false });
}

export async function saveSessionRecord(uid: string, session: StudySession): Promise<void> {
  const safeSession = {
    id: session.id,
    date: session.date,
    subject: session.subject,
    minutes: session.minutes,
    ...(session.ruleId !== undefined ? { ruleId: session.ruleId } : {}),
    ...(session.notes !== undefined ? { notes: session.notes } : {}),
    ...(session.timestamp !== undefined ? { timestamp: session.timestamp } : {}),
  };
  await setDoc(sessionDocRef(uid, session.id), safeSession, { merge: false });
}

export async function deleteSessionRecord(uid: string, sessionId: string): Promise<void> {
  await deleteDoc(sessionDocRef(uid, sessionId));
}

export async function saveGoalRecord(uid: string, goal: GoalItem): Promise<void> {
  await setDoc(goalDocRef(uid, goal.id), goal, { merge: false });
}

export async function deleteGoalRecord(uid: string, goalId: string): Promise<void> {
  await deleteDoc(goalDocRef(uid, goalId));
}

export async function saveAttemptRecord(uid: string, attempt: AttemptRecord): Promise<void> {
  await setDoc(attemptDocRef(uid, attempt.id), attempt, { merge: false });
}

export async function saveActiveTimer(
  uid: string,
  activeTimer: ActiveTimerState | null,
): Promise<void> {
  await setDoc(
    userDocRef(uid),
    {
      trackerConfig: { activeTimer },
      trackerUpdatedAt: Date.now(),
    },
    { merge: true },
  );
}

/** Full sync used for onboarding, migration, and JSON backup import. */
export async function saveTrackerData(uid: string, data: TrackerData): Promise<void> {
  const payload: TrackerData = {
    ...data,
    updatedAt: Date.now(),
  };
  writeLocalFallback(uid, payload);
  await saveWorkspaceMeta(uid, payload);
  await Promise.all([
    ...Object.entries(payload.days).map(([dateKey, entry]) =>
      saveDayEntry(uid, dateKey, entry),
    ),
    ...payload.goals.map((g) => saveGoalRecord(uid, g)),
    ...payload.studySessions.map((s) => saveSessionRecord(uid, s)),
    ...payload.attempts.map((a) => saveAttemptRecord(uid, a)),
  ]);
}
