"use client";

import { useState } from "react";
import { Play, Square, Timer, Lock } from "lucide-react";
import type { ActiveTimerState, HabitItem } from "@/types/tracker";
import { formatTimerMMSS } from "@/hooks/useFocusTimer";

type FocusTimerCardProps = {
  habits: HabitItem[];
  activeTimer: ActiveTimerState | null;
  displaySeconds: number;
  isRunning: boolean;
  canUseCustomTimer: boolean;
  onStart: (params: {
    durationMinutes: number;
    subject: string;
    ruleId?: string;
    mode?: "countdown" | "stopwatch";
  }) => void;
  onStop: (logIfStopwatch?: boolean) => void;
  onRequestUpgrade: () => void;
};

const PRESETS = [25, 45, 50];

export default function FocusTimerCard({
  habits,
  activeTimer,
  displaySeconds,
  isRunning,
  canUseCustomTimer,
  onStart,
  onStop,
  onRequestUpgrade,
}: FocusTimerCardProps) {
  const [selectedPreset, setSelectedPreset] = useState(25);
  const [customMinutes, setCustomMinutes] = useState("60");
  const [subject, setSubject] = useState("Deep Study");
  const [linkedRuleId, setLinkedRuleId] = useState("");
  const [timerMode, setTimerMode] = useState<"countdown" | "stopwatch">("countdown");

  function handleStart() {
    const requestedMinutes = Number(customMinutes);
    const mins = canUseCustomTimer
      ? Math.min(240, Math.max(1, requestedMinutes || selectedPreset))
      : selectedPreset;
    onStart({
      durationMinutes: mins,
      subject: canUseCustomTimer ? subject : "Focus Session",
      ruleId: linkedRuleId || undefined,
      mode: canUseCustomTimer ? timerMode : "countdown",
    });
  }

  return (
    <div className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-[#42d6a0]" />
          <span className="text-[14px] font-bold">Live Focus Timer</span>
        </div>
        <span className="rounded-full border border-[#245b4d] bg-[#163a34] px-2.5 py-0.5 text-[10px] font-bold text-[#42d6a0]">
          Background-safe
        </span>
      </div>

      {isRunning && activeTimer ? (
        <div className="text-center">
          <div className="text-[11px] font-semibold tracking-wider text-[#a5e8d3] uppercase">
            {activeTimer.subject} · {activeTimer.mode === "stopwatch" ? "Stopwatch" : "Countdown"}
          </div>
          <div className="my-2 font-mono text-4xl font-black tracking-tight text-white">
            {formatTimerMMSS(displaySeconds)}
          </div>
          <div className="mt-3 flex gap-2">
            {activeTimer.mode === "stopwatch" ? (
              <button
                onClick={() => onStop(true)}
                className="flex-1 rounded-xl bg-[#42d6a0] py-2 text-xs font-extrabold text-[#06251d]"
              >
                Finish &amp; Log
              </button>
            ) : (
              <button
                onClick={() => onStop(false)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#703a43] bg-[#43252c] py-2 text-xs font-bold text-[#ffc2c6]"
              >
                <Square className="h-3.5 w-3.5" /> Cancel Timer
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => {
                  setSelectedPreset(p);
                  setCustomMinutes(String(p));
                }}
                className={`flex-1 rounded-xl border py-1.5 text-xs font-bold transition ${
                  selectedPreset === p
                    ? "border-[#42d6a0] bg-[#163a34] text-[#42d6a0]"
                    : "border-[#25354a] bg-[#0c1625] text-[#a8bad0]"
                }`}
              >
                {p}m
              </button>
            ))}
            <button
              onClick={() => {
                if (!canUseCustomTimer) {
                  onRequestUpgrade();
                  return;
                }
                setTimerMode((m) => (m === "countdown" ? "stopwatch" : "countdown"));
              }}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#25354a] bg-[#0c1625] px-2.5 py-1.5 text-[11px] font-bold text-[#a8bad0]"
              title={canUseCustomTimer ? "Toggle stopwatch" : "Unlock with 90-Day Pass"}
            >
              {!canUseCustomTimer && <Lock className="h-3 w-3 text-[#f3bd68]" />}
              {timerMode === "stopwatch" && canUseCustomTimer ? "Timer" : "SW"}
            </button>
          </div>

          {canUseCustomTimer && (
            <div className="grid grid-cols-[1fr_80px] gap-2">
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject tag"
                className="rounded-xl border border-[#30425a] bg-[#0c1625] px-3 py-1.5 text-xs text-[#edf4ff] outline-none focus:border-[#42d6a0]"
              />
              {timerMode === "countdown" && (
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={customMinutes}
                  onChange={(e) => {
                    const value = e.target.value;
                    const minutes = Number(value);
                    setCustomMinutes(
                      value === "" || !Number.isFinite(minutes)
                        ? value
                        : String(Math.min(240, Math.max(1, Math.floor(minutes)))),
                    );
                  }}
                  className="rounded-xl border border-[#30425a] bg-[#0c1625] px-2.5 py-1.5 text-center text-xs text-[#edf4ff] outline-none focus:border-[#42d6a0]"
                />
              )}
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
            Start {canUseCustomTimer && timerMode === "stopwatch" ? "Stopwatch" : `${canUseCustomTimer ? Number(customMinutes) || selectedPreset : selectedPreset}m Focus`}
          </button>
        </div>
      )}
    </div>
  );
}
