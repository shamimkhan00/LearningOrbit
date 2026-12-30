"use client";
import { Check, Trash2 } from "lucide-react";
import type { HabitItem, TrackerData } from "@/types/tracker";
import FocusAndStudyCard from "./FocusAndStudyCard";

type TodayTabProps = {
  data: TrackerData;
  todayKey: string;
  toggleHabit: (id: string) => void;
  deleteHabit: (id: string) => void;
  activeTimer?: any; displaySeconds?: number; isRunning?: boolean;
  onStartTimer?: any; onStopTimer?: any; onShareProof?: () => void;
  lastLoggedSessions?: any[]; onLogStudy?: any; deleteSession?: any; dailyStudyTargetHours?: number; entitlements?: any;
} & Record<string, unknown>;

export default function TodayTab({ data, todayKey, toggleHabit, deleteHabit, activeTimer, displaySeconds = 0, isRunning = false, onStartTimer, onStopTimer, onShareProof = () => {}, lastLoggedSessions = [], onLogStudy = () => {}, deleteSession = () => {}, dailyStudyTargetHours = 1, entitlements }: TodayTabProps) {
  const today = data.days[todayKey];
  const habits: HabitItem[] = data.habits ?? [];

  return (
    <section className="mt-5 rounded-[24px] border border-[#26364d] bg-[#121e30] p-5 text-[#edf4ff]">
      <h2 className="text-lg font-bold">Today</h2>
      <p className="mt-2 text-sm text-[#91a2ba]">Manage today&apos;s habits, priorities, and study sessions.</p>
      <div className="mt-4 space-y-2">
        {habits.map((habit) => {
          const completed = Boolean(today?.completedHabits?.[habit.id]);
          return (
            <div key={habit.id} className="flex items-center gap-3 rounded-xl border border-[#26364d] bg-[#0f1928] p-3">
              <button onClick={() => toggleHabit(habit.id)} className={`grid h-8 w-8 flex-none place-items-center rounded-lg border ${completed ? "border-[#42d6a0] bg-[#17332f] text-[#42d6a0]" : "border-[#31445e] text-transparent"}`} aria-label={`Mark ${habit.name} ${completed ? "incomplete" : "complete"}`}>
                <Check className="h-4 w-4" />
              </button>
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-semibold ${completed ? "text-[#91a2ba] line-through" : "text-white"}`}>{habit.name}</div>
                <div className="text-[11px] text-[#91a2ba]">{habit.category} · {habit.duration}</div>
              </div>
              <button onClick={() => deleteHabit(habit.id)} className="rounded-lg p-2 text-[#91a2ba] hover:text-[#ff7e83]" aria-label={`Delete ${habit.name}`}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        })}
        {habits.length === 0 && <p className="rounded-xl border border-dashed border-[#31445e] px-4 py-6 text-center text-sm text-[#91a2ba]">No habits added yet.</p>}
      </div>
      {onStartTimer && onStopTimer && entitlements && <FocusAndStudyCard habits={habits} activeTimer={activeTimer} displaySeconds={displaySeconds} isRunning={isRunning} entitlements={entitlements} dailyStudyTargetHours={dailyStudyTargetHours} todayKey={todayKey} onToggleHabit={toggleHabit} onStartTimer={onStartTimer} onStopTimer={onStopTimer} onLogStudy={onLogStudy} deleteSession={deleteSession} lastLoggedSessions={lastLoggedSessions} onShareProof={onShareProof} />}
    </section>
  );
}
