"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import {
  Timer,
  Play,
  Square,
  Clock,
  Sun,
  Moon,
  ChevronRight,
  Settings,
  Palette,
  AlertCircle,
  CheckCircle,
  Trash,
  Eye,
  Share,
} from "lucide-react";
import { formatTimerMMSS } from "@/hooks/useFocusTimer";
import type {
  HabitItem,
  StudySession,
  DayEntry,
  ActiveTimerState,
  TrackerData,
} from "@/types/tracker";
import { getEntitlementFlags } from "@/lib/entitlements";

type FocusAndStudyCardProps = {
  habits: HabitItem[];
  activeTimer: ActiveTimerState | null;
  displaySeconds: number;
  isRunning: boolean;
  entitlements: ReturnType<typeof getEntitlementFlags>;
  dailyStudyTargetHours: number;
  todayKey: string;
  onToggleHabit: (id: string) => void;
  onStartTimer: (params: {
    durationMinutes: number;
    subject: string;
    ruleId?: string;
    mode?: "countdown" | "stopwatch";
  }) => void;
  onStopTimer: (logIfStopwatch?: boolean) => void;
  onLogStudy: (subject: string, minutes: number, notes?: string) => void;
  deleteSession: (id: string) => void;
  lastLoggedSessions: StudySession[];
  onShareProof: () => void;
};

const PRESETS = [25, 45, 50];

