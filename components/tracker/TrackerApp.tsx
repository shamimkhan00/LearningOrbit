"use client";
import { useEffect, useMemo, useRef, useState, } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Sun,
  CalendarClock,
  BarChart3,
  Target,
  Settings,
  Home,
  Plus,
  Trash2,
  Check,
  Download,
  Upload,
  LogOut,
  Cloud,
  CloudOff,
  Flame,
  BookOpen,
  RotateCcw,
  Crown,
  Lock,
  ShieldAlert,
  Play,
} from "lucide-react";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/providers/AuthProvider";
import { getEntitlementFlags, FREE_MAX_RULES, PASS_PRICE_INR } from "@/lib/entitlements";
import { useFocusTimer, formatTimerMMSS } from "@/hooks/useFocusTimer";
import FocusTimerCard from "./FocusTimerCard";
import UpgradeModal from "./UpgradeModal";
import ResetScreen from "./ResetScreen";
import type {
  DayEntry,
  GoalItem,
  HabitItem,
  RoutineBlock,
  StudySession,
  TrackerData,
} from "@/types/tracker";
import {
  createId,
  getDefaultTrackerData,
  loadTrackerData,
  localDateString,
  offsetLocalDate,
  parseLocalDate,
  saveTrackerData,
} from "@/services/tracker.service";
const WeeklyCompletionChart = dynamic(
  () => import("./ProgressCharts").then((m) => m.WeeklyCompletionChart),
  { ssr: false, loading: () => <div className="h-[190px] animate-pulse rounded-xl bg-[#17263a]" /> },
);
const StudyHoursTrendChart = dynamic(
  () => import("./ProgressCharts").then((m) => m.StudyHoursTrendChart),
  { ssr: false, loading: () => <div className="h-[200px] animate-pulse rounded-xl bg-[#17263a]" /> },
);
const SubjectHoursChart = dynamic(
  () => import("./ProgressCharts").then((m) => m.SubjectHoursChart),
  { ssr: false, loading: () => <div className="h-[200px] animate-pulse rounded-xl bg-[#17263a]" /> },
);

type TabKey = "today" | "routine" | "progress" | "goals" | "settings";

const HABIT_CATEGORIES = ["Study", "Habit", "Health", "Focus", "Personal", "Career", "Custom"];

function emptyDay(): DayEntry {
  return { completedHabits: {}, priorities: [], note: "" };
}

function parseDurationMinutes(duration: string): number {
  const lower = duration.toLowerCase();
  const hours = lower.match(/(\d+(?:\.\d+)?)\s*(?:hrs?|hours?)\b/);
  const minutes = lower.match(/(\d+(?:\.\d+)?)\s*(?:mins?|minutes?)\b/);
  if (hours || minutes) {
    return Math.round(
      (Number(hours?.[1]) || 0) * 60 + (Number(minutes?.[1]) || 0),
    );
  }

  const num = parseFloat(lower);
  if (!Number.isFinite(num) || num <= 0) return 0;
  if (lower.includes("hr") || lower.includes("hour")) return Math.round(num * 60);
  return Math.round(num);
}

function formatDuration(hours: number, minutes: number): string {
  if (hours > 0 && minutes > 0) return `${hours} hr ${minutes} min`;
  if (hours > 0) return `${hours} hr`;
  if (minutes > 0) return `${minutes} min`;
  return "";
}