function EmeraldProgressBar({ value, max }: { value: number; max: number }) {
  const pct = Math.min(100, (value / Math.max(max, 1)) * 100);
  return (
    <div className="h-1 bg-emerald-600 rounded-full overflow-hidden">
      <div
        className="h-full bg-emerald-400 transition-all duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function MiniLogEntry({ session, onDelete }: { session: StudySession; onDelete: (id: string) => void }) {
  const date = session.date ? new Date(session.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "?";
  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-[#26364d] bg-[#121e30] p-3 my-2"
      onMouseEnter={() => onDelete(session.id)}
    >
      <Sun className="h-4 w-4 text-[#42d6a0]" />
      <span className="text-sm text-[#c7d5e8]">{session.subject || "General"} • {session.minutes}min</span>
      <button
        onClick={() => onDelete(session.id)}
        className="rounded-full border border-[#4a354b] bg-[#1e1e2f] px-2 py-0.5 text-xs text-[#8b9dc3] hover:text-white"
        title="Delete"
      >
        ✕
      </button>
    </div>
  );
}

export default function FocusAndStudyCard({
  habits,
  activeTimer,
  displaySeconds,
  isRunning,
  entitlements,
  dailyStudyTargetHours,
  todayKey,
  onToggleHabit,
  onStartTimer,
  onStopTimer,
  onLogStudy,
  deleteSession,
  lastLoggedSessions,
  onShareProof,
}: FocusAndStudyCardProps) {
  const [timerMode, setTimerMode] = useState<"countdown" | "stopwatch" | "log">("countdown");
  const [customMinutes, setCustomMinutes] = useState("60");
  const [subject, setSubject] = useState("Deep Study");
  const [linkedRuleId, setLinkedRuleId] = useState("");
  const [logSubject, setLogSubject] = useState("");
  const [logMinutes, setLogMinutes] = useState("30");
  const [logNotes, setLogNotes] = useState("");
  const [showMiniLog, setShowMiniLog] = useState(false);
  const [miniLogFeedback, setMiniLogFeedback] = useState<{ shown: boolean; message: string } | null>(null);

  // Compute daily target hours
  const todaySessions = (activeTimer?.mode === "stopwatch"
    ? []
    : lastLoggedSessions).filter(
      (s) => s.date === todayKey,
    );
  const todayFocusMinutes = todaySessions.reduce(
    (sum, s) => sum + (Number(s.minutes) || 0),
    0,
  );
  // If timer is running, add current timer minutes
  const currentTimerMinutes = isRunning && activeTimer
    ? activeTimer.mode === "stopwatch"
      ? Math.max(0, Math.floor((Date.now() - activeTimer.startedAt) / 60000))
      : Math.max(0, Math.round((activeTimer.endTime - Date.now()) / 60000))
    : 0;
  const totalTodayMinutes = todayFocusMinutes + currentTimerMinutes;
  const totalTodayHours = totalTodayMinutes / 60;

  // Handle timer completion feedback
  useEffect(() => {
    if (miniLogFeedback?.shown && miniLogFeedback.message) {
      const timeout = setTimeout(() => setMiniLogFeedback(null), 3000);
      return () => clearTimeout(timeout);
    }
  }, [miniLogFeedback]);

  const startTimer = useCallback(() => {
    const mins = entitlements.canUseCustomTimer
      ? Math.max(1, Number(customMinutes) || PRESETS[0])
      : PRESETS[0] || 25;
    onStartTimer({
      durationMinutes: mins,
      subject: entitlements.canUseCustomTimer ? subject : "Focus Session",
      ruleId: linkedRuleId || undefined,
      mode: entitlements.canUseCustomTimer && timerMode === "stopwatch" ? "stopwatch" : "countdown",
    });
  }, [
    entitlements.canUseCustomTimer,
    customMinutes,
    subject,
    timerMode,
    linkedRuleId,
    onStartTimer,
  ]);

  const handleLogStudy = useCallback(() => {
    const mins = Math.max(1, Number(logMinutes) || 0);
    if (!mins) return;
    onLogStudy(logSubject.trim() || "General Study", mins, logNotes.trim() || undefined);
    setShowMiniLog(true);
    setMiniLogFeedback({
      shown: true,
      message: `✓ Logged ${mins}m to ${logSubject.trim() || "Study"} · Rule checked off`,
    });
    // Reset form
    setLogSubject("");
    setLogMinutes("30");
    setLogNotes("");
    // Hide after 3s
    const timeout = setTimeout(() => setShowMiniLog(false), 3000);
    return () => clearTimeout(timeout);
  }, [logSubject, logMinutes, logNotes, onLogStudy]);

  // Shared rule-linker: check completed habits on both timer and log completion
  useEffect(() => {
    // When timer starts, if a rule is linked, we can mark it completed after session
    // This is handled in the parent via onToggleHabit or onComplete from focus timer
  }, [linkedRuleId, habits]);

  // Check if any non-negotiable habit is linked and should be auto-completed
  const linkedHabit = habits.find((h) => h.id === linkedRuleId);

  function handleStart() {
    startTimer();
  }

  return (
    <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
      {/* Mode Switch Top Bar */}
      <div className="mb-3 flex items-center justify-between">
        <div className="flex gap-1.5">
          {/* Timer Mode Button */}
          <button
            onClick={() => setTimerMode("countdown")}
            className={`flex-1 rounded-xl border py-1.5 text-xs font-bold transition ${
              timerMode === "countdown"
                ? "border-[#42d6a0] bg-[#163a34] text-[#42d6a0]"
                : "border-[#25354a] bg-[#0c1625] text-[#a8bad0]"
            }`}
            title="Live Countdown Timer"
          >
            <Timer className="h-3.5 w-3.5" /> Timer
          </button>

          {/* Stopwatch Mode Button - gated */}
          {entitlements.canUseCustomTimer && (
            <button
              onClick={() => setTimerMode("stopwatch")}
              className={`flex-1 rounded-xl border py-1.5 text-xs font-bold transition ${
                timerMode === "stopwatch"
                  ? "border-[#42d6a0] bg-[#163a34] text-[#42d6a0]"
                  : "border-[#25354a] bg-[#0c1625] text-[#a8bad0]"
              }`}
              title="Stopwatch Mode"
            >
              <Clock className="h-3.5 w-3.5" /> Stopwatch
            </button>
          )}

          {/* Log Mode Button */}
          <button
            onClick={() => setTimerMode("log")}
            className={`flex-1 rounded-xl border py-1.5 text-xs font-bold transition ${
              timerMode === "log"
                ? "border-[#42d6a0] bg-[#163a34] text-[#42d6a0]"
                : "border-[#25354a] bg-[#0c1625] text-[#a8bad0]"
            }`}
            title="Manual Study Log"
          >
            <Square className="h-3.5 w-3.5" /> Log
          </button>
        </div>

        {/* Share Proof Button */}
        <button
          onClick={onShareProof}
          className="rounded-xl border border-[#25354a] bg-[#0c1625] px-3 py-1.5 text-xs font-bold text-[#8b9dc3] hover:text-[#42d6a0] transition"
          title="Share Day X/90 Proof"
        >
          <Share className="h-3.5 w-3.5" /> Share
        </button>
      </div>

      {/* Live Daily Target Bar */}
      <div className="mb-3 flex items-center gap-2">
        <div className="text-xs font-medium text-[#91a2ba]">Today</div>
        <EmeraldProgressBar value={totalTodayHours} max={dailyStudyTargetHours} />
        <span className="text-sm text-[#c7d5e8] / 1.2">
          {totalTodayHours.toFixed(1)}h / {dailyStudyTargetHours}h
        </span>
        <button
          onClick={() => {}}
          className="ml-2 text-[10px] font-semibold tracking-wider text-emerald-400 hover:underline"
          title="View graphs →"
        >
          View graphs
        </button>
      </div>

      {/* Content based on mode */}
      {timerMode === "countdown" && (
        <div className="mb-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-[#a5e8d3] uppercase">
              Live Focus Countdown
            </span>
            {activeTimer && activeTimer.mode === "countdown" && (
              <span
                className="rounded-full border border-[#245b4d] bg-[#163a34] px-2.5 py-0.5 text-[10px] font-bold text-[#42d6a0]"
              >
                Background-safe
              </span>
            )}
          </div>

          {isRunning && activeTimer && activeTimer.mode === "countdown" ? (
            <div className="text-center">
              <div className="text-[11px] font-semibold tracking-wider text-[#a5e8d3] uppercase">
                {activeTimer.subject} · Countdown
              </div>
              <div className="my-2 font-mono text-4xl font-black tracking-tight text-white">
                {formatTimerMMSS(displaySeconds)}
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => onStopTimer(false)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#703a43] bg-[#43252c] py-2 text-xs font-bold text-[#ffc2c6]"
                >
                  <Square className="h-3.5 w-3.5" /> Cancel
                </button>
                <button
                  onClick={() => onStopTimer(false)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#42d6a0] py-2 text-xs font-extrabold text-[#06251d] transition hover:bg-[#55e0ad]"
                >
                  <Play className="h-3.5 w-3.5" /> Finish
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    onClick={() => {
                      setCustomMinutes(String(p));
                      setTimerMode("countdown");
                    }}
                    className={`flex-1 rounded-xl border py-1.5 text-xs font-bold transition ${
                      Number(customMinutes) === p
                        ? "border-[#42d6a0] bg-[#163a34] text-[#42d6a0]"
                        : "border-[#25354a] bg-[#0c1625] text-[#a8bad0]"
                    }`}
                  >
                    {p}m
                  </button>
                ))}
                {entitlements.canUseCustomTimer && (
                  <button
                    onClick={() => setTimerMode("stopwatch")}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#25354a] bg-[#0c1625] px-2.5 py-1.5 text-[11px] font-bold text-[#a8bad0]"
                    title="Toggle stopwatch"
                  >
                    {entitlements.canUseCustomTimer ? "Timer" : "SW"}
                  </button>
                )}
              </div>

              {entitlements.canUseCustomTimer && (
                <div className="grid grid-cols-[1fr_80px] gap-2">
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Subject tag"
                    className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-1.5 text-xs text-[#edf4ff] outline-none focus:border-[#42d6a0]"
                  />
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                    className="rounded-xl border border-[#30425a] bg-[#0c1625] px-2.5 py-1.5 text-center text-xs text-[#edf4ff] outline-none focus:border-[#42d6a0]"
                  />
                </div>
              )}

              {habits.length > 0 && (
                <select
                  value={linkedRuleId}
                  onChange={(e) => setLinkedRuleId(e.target.value)}
                  className="w-full rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-1.5 text-xs text-[#bdcce0] outline-none focus:border-[#42d6a0]"
                >
                  <option value="">Link to a daily rule (optional)</option>
                  {habits.map((h) => (
                    <option key={h.id} value={h.id}>
                      Auto-complete: {h.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                onClick={handleStart}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#42d6a0] py-2 text-xs font-extrabold text-[#06251d] transition hover:bg-[#55e0ad]"
              >
                <Play className="h-3.5 w-3.5" />
                Start {`${Math.round(Number(customMinutes) || PRESETS[0])}m Focus`}
              </button>
            </div>
          )}
        </div>
      )}

      {timerMode === "stopwatch" && (
        <div className="mb-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wider text-[#a5e8d3] uppercase">
              Stopwatch
            </span>
            {activeTimer && activeTimer.mode === "stopwatch" && (
              <span
                className="rounded-full border border-[#245b4d] bg-[#163a34] px-2.5 py-0.5 text-[10px] font-bold text-[#42d6a0]"
              >
                Stopped
              </span>
            )}
          </div>

          {isRunning && activeTimer && activeTimer.mode === "stopwatch" ? (
            <div className="text-center">
              <div className="text-[11px] font-semibold tracking-wider text-[#a5e8d3] uppercase">
                {activeTimer.subject} · Stopwatch
              </div>
              <div className="my-2 font-mono text-4xl font-black tracking-tight text-white">
                {formatTimerMMSS(displaySeconds)}
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => onStopTimer(true)}
                  className="flex-1 rounded-xl bg-[#42d6a0] py-2 text-xs font-extrabold text-[#06251d]"
                >
                  Finish &amp; Log
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <button
                onClick={() => setTimerMode("countdown")}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#25354a] bg-[#0c1625] px-2.5 py-1.5 text-[11px] font-bold text-[#a8bad0]"
                title="Start countdown timer"
              >
                <Timer className="h-3.5 w-3.5" /> Countdown
              </button>

              <div className="grid grid-cols-[1fr_80px] gap-2">
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject tag"
                  className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-1.5 text-xs text-[#edf4ff] outline-none focus:border-[#42d6a0]"
                />
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  className="rounded-xl border border-[#30425a] bg-[#0c1625] px-2.5 py-1.5 text-center text-xs text-[#edf4ff] outline-none focus:border-[#42d6a0]"
                />
              </div>

              <button
                onClick={handleStart}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#42d6a0] py-2 text-xs font-extrabold text-[#06251d] transition hover:bg-[#55e0ad]"
              >
                <Play className="h-3.5 w-3.5" />
                Start Stopwatch
              </button>
            </div>
          )}
        </div>
      )}

      {timerMode === "log" && (
        <div className="space-y-3">
          <div>
            <label className="text-[11px] font-medium text-[#91a2ba] uppercase">Subject / topic</label>
            <input
              value={logSubject}
              onChange={(e) => setLogSubject(e.target.value)}
              placeholder="e.g. Deep Study, Math revision..."
              className="w-full rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-1.5 text-xs text-[#edf4ff] outline-none focus:border-[#42d6a0]"
            />
          </div>

          <div>
            <label className="text-[11px] font-medium text-[#91a2ba] uppercase">Minutes</label>
            <input
              type="number"
              min={1}
              max={480}
              value={logMinutes}
              onChange={(e) => setLogMinutes(e.target.value)}
              className="w-full rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-1.5 text-xs text-[#edf4ff] outline-none focus:border-[#42d6a0]"
            />
          </div>

          <div>
            <label className="text-[11px] font-medium text-[#91a2ba] uppercase">Note (optional)</label>
            <input
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              placeholder="e.g. Felt focused, covered chapter 3..."
              className="w-full rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-1.5 text-xs text-[#edf4ff] outline-none focus:border-[#42d6a0]"
            />
          </div>

          <button
            onClick={handleLogStudy}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#42d6a0] py-2 text-xs font-extrabold text-[#06251d] transition hover:bg-[#55e0ad]"
          >
            <Play className="h-3.5 w-3.5" /> Log Study Minutes
          </button>
        </div>
      )}

      {/* Mini-log: last 3 sessions logged today */}
      {lastLoggedSessions.length > 0 && (
        <div className="mt-3 p-3 rounded-xl border border-[#26364d] bg-[#163a34] text-[10px] font-semibold tracking-wider text-[#91a2ba] uppercase">
          <div className="flex items-center justify-between mb-1">
            <span>Last 3 sessions today</span>
            <button
              onClick={() => setShowMiniLog(true)}
              className="text-emerald-400 hover:underline"
              title="Log more"
            >
              + Log
            </button>
          </div>
          <div className="space-y-1 max-h-24 overflow-y-auto">
            {lastLoggedSessions.slice(0, 3).map((session) => (
              <MiniLogEntry
                key={session.id}
                session={session}
                onDelete={deleteSession}
              />
            ))}
          </div>
        </div>
      )}

      {/* Mini feedback banner */}
      {miniLogFeedback?.shown && (
        <div
          className="mt-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-emerald-400 text-[11px] animate-in fade-in-0 flex items-center gap-2"
        >
          <CheckCircle className="h-3.5 w-3.5" />
          <span>{miniLogFeedback.message}</span>
        </div>
      )}
    </div>
  );
}