export default function TrackerApp() {
  const { user } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<TabKey>("today");
  const [data, setData] = useState<TrackerData>(getDefaultTrackerData);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusTimerRef = useRef<HTMLDivElement | null>(null);
  const loadingData = Boolean(user && loadedUserId !== user.uid);

  // Today / form states
  const [newPriority, setNewPriority] = useState("");
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [habitName, setHabitName] = useState("");
  const [habitCategory, setHabitCategory] = useState("Habit");
  const [habitHours, setHabitHours] = useState(0);
  const [habitMinutes, setHabitMinutes] = useState(30);

  // Study logger state
  const [studySubject, setStudySubject] = useState("");
  const [studyMinutes, setStudyMinutes] = useState("60");
  const [studyNotes, setStudyNotes] = useState("");

  // Routine form state
  const [routineTime, setRoutineTime] = useState("");
  const [routineTitle, setRoutineTitle] = useState("");
  const [routineDesc, setRoutineDesc] = useState("");
  const [routineTag, setRoutineTag] = useState("Study");

  // Goal form state
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState("Study");
  const [goalTarget, setGoalTarget] = useState("100");
  const [goalUnit, setGoalUnit] = useState("hrs");

  // Settings local toast
  const [settingsSavedMsg, setSettingsSavedMsg] = useState("");

  // Upgrade modal state
  const [upgradeModal, setUpgradeModal] = useState<{ open: boolean; reason?: string }>({
    open: false,
  });

  // Pending Strict Mode reset info
  const [resetInfo, setResetInfo] = useState<{
    previousAttemptNumber: number;
    reachedDay: number;
    missedRuleTitle: string;
  } | null>(null);

  const todayKey = localDateString();
  const entitlements = useMemo(() => getEntitlementFlags(data.entitlement), [data.entitlement]);

  const timer = useFocusTimer({
    initialTimer: data.config.activeTimer,
    onPersistTimer: (nextTimer) => {
      setData((prev) => ({
        ...prev,
        config: { ...prev.config, activeTimer: nextTimer },
      }));
    },
    onComplete: ({ ruleId, subject, minutes }) => {
      const session: StudySession = {
        id: createId("s"),
        date: todayKey,
        ruleId,
        subject,
        minutes,
        timestamp: Date.now(),
      };
      setData((prev) => {
        const curDay = prev.days[todayKey] ?? emptyDay();
        const nextDay = ruleId
          ? {
            ...curDay,
            completedHabits: { ...curDay.completedHabits, [ruleId]: true },
          }
          : curDay;
        const next: TrackerData = {
          ...prev,
          studySessions: [session, ...prev.studySessions],
          days: { ...prev.days, [todayKey]: nextDay },
        };
        if (user) {
          void saveTrackerData(user.uid, next).catch(() => undefined);
        }
        return next;
      });
    },
  });

  // Load from Firestore on mount
  useEffect(() => {
    if (!user) return;
    const uid = user.uid;
    let active = true;

    async function loadData() {
      try {
        const loaded = await loadTrackerData(uid);
        if (active) setData(loaded);
      } catch (error) {
        if (active) {
          console.error("Failed to load tracker:", error);
          setData(getDefaultTrackerData());
        }
      } finally {
        if (active) setLoadedUserId(uid);
      }
    }

    void loadData();

    return () => {
      active = false;
    };
  }, [user]);

  // Debounced Firestore save helper
  function persist(next: TrackerData) {
    setData(next);
    if (!user) return;
    setSyncState("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        await saveTrackerData(user.uid, next);
        setSyncState("saved");
      } catch (err) {
        console.error("Failed to save tracker:", err);
        setSyncState("error");
      }
    }, 500);
  }

  function updateTodayDay(updater: (current: DayEntry) => DayEntry) {
    const current = data.days[todayKey] ?? emptyDay();
    persist({
      ...data,
      days: {
        ...data.days,
        [todayKey]: updater(current),
      },
    });
  }

  const todayEntry = data.days[todayKey] ?? emptyDay();

  // Derived metrics
  const stats = useMemo(() => {
    const duration = Math.max(7, Math.min(365, data.config.durationDays || 90));
    const start = data.config.startDate || todayKey;
    const diff = Math.floor(
      (parseLocalDate(todayKey).getTime() - parseLocalDate(start).getTime()) / 86400000,
    );
    const elapsed = Math.max(0, Math.min(duration, diff + 1));
    const remaining = Math.max(0, duration - elapsed);
    const elapsedPct = Math.round((elapsed / duration) * 100);

    const totalHabits = data.habits.length;
    const doneToday = data.habits.filter((h) => todayEntry.completedHabits[h.id]).length;
    const todayPct = totalHabits > 0 ? Math.round((doneToday / totalHabits) * 100) : 0;

    let activeDays = 0;
    for (let i = 0; i < duration; i++) {
      const k = offsetLocalDate(start, i);
      const d = data.days[k];
      const hasHabit = d && Object.values(d.completedHabits || {}).some(Boolean);
      const hasStudy = data.studySessions.some((s) => s.date === k);
      if (hasHabit || hasStudy) activeDays++;
    }

    // An unfinished today should not erase the streak from completed days.
    // Today is included only after it has habit or study activity.
    const todayHasActivity = Boolean(
      Object.values(todayEntry.completedHabits || {}).some(Boolean) ||
      data.studySessions.some((s) => s.date === todayKey),
    );
    let streak = 0;
    const streakStartOffset = todayHasActivity ? 0 : 1;
    for (let i = streakStartOffset; i < duration; i++) {
      const k = offsetLocalDate(todayKey, -i);
      const d = data.days[k];
      const hasHabit = d && Object.values(d.completedHabits || {}).some(Boolean);
      const hasStudy = data.studySessions.some((s) => s.date === k);
      if (hasHabit || hasStudy) streak++;
      else break;
    }

    // Study hours last 7 days
    const last7Keys = new Set<string>();
    for (let i = 0; i < 7; i++) last7Keys.add(offsetLocalDate(todayKey, -i));
    const weekStudyMinutes = data.studySessions
      .filter((s) => last7Keys.has(s.date))
      .reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
    const weekStudyHours = weekStudyMinutes / 60;

    // Focus hours today
    const todayFocusMinutes = data.studySessions
      .filter((s) => s.date === todayKey)
      .reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
    const todayFocusHours = todayFocusMinutes / 60;

    // Goals average progress
    const avgGoalPct =
      data.goals.length > 0
        ? Math.round(
          data.goals.reduce((sum, g) => {
            const t = Math.max(1, Number(g.target) || 1);
            return sum + Math.min(100, (Number(g.current || 0) / t) * 100);
          }, 0) / data.goals.length,
        )
        : 0;

    const endDateFormatted = parseLocalDate(offsetLocalDate(start, duration - 1)).toLocaleDateString(
      "en-IN",
      { day: "numeric", month: "short", year: "numeric" },
    );

    return {
      duration,
      start,
      elapsed,
      remaining,
      elapsedPct,
      totalHabits,
      doneToday,
      todayPct,
      activeDays,
      streak,
      weekStudyHours,
      todayFocusHours,
      avgGoalPct,
      endDateFormatted,
    };
  }, [data, todayEntry, todayKey]);

  // Charts data
  const weekBarData = useMemo(() => {
    const total = Math.max(1, data.habits.length);
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const k = offsetLocalDate(todayKey, -i);
      const d = data.days[k];
      const done = d ? data.habits.filter((h) => d.completedHabits[h.id]).length : 0;
      const pct = data.habits.length > 0 ? Math.round((done / total) * 100) : 0;
      const label = parseLocalDate(k).toLocaleDateString("en-IN", { weekday: "short" });
      out.push({ day: label, pct, done, total: data.habits.length });
    }
    return out;
  }, [data.days, data.habits, todayKey]);

  const studyTrendData = useMemo(() => {
    const out = [];
    for (let i = 13; i >= 0; i--) {
      const k = offsetLocalDate(todayKey, -i);
      const mins = data.studySessions
        .filter((s) => s.date === k)
        .reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);
      const label = parseLocalDate(k).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      });
      // Keep 2 decimal places so short sessions (even 1 min) stay > 0
      out.push({ day: label, hours: Number((mins / 60).toFixed(2)), minutes: mins });
    }
    return out;
  }, [data.studySessions, todayKey]);

  const subjectData = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of data.studySessions) {
      const key = s.subject?.trim() || "General";
      map.set(key, (map.get(key) ?? 0) + (Number(s.minutes) || 0));
    }
    return Array.from(map.entries())
      .map(([subject, mins]) => ({
        subject,
        // Changed from .toFixed(1) to .toFixed(2) so 1-2 min sessions show a bar instead of 0
        hours: Number((mins / 60).toFixed(2)),
        minutes: mins,
      }))
      .filter((item) => item.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, 7);
  }, [data.studySessions]);
  // Handlers
  function toggleHabit(id: string) {
    updateTodayDay((d) => ({
      ...d,
      completedHabits: {
        ...d.completedHabits,
        [id]: !d.completedHabits[id],
      },
    }));
  }

  function handleHabitClick(h: HabitItem) {
    const done = Boolean(todayEntry.completedHabits[h.id]);
    const mins = parseDurationMinutes(h.duration);

    // If not done and has a positive duration, start the live Focus Timer instead of checking off immediately
    if (!done && mins > 0) {
      // If this exact habit is already running, do nothing (handled by Stop button)
      if (timer.isRunning && timer.activeTimer?.ruleId === h.id) return;
      timer.startTimer({
        durationMinutes: mins,
        subject: h.name,
        ruleId: h.id,
        mode: "countdown",
      });
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setTimeout(() => {
          focusTimerRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }, 80);
      }
      return;
    }

    // Otherwise (already done OR no duration like "Daily"), toggle normally
    toggleHabit(h.id);
  }

  function addHabit() {
    const name = habitName.trim();
    if (!name) return;
    const duration = formatDuration(habitHours, habitMinutes);
    if (!entitlements.canAddUnlimitedRules && data.habits.length >= FREE_MAX_RULES) {
      setUpgradeModal({
        open: true,
        reason: `Free plan includes up to ${FREE_MAX_RULES} daily rules. Upgrade to unlock unlimited rules.`,
      });
      return;
    }
    const item: HabitItem = {
      id: createId("h"),
      name,
      category: habitCategory.trim() || "Habit",
      duration: duration || "Daily",
      isNonNegotiable: true,
    };
    persist({ ...data, habits: [...data.habits, item] });
    setHabitName("");
    setHabitHours(0);
    setHabitMinutes(30);
    setShowAddHabit(false);
  }

  function deleteHabit(id: string) {
    persist({ ...data, habits: data.habits.filter((h) => h.id !== id) });
  }

  function addPriority() {
    const text = newPriority.trim();
    if (!text) return;
    if (todayEntry.priorities.length >= 3) return;
    updateTodayDay((d) => ({
      ...d,
      priorities: [...d.priorities, { id: createId("p"), text, done: false }],
    }));
    setNewPriority("");
  }

  function togglePriority(id: string) {
    updateTodayDay((d) => ({
      ...d,
      priorities: d.priorities.map((p) => (p.id === id ? { ...p, done: !p.done } : p)),
    }));
  }

  function deletePriority(id: string) {
    updateTodayDay((d) => ({
      ...d,
      priorities: d.priorities.filter((p) => p.id !== id),
    }));
  }

  function logStudySession() {
    const mins = Math.max(1, Number(studyMinutes) || 0);
    if (!mins) return;
    const session: StudySession = {
      id: createId("s"),
      date: todayKey,
      subject: studySubject.trim() || "General Study",
      minutes: mins,
      notes: studyNotes.trim() || undefined,
    };
    persist({
      ...data,
      studySessions: [session, ...data.studySessions],
    });
    setStudySubject("");
    setStudyMinutes("60");
    setStudyNotes("");
  }

  function deleteStudySession(id: string) {
    persist({
      ...data,
      studySessions: data.studySessions.filter((s) => s.id !== id),
    });
  }

  function addRoutineBlock() {
    if (!routineTitle.trim()) return;
    const block: RoutineBlock = {
      id: createId("r"),
      time: routineTime.trim() || "Anytime",
      title: routineTitle.trim(),
      description: routineDesc.trim() || "",
      tag: routineTag.trim() || "Block",
    };
    persist({ ...data, routine: [...data.routine, block] });
    setRoutineTime("");
    setRoutineTitle("");
    setRoutineDesc("");
  }

  function deleteRoutineBlock(id: string) {
    persist({ ...data, routine: data.routine.filter((r) => r.id !== id) });
  }

  function addGoal() {
    if (!goalTitle.trim()) return;
    const target = Math.max(1, Number(goalTarget) || 1);
    const g: GoalItem = {
      id: createId("g"),
      title: goalTitle.trim(),
      category: goalCategory.trim() || "Goal",
      current: 0,
      target,
      unit: goalUnit.trim() || "units",
    };
    persist({ ...data, goals: [...data.goals, g] });
    setGoalTitle("");
    setGoalTarget("100");
  }

  function updateGoalCurrent(id: string, value: number) {
    persist({
      ...data,
      goals: data.goals.map((g) => (g.id === id ? { ...g, current: Math.max(0, value) } : g)),
    });
  }

  function deleteGoal(id: string) {
    persist({ ...data, goals: data.goals.filter((g) => g.id !== id) });
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `learningorbit-tracker-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as TrackerData;
        if (!parsed.config || !Array.isArray(parsed.habits)) {
          throw new Error("Invalid format");
        }
        persist(parsed);
        setSettingsSavedMsg("Backup imported and synced to Firebase.");
      } catch {
        setSettingsSavedMsg("Invalid backup JSON file.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function handleResetToday() {
    const nextDays = { ...data.days };
    delete nextDays[todayKey];
    persist({ ...data, days: nextDays });
  }

  async function handleSignOut() {
    await signOut(auth);
    router.replace("/");
  }

  if (loadingData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080e19] text-[#edf4ff]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#42d6a0] border-t-transparent" />
          <p className="text-sm text-[#91a2ba]">Syncing your tracker from Firebase…</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen pb-28 text-[#edf4ff]"
      style={{
        background:
          "radial-gradient(ellipse at 80% -10%, #1b3150 0%, transparent 38%), #080e19",
      }}
    >
      <div className="mx-auto max-w-[1100px] px-4 pt-5 pb-8">
        {/* Header */}
        <header className="mb-5 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 no-underline">
            <Image
              src="/web-app-manifest-512x512.png"
              alt="LearningOrbit logo"
              width={40}
              height={40}
              priority
              className="h-10 w-10 rounded-[14px] object-cover shadow-[0_8px_25px_rgba(49,200,155,0.25)]"
            />
            <div>
              <div className="text-[17px] font-bold tracking-tight text-[#edf4ff]">
                {data.config.title || "LearningOrbit"}
              </div>
              <div className="text-[12px] text-[#91a2ba]">
                {data.config.subtitle || "Habit, Goal & Study Command Center"}
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                setUpgradeModal({
                  open: true,
                  reason: entitlements.isPass
                    ? undefined
                    : `Free plan: max ${FREE_MAX_RULES} daily rules. Upgrade once for ₹${PASS_PRICE_INR}.`,
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11px] font-bold transition ${entitlements.isPass
                ? "border-[#245b4d] bg-[#163a34] text-[#42d6a0]"
                : "border-[#f3bd68]/40 bg-[#f3bd68]/10 text-[#f3bd68] hover:bg-[#f3bd68]/20"
                }`}
            >
              <Crown className="h-3.5 w-3.5" />
              {/* <span>{entitlements.isPass ? "90D Pass" : `Free · ₹${PASS_PRICE_INR}`}</span> */}
            </button>
            <div
              title="Firebase Cloud Sync Status"
              className="hidden items-center gap-1.5 rounded-xl border border-[#26364d] bg-[#101a29] px-3 py-2 text-[11px] text-[#b5c9d2] sm:flex"
            >
              {syncState === "error" ? (
                <>
                  <CloudOff className="h-3.5 w-3.5 text-[#ff7e83]" />
                  <span>Sync error</span>
                </>
              ) : (
                <>
                  <Cloud className="h-3.5 w-3.5 text-[#42d6a0]" />
                  <span>
                    {syncState === "saving"
                      ? "Saving…"
                      : syncState === "saved"
                        ? "Synced"
                        : "Cloud ready"}
                  </span>
                </>
              )}
            </div>
            {/* <button
              onClick={() => setTab("today")}
              title="Go to Today"
              className="rounded-xl border border-[#26364d] bg-[#101a29] p-2.5 text-[#c7d5e8] transition hover:border-[#42d6a0]/50"
            >
              <Home className="h-4 w-4" />
            </button> */}
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="rounded-xl border border-[#26364d] bg-[#101a29] p-2.5 text-[#c7d5e8] transition hover:border-[#ff7e83]/50"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Hero Challenge Card */}
        {tab === "today" && (
          <section
            className="relative overflow-hidden rounded-[24px] border border-[#31524f] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.35)] sm:p-6"
            style={{
              background: "linear-gradient(120deg, #173a3a, #15243a 65%, #1b2940)",
            }}
          >
            <div className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full border border-white/10 shadow-[0_0_0_25px_rgba(255,255,255,0.03),0_0_0_50px_rgba(255,255,255,0.02)]" />
            <div className="relative z-10 flex items-end justify-between gap-4">
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-extrabold tracking-[1.6px] text-[#a5e8d3] uppercase">
                    {data.config.heroEyebrow}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${data.config.mode === "strict"
                      ? "border-[#ff7e83]/50 bg-[#43252c]/70 text-[#ffc2c6]"
                      : "border-[#42d6a0]/40 bg-[#163a34]/80 text-[#a5e8d3]"
                      }`}
                  >
                    {data.config.mode === "strict" ? (
                      <ShieldAlert className="h-3 w-3" />
                    ) : null}
                    {data.config.mode === "strict" ? "Hard Mode" : "Builder Mode"}
                  </span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#d7e7fa]">
                    Attempt #{data.config.attemptNumber || 1}
                  </span>
                </div>
                <h2 className="mt-2 mb-1.5 text-[clamp(24px,4.5vw,34px)] leading-tight font-bold tracking-tight text-white">
                  {data.config.heroHeading}
                </h2>
                <p className="text-sm text-[#bdd0d9]">{data.config.heroDescription}</p>
              </div>
              <div className="min-w-[84px] text-right">
                <div className="text-[32px] leading-none font-bold text-white">
                  {String(Math.max(1, stats.elapsed)).padStart(2, "0")}
                </div>
                <div className="mt-1 text-[10px] font-semibold tracking-wider text-[#b5c9d2]">
                  DAY OF {stats.duration}
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-5 h-2 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${stats.elapsedPct}%`,
                  background: "linear-gradient(90deg, #45d7a1, #a1f0c8)",
                }}
              />
            </div>
            <div className="relative z-10 mt-2 flex justify-between text-[11px] text-[#b7c9d4]">
              <span>{stats.elapsedPct}% of challenge elapsed</span>
              <span>Ends {stats.endDateFormatted}</span>
            </div>
          </section>
        )}

        {/* Top 4 Stat Cards */}
        <section className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
            <div className="text-[11px] text-[#91a2ba]">Today&apos;s completion</div>
            <div className="my-1 text-[24px] font-bold tracking-tight">{stats.todayPct}%</div>
            <div className="text-[11px] text-[#9eb0c5]">
              {stats.doneToday} of {stats.totalHabits} habits done
            </div>
          </div>
          <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
            <div className="text-[11px] text-[#91a2ba]">Current streak</div>
            <div className="my-1 flex items-center gap-1.5 text-[24px] font-bold tracking-tight">
              <span>{stats.streak}</span>
              <Flame className="h-5 w-5 text-[#f3bd68]" />
            </div>
            <div className="text-[11px] text-[#9eb0c5]">Consecutive active days</div>
          </div>
          <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
            <div className="text-[11px] text-[#91a2ba]">Focus hours</div>
            <div className="my-1 text-[24px] font-bold tracking-tight">
              {stats.todayFocusHours.toFixed(1)}h
            </div>
            <div className="text-[11px] text-[#9eb0c5]">Logged today</div>
          </div>
          <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
            <div className="text-[11px] text-[#91a2ba]">Goals progress</div>
            <div className="my-1 text-[24px] font-bold tracking-tight">{stats.avgGoalPct}%</div>
            <div className="text-[11px] text-[#9eb0c5]">{data.goals.length} active goals</div>
          </div>
        </section>

        {/* ============ TAB: TODAY ============ */}
        {tab === "today" && (
          <main className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Left: Daily Habits */}
            <div>
              <div className="mt-3 mb-2.5 flex items-center justify-between">
                <h3 className="text-[16px] font-bold">Daily habits & non-negotiables</h3>
                <button
                  onClick={() => setShowAddHabit((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#245b4d] bg-[#163a34] px-3 py-1 text-[11px] font-bold text-[#42d6a0] transition hover:bg-[#1c4b43]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add habit
                </button>
              </div>

              {showAddHabit && (
  <div className="mb-3 rounded-[20px] border border-[#26364d] bg-[#121f31] p-4">
    <div className="grid gap-2 sm:grid-cols-3">
      <input
        value={habitName}
        onChange={(e) => setHabitName(e.target.value)}
        placeholder="Habit name (e.g. Solve 20 MCQs)"
        className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm text-[#edf4ff] outline-none focus:border-[#42d6a0] sm:col-span-3"
      />
      <select
        value={habitCategory}
        onChange={(e) => setHabitCategory(e.target.value)}
        className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm text-[#edf4ff] outline-none focus:border-[#42d6a0]"
      >
        {HABIT_CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>

      <div className="flex items-center gap-2">
        <input
          type="number"
          min={0}
          max={12}
          step={1}
          value={habitHours}
          onChange={(e) =>
            setHabitHours(
              Math.min(12, Math.max(0, Math.floor(Number(e.target.value) || 0))),
            )
          }
          aria-label="Hours"
          placeholder="0"
          className="w-full min-w-0 rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm text-[#edf4ff] outline-none focus:border-[#42d6a0]"
        />
        <span className="shrink-0 text-xs font-medium text-[#91a2ba]">hr</span>

        <input
          type="number"
          min={0}
          max={59}
          step={1}
          value={habitMinutes}
          onChange={(e) =>
            setHabitMinutes(
              Math.min(59, Math.max(0, Math.floor(Number(e.target.value) || 0))),
            )
          }
          aria-label="Minutes"
          placeholder="0"
          className="w-full min-w-0 rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm text-[#edf4ff] outline-none focus:border-[#42d6a0]"
        />
        <span className="shrink-0 text-xs font-medium text-[#91a2ba]">min</span>
      </div>

      <button
        onClick={addHabit}
        className="rounded-xl bg-[#42d6a0] px-4 py-2 text-sm font-bold text-[#06251d]"
      >
        Save habit
      </button>
    </div>
  </div>
)}

              <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
                {data.habits.length === 0 ? (
                  <div className="py-8 text-center text-sm text-[#91a2ba]">
                    No habits yet. Click &ldquo;Add habit&rdquo; to create your first daily habit.
                  </div>
                ) : (
                  <div className="grid gap-2">
                    {data.habits.map((h) => {
                      const done = Boolean(todayEntry.completedHabits[h.id]);
                      const mins = parseDurationMinutes(h.duration);
                      const isThisRunning = timer.isRunning && timer.activeTimer?.ruleId === h.id;
                      return (
                        <div
                          key={h.id}
                          className={`group flex items-center gap-3 rounded-[13px] border p-3 transition ${done
                            ? "border-[#245849] bg-[#102a28]"
                            : "border-[#25354a] bg-[#121f31] hover:border-[#344b68]"
                            }`}
                        >
                          <button
                            onClick={() => handleHabitClick(h)}
                            aria-label={`Toggle ${h.name}`}
                            className={`grid h-5 w-5 flex-none place-items-center rounded-[7px] border transition ${done
                              ? "border-[#42d6a0] bg-[#42d6a0] text-[#06251d]"
                              : "border-[#60758e] bg-transparent"
                              }`}
                          >
                            {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </button>
                          <button
                            onClick={() => handleHabitClick(h)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div
                              className={`text-[13px] font-semibold ${done ? "text-[#91b9aa] line-through" : "text-[#edf4ff]"
                                }`}
                            >
                              {h.name}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#91a2ba]">{h.category}</div>
                          </button>
                          <span className="text-[11px] whitespace-nowrap text-[#a8bad0]">
                            {isThisRunning
                              ? formatTimerMMSS(timer.displaySeconds)
                              : !done && mins > 0
                                ? <>
                                  <Play className="h-3 w-3 text-[#42d6a0]" />{" "}
                                </>
                                : h.duration}
                          </span>
                          <button
                            onClick={() => deleteHabit(h.id)}
                            title="Delete habit"
                            className="rounded-lg p-1 text-[#60758e] opacity-60 transition hover:bg-[#43252c] hover:text-[#ffc2c6] hover:opacity-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>



            {/* Right: Top 3 Priorities + Quick Study Logger + Daily Notes */}
            <div className="space-y-4">
              <div ref={focusTimerRef}>
                <FocusTimerCard
                  habits={data.habits}
                  activeTimer={timer.activeTimer}
                  displaySeconds={timer.displaySeconds}
                  isRunning={timer.isRunning}
                  canUseCustomTimer={entitlements.canUseCustomTimer}
                  onStart={timer.startTimer}
                  onStop={timer.stopTimer}
                  onRequestUpgrade={() =>
                    setUpgradeModal({
                      open: true,
                      reason:
                        "Unlock custom timer durations, stopwatch mode & subject tags with the ₹149 90-Day Pass.",
                    })
                  }
                />
              </div>
              <div>
                <div className="mt-3 mb-2.5 flex items-center justify-between">
                  <h3 className="text-[16px] font-bold">Focus & priorities</h3>
                  <span className="text-[11px] text-[#91a2ba]">
                    {parseLocalDate(todayKey).toLocaleDateString("en-IN", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
                <div className="relative">
                  <div
                    className={`rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)] ${!entitlements.isPass ? "opacity-80" : ""
                      }`}
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-[14px] font-bold">Today&apos;s top 3</span>
                      <div className="flex items-center gap-1.5">
                        {!entitlements.isPass && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full border border-[#f3bd68]/40 bg-[#f3bd68]/10 px-2 py-0.5 text-[10px] font-bold text-[#f3bd68]"
                            title="Unlock with 90-Day Pass"
                          >
                            <Lock className="h-3 w-3" />
                            Pass
                          </span>
                        )}
                        <span className="rounded-full border border-[#245b4d] bg-[#163a34] px-2.5 py-0.5 text-[10px] font-extrabold text-[#42d6a0]">
                          {todayEntry.priorities.length} / 3
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-2">
                      {todayEntry.priorities.length === 0 ? (
                        <div className="py-3 text-center text-xs text-[#91a2ba]">
                          Add up to three priorities for today.
                        </div>
                      ) : (
                        todayEntry.priorities.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center gap-2.5 rounded-xl border border-[#25354a] bg-[#121f31] px-3 py-2.5"
                          >
                            <button
                              onClick={() => togglePriority(p.id)}
                              className={`grid h-5 w-5 flex-none place-items-center rounded-[7px] border ${p.done
                                  ? "border-[#42d6a0] bg-[#42d6a0] text-[#06251d]"
                                  : "border-[#60758e]"
                                }`}
                            >
                              {p.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                            </button>
                            <span
                              className={`flex-1 text-[13px] ${p.done ? "text-[#91b9aa] line-through" : "text-[#edf4ff]"
                                }`}
                            >
                              {p.text}
                            </span>
                            <button
                              onClick={() => deletePriority(p.id)}
                              className="rounded-lg p-1 text-[#91a2ba] hover:text-[#ff7e83]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="mt-3 flex gap-2">
                      <input
                        value={newPriority}
                        onChange={(e) => setNewPriority(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && addPriority()}
                        placeholder="Add one important task…"
                        className="flex-1 rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm text-[#edf4ff] outline-none focus:border-[#42d6a0]"
                      />
                      <button
                        onClick={addPriority}
                        disabled={todayEntry.priorities.length >= 3}
                        className="rounded-xl border border-[#344963] bg-[#1c3046] px-3.5 py-2 text-xs font-bold text-[#d7e7fa] disabled:opacity-40"
                      >
                        Add
                      </button>
                    </div>

                    <div className="mt-4">
                      <label className="mb-1.5 block text-[11px] text-[#91a2ba]">
                        Daily notes / reflection
                      </label>
                      <textarea
                        rows={3}
                        value={todayEntry.note}
                        onChange={(e) =>
                          updateTodayDay((d) => ({ ...d, note: e.target.value }))
                        }
                        placeholder="What moved forward today? Any blockers?"
                        className="w-full rounded-xl border border-[#30425a] bg-[#0c1625] p-3 text-sm text-[#edf4ff] outline-none focus:border-[#42d6a0]"
                      />
                    </div>
                  </div>

                  {!entitlements.isPass && (
                    <button
                      type="button"
                      aria-label="Unlock Focus & priorities with 90-Day Pass"
                      onClick={() =>
                        setUpgradeModal({
                          open: true,
                          reason:
                            "Unlock Today's Top 3 priorities and daily reflection notes with the ₹149 90-Day Pass.",
                        })
                      }
                      className="absolute inset-0 z-10 cursor-pointer rounded-[20px] bg-transparent"
                    />
                  )}
                </div>
              </div>



              {/* Quick Study Session Logger */}
              {/* <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[#77a9ff]" />
                    <span className="text-[14px] font-bold">Log study session</span>
                  </div>
                  <span className="rounded-full border border-[#2b4c7e] bg-[#162742] px-2.5 py-0.5 text-[10px] font-bold text-[#77a9ff]">
                    Powers graphs
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-[1fr_92px]">
                  <input
                    value={studySubject}
                    onChange={(e) => setStudySubject(e.target.value)}
                    placeholder="Subject / topic"
                    className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm text-[#edf4ff] outline-none focus:border-[#42d6a0]"
                  />
                  <input
                    type="number"
                    min={1}
                    value={studyMinutes}
                    onChange={(e) => setStudyMinutes(e.target.value)}
                    placeholder="Min"
                    className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm text-[#edf4ff] outline-none focus:border-[#42d6a0]"
                  />
                </div>
                <input
                  value={studyNotes}
                  onChange={(e) => setStudyNotes(e.target.value)}
                  placeholder="Optional note…"
                  className="mt-2 w-full rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm text-[#edf4ff] outline-none focus:border-[#42d6a0]"
                />
                <button
                  onClick={logStudySession}
                  className="mt-2.5 w-full rounded-xl bg-[#42d6a0] px-4 py-2 text-xs font-extrabold text-[#06251d]"
                >
                  ＋ Log study minutes
                </button>
              </div> */}
            </div>
          </main>
        )}

        {/* ============ TAB: ROUTINE ============ */}
        {tab === "routine" && (
          <main className="space-y-4">
            <div className="mt-3 flex items-center justify-between">
              <h3 className="text-[16px] font-bold">Your daily routine</h3>
              <span className="text-[11px] text-[#91a2ba]">Fully editable time blocks</span>
            </div>

            <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
              <div className="mb-4 grid gap-2 sm:grid-cols-[120px_1fr_1fr_100px_auto]">
                <input
                  value={routineTime}
                  onChange={(e) => setRoutineTime(e.target.value)}
                  placeholder="8:00 AM"
                  className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                />
                <input
                  value={routineTitle}
                  onChange={(e) => setRoutineTitle(e.target.value)}
                  placeholder="Block title"
                  className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                />
                <input
                  value={routineDesc}
                  onChange={(e) => setRoutineDesc(e.target.value)}
                  placeholder="Short description"
                  className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                />
                <input
                  value={routineTag}
                  onChange={(e) => setRoutineTag(e.target.value)}
                  placeholder="Tag"
                  className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                />
                <button
                  onClick={addRoutineBlock}
                  className="rounded-xl bg-[#42d6a0] px-4 py-2 text-xs font-extrabold text-[#06251d]"
                >
                  Add
                </button>
              </div>

              {data.routine.length === 0 ? (
                <div className="py-8 text-center text-sm text-[#91a2ba]">
                  No routine blocks yet. Add your first time block above.
                </div>
              ) : (
                <div className="divide-y divide-[#26364d]">
                  {data.routine.map((r) => (
                    <div
                      key={r.id}
                      className="grid grid-cols-[78px_1fr_auto] items-center gap-3 py-3"
                    >
                      <div className="text-[11px] font-extrabold text-[#42d6a0]">{r.time}</div>
                      <div>
                        <div className="text-[13px] font-bold">{r.title}</div>
                        {r.description && (
                          <div className="mt-0.5 text-[11px] text-[#91a2ba]">{r.description}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#1a2a40] px-2.5 py-1 text-[10px] text-[#a8bbd2]">
                          {r.tag}
                        </span>
                        <button
                          onClick={() => deleteRoutineBlock(r.id)}
                          className="rounded-lg p-1 text-[#60758e] hover:bg-[#43252c] hover:text-[#ffc2c6]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </main>
        )}

        {/* ============ TAB: PROGRESS & GRAPHS ============ */}
        {tab === "progress" && (
          <main className="space-y-4">
            <div className="mt-3 flex items-center justify-between">
              <h3 className="text-[16px] font-bold">{stats.duration}-day progress & analytics</h3>
              <span className="text-[11px] text-[#91a2ba]">Consistency beats intensity</span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Completion Ring */}
              <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[14px] font-bold">Challenge completion</span>
                  <span className="rounded-full border border-[#245b4d] bg-[#163a34] px-2.5 py-0.5 text-[10px] font-bold text-[#42d6a0]">
                    {stats.elapsedPct}%
                  </span>
                </div>
                <div className="flex items-center gap-5">
                  <div
                    className="relative grid h-28 w-28 flex-none place-items-center rounded-full"
                    style={{
                      background: `conic-gradient(#42d6a0 ${stats.elapsedPct * 3.6}deg, #25354b 0deg)`,
                    }}
                  >
                    <div className="absolute inset-2.5 rounded-full bg-[#111b2b]" />
                    <strong className="relative text-[22px]">{stats.elapsedPct}%</strong>
                  </div>
                  <div className="grid flex-1 gap-2.5 text-[12px] text-[#bdcce0]">
                    <div className="flex justify-between">
                      <span>Days elapsed</span>
                      <b className="text-white">
                        {stats.elapsed} / {stats.duration}
                      </b>
                    </div>
                    <div className="flex justify-between">
                      <span>Days with activity</span>
                      <b className="text-white">{stats.activeDays}</b>
                    </div>
                    <div className="flex justify-between">
                      <span>Days remaining</span>
                      <b className="text-white">{stats.remaining}</b>
                    </div>
                  </div>
                </div>
              </div>

              {/* 7-day bar chart */}
              <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[14px] font-bold">Weekly habit completion</span>
                  <span className="rounded-full border border-[#245b4d] bg-[#163a34] px-2.5 py-0.5 text-[10px] font-bold text-[#42d6a0]">
                    Last 7 days
                  </span>
                </div>
                <WeeklyCompletionChart data={weekBarData} />
              </div>
            </div>

            {/* Additional Graphs: 14-day study trend & subject breakdown */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[14px] font-bold">Focus hours trend</span>
                  <span className="rounded-full border border-[#2b4c7e] bg-[#162742] px-2.5 py-0.5 text-[10px] font-bold text-[#77a9ff]">
                    Last 14 days
                  </span>
                </div>
                <StudyHoursTrendChart data={studyTrendData} />
              </div>

              <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[14px] font-bold">Focus time by subject</span>
                  <span className="rounded-full border border-[#2b4c7e] bg-[#162742] px-2.5 py-0.5 text-[10px] font-bold text-[#77a9ff]">
                    All time
                  </span>
                </div>
                <SubjectHoursChart data={subjectData} />
              </div>
            </div>

            {/* Consistency Heatmap Grid */}
            <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[14px] font-bold">
                  {stats.duration}-day consistency map
                </span>
                <span className="text-[11px] text-[#91a2ba]">
                  Green = completed a habit or study session
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-10 md:grid-cols-15">
                {Array.from({ length: stats.duration }).map((_, i) => {
                  const k = offsetLocalDate(stats.start, i);
                  const d = data.days[k];
                  const doneCount = d
                    ? Object.values(d.completedHabits || {}).filter(Boolean).length
                    : 0;
                  const hasStudy = data.studySessions.some((s) => s.date === k);
                  const isActive = doneCount > 0 || hasStudy;
                  const isToday = k === todayKey;
                  const isFuture = parseLocalDate(k) > parseLocalDate(todayKey);
                  return (
                    <div
                      key={k}
                      title={`${k}: ${doneCount} habits${hasStudy ? " + study" : ""}`}
                      className={`grid aspect-square place-items-center rounded-lg border text-[10px] ${isActive
                        ? "border-[#3cae89] bg-[#1d7059] text-[#eafff7]"
                        : "border-[#293b53] bg-[#17263a] text-[#a8bad0]"
                        } ${isToday ? "ring-2 ring-[#f3bd68]" : ""} ${isFuture ? "opacity-35" : ""}`}
                    >
                      {i + 1}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Attempt Archive (Pass Tier) */}
            <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-bold">Attempt archive</span>
                  {!entitlements.canViewAttemptArchive && (
                    <Lock className="h-3.5 w-3.5 text-[#f3bd68]" />
                  )}
                </div>
                {entitlements.canViewAttemptArchive ? (
                  <span className="text-[11px] text-[#91a2ba]">
                    {data.attempts?.length || 0} past runs
                  </span>
                ) : (
                  <button
                    onClick={() =>
                      setUpgradeModal({
                        open: true,
                        reason: "Unlock your full Attempt Archive with the ₹149 90-Day Pass.",
                      })
                    }
                    className="rounded-full border border-[#f3bd68]/40 bg-[#f3bd68]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#f3bd68]"
                  >
                    Unlock Pass
                  </button>
                )}
              </div>
              {!entitlements.canViewAttemptArchive ? (
                <p className="text-xs text-[#91a2ba]">
                  Every past Strict Mode reset and completed 90-day run is saved privately here for
                  Pass members.
                </p>
              ) : (data.attempts?.length || 0) === 0 ? (
                <p className="text-xs text-[#91a2ba]">
                  No archived attempts yet. Stay consistent on your current run!
                </p>
              ) : (
                <div className="divide-y divide-[#26364d]">
                  {data.attempts.map((a) => (
                    <div key={a.id} className="flex items-center justify-between py-2.5 text-xs">
                      <div>
                        <span className="font-bold text-white">Attempt #{a.attemptNumber}</span>
                        <span className="ml-2 text-[#91a2ba]">
                          {a.startDate} → {a.endDate}
                        </span>
                        {a.missedRuleTitle && (
                          <div className="text-[11px] text-[#ff7e83]">
                            Missed: {a.missedRuleTitle}
                          </div>
                        )}
                      </div>
                      <span className="rounded-full bg-[#1a2a40] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#a5e8d3]">
                        Day {a.reachedDay} · {a.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Study Log */}
            <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[14px] font-bold">Recent study sessions</span>
                <span className="text-[11px] text-[#91a2ba]">
                  {data.studySessions.length} logged
                </span>
              </div>
              {data.studySessions.length === 0 ? (
                <div className="py-5 text-center text-xs text-[#91a2ba]">
                  No study sessions logged yet. Use the &ldquo;Log study session&rdquo; card on the
                  Today tab.
                </div>
              ) : (
                <div className="divide-y divide-[#26364d]">
                  {data.studySessions.slice(0, 10).map((s) => (
                    <div key={s.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <div className="text-[13px] font-semibold">{s.subject}</div>
                        <div className="text-[11px] text-[#91a2ba]">
                          {s.date}
                          {s.notes ? ` · ${s.notes}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-[#42d6a0]">
                          {(s.minutes / 60).toFixed(1)}h ({s.minutes}m)
                        </span>
                        <button
                          onClick={() => deleteStudySession(s.id)}
                          className="rounded-lg p-1 text-[#60758e] hover:bg-[#43252c] hover:text-[#ffc2c6]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </main>
        )}

        {/* ============ TAB: GOALS ============ */}
        {tab === "goals" && (
          <main className="space-y-4">
            <div className="mt-3 flex items-center justify-between">
              <h3 className="text-[16px] font-bold">Goals & milestones</h3>
              <span className="text-[11px] text-[#91a2ba]">Track measurable targets</span>
            </div>

            <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
              <div className="grid gap-2 sm:grid-cols-[1fr_110px_90px_90px_auto]">
                <input
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="New goal (e.g. Finish Calculus syllabus)"
                  className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                />
                <input
                  value={goalCategory}
                  onChange={(e) => setGoalCategory(e.target.value)}
                  placeholder="Category"
                  className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                />
                <input
                  type="number"
                  min={1}
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  placeholder="Target"
                  className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                />
                <input
                  value={goalUnit}
                  onChange={(e) => setGoalUnit(e.target.value)}
                  placeholder="Unit"
                  className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                />
                <button
                  onClick={addGoal}
                  className="rounded-xl bg-[#42d6a0] px-4 py-2 text-xs font-extrabold text-[#06251d]"
                >
                  Add goal
                </button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {data.goals.length === 0 ? (
                <div className="col-span-full rounded-[20px] border border-[#26364d] bg-[#121e30] py-10 text-center text-sm text-[#91a2ba]">
                  No goals yet. Add your first measurable goal above.
                </div>
              ) : (
                data.goals.map((g) => {
                  const pct = Math.min(100, Math.round((g.current / Math.max(1, g.target)) * 100));
                  return (
                    <div
                      key={g.id}
                      className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="rounded-full bg-[#1a2a40] px-2 py-0.5 text-[10px] font-semibold text-[#a8bbd2]">
                            {g.category}
                          </span>
                          <div className="mt-1.5 text-[15px] font-bold">{g.title}</div>
                        </div>
                        <button
                          onClick={() => deleteGoal(g.id)}
                          className="rounded-lg p-1 text-[#60758e] hover:bg-[#43252c] hover:text-[#ffc2c6]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-xs text-[#bdcce0]">
                        <span>
                          <b>{g.current}</b> / {g.target} {g.unit}
                        </span>
                        <span className="font-bold text-[#42d6a0]">{pct}%</span>
                      </div>

                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#26364d]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            background: "linear-gradient(90deg, #45d7a1, #a1f0c8)",
                          }}
                        />
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <button
                          onClick={() => updateGoalCurrent(g.id, g.current - 1)}
                          className="rounded-lg border border-[#344963] bg-[#1c3046] px-2.5 py-1 text-xs font-bold"
                        >
                          -1
                        </button>
                        <input
                          type="number"
                          min={0}
                          value={g.current}
                          onChange={(e) => updateGoalCurrent(g.id, Number(e.target.value) || 0)}
                          className="w-24 rounded-lg border border-[#30425a] bg-[#0c1625] px-2 py-1 text-center text-xs outline-none focus:border-[#42d6a0]"
                        />
                        <button
                          onClick={() => updateGoalCurrent(g.id, g.current + 1)}
                          className="rounded-lg bg-[#42d6a0] px-2.5 py-1 text-xs font-extrabold text-[#06251d]"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </main>
        )}

        {/* ============ TAB: SETTINGS ============ */}
        {tab === "settings" && (
          <main className="space-y-4">
            <div className="mt-3 flex items-center justify-between">
              <h3 className="text-[16px] font-bold">Settings & personalization</h3>
              <span className="text-[11px] text-[#91a2ba]">Synced with Firebase</span>
            </div>

            <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#91a2ba]">Workspace title</label>
                  <input
                    value={data.config.title}
                    onChange={(e) =>
                      persist({ ...data, config: { ...data.config, title: e.target.value } })
                    }
                    className="w-full rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#91a2ba]">Subtitle</label>
                  <input
                    value={data.config.subtitle}
                    onChange={(e) =>
                      persist({ ...data, config: { ...data.config, subtitle: e.target.value } })
                    }
                    className="w-full rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#91a2ba]">Hero heading</label>
                  <input
                    value={data.config.heroHeading}
                    onChange={(e) =>
                      persist({
                        ...data,
                        config: { ...data.config, heroHeading: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#91a2ba]">Start date</label>
                  <input
                    type="date"
                    value={data.config.startDate}
                    onChange={(e) =>
                      persist({ ...data, config: { ...data.config, startDate: e.target.value } })
                    }
                    className="w-full rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                  />
                </div>
                {/* <div>
                  <label className="mb-1 block text-xs text-[#91a2ba]">
                    Challenge duration (days)
                  </label>
                  <input
                    type="number"
                    min={7}
                    max={365}
                    value={data.config.durationDays}
                    onChange={(e) =>
                      persist({
                        ...data,
                        config: {
                          ...data.config,
                          durationDays: Math.max(7, Math.min(365, Number(e.target.value) || 90)),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                  />
                </div> */}
                <div>
                  <label className="mb-1 block text-xs text-[#91a2ba]">
                    Daily focus target (hours)
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={16}
                    step={0.5}
                    value={data.config.dailyStudyTargetHours}
                    onChange={(e) =>
                      persist({
                        ...data,
                        config: {
                          ...data.config,
                          dailyStudyTargetHours: Number(e.target.value) || 4,
                        },
                      })
                    }
                    className="w-full rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-2 text-sm outline-none focus:border-[#42d6a0]"
                  />
                </div>
              </div>
              {settingsSavedMsg && (
                <div className="mb-3 rounded-xl border border-[#245b4d] bg-[#163a34] px-3 py-2 text-xs text-[#a5e8d3]">
                  {settingsSavedMsg}
                </div>
              )}
              <p className="text-xs text-[#91a2ba]">
                All changes save automatically.
              </p>
            </div>

            <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
              <div className="mb-3 text-[14px] font-bold">Data backup & reset</div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleExport}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#344963] bg-[#1c3046] px-4 py-2 text-xs font-bold text-[#d7e7fa]"
                >
                  <Download className="h-3.5 w-3.5" /> Export JSON backup
                </button>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#344963] bg-[#1c3046] px-4 py-2 text-xs font-bold text-[#d7e7fa]">
                  <Upload className="h-3.5 w-3.5" /> Import JSON backup
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={handleImport}
                  />
                </label>
                <button
                  onClick={handleResetToday}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#703a43] bg-[#43252c] px-4 py-2 text-xs font-bold text-[#ffc2c6]"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset today&apos;s checklist
                </button>
              </div>
            </div>

            <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
              <div className="mb-2 text-[14px] font-bold">Need help?</div>
              <p className="mb-3 text-xs text-[#91a2ba]">
                Questions or need assistance with your tracker?
              </p>
              <Link
                href="/contact"
                className="inline-flex items-center rounded-xl border border-[#344963] bg-[#1c3046] px-4 py-2 text-xs font-bold text-[#d7e7fa] transition hover:bg-[#223652]"
              >
                Contact us
              </Link>
            </div>
          </main>
        )}
      </div>

      {/* Floating Bottom Navigation Bar */}
      <nav className="fixed right-0 bottom-0 left-0 z-20 flex justify-center border-t border-[#26364d] bg-[#0b1422]/90 px-3 py-2 backdrop-blur-lg">
        <div className="grid w-full max-w-[700px] grid-cols-5 gap-1">
          {[
            { key: "today" as TabKey, label: "Today", icon: Sun },
            { key: "routine" as TabKey, label: "Routine", icon: CalendarClock },
            { key: "progress" as TabKey, label: "Progress", icon: BarChart3 },
            { key: "goals" as TabKey, label: "Goals", icon: Target },
            { key: "settings" as TabKey, label: "Settings", icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => {
                  setTab(item.key);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${active
                  ? "bg-[#17332f] text-[#42d6a0]"
                  : "text-[#8193aa] hover:text-[#c7d5e8]"
                  }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Upgrade Modal (Free -> ₹149 90-Day Pass) */}
      <UpgradeModal
        open={upgradeModal.open}
        reason={upgradeModal.reason}
        onClose={() => setUpgradeModal({ open: false })}
      />

      {/* Strict Mode Reset Screen */}
      {resetInfo && (
        <ResetScreen
          previousAttemptNumber={resetInfo.previousAttemptNumber}
          reachedDay={resetInfo.reachedDay}
          missedRuleTitle={resetInfo.missedRuleTitle}
          nextAttemptNumber={resetInfo.previousAttemptNumber + 1}
          onStartNextAttempt={() => {
            setResetInfo(null);
            persist({
              ...data,
              config: {
                ...data.config,
                startDate: todayKey,
                attemptNumber: resetInfo.previousAttemptNumber + 1,
                lastCheckedDate: todayKey,
              },
            });
          }}
        />
      )}
    </div>
  );
}
