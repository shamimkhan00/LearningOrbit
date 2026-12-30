"use client";

import { Target, Trash2 } from "lucide-react";
import type { GoalItem, TrackerData } from "@/types/tracker";

type GoalsTabProps = {
  data: TrackerData;
  setData: React.Dispatch<React.SetStateAction<TrackerData>>;
  saveTrackerData: (uid: string, data: TrackerData) => Promise<void>;
  todayKey: string;
  goals: GoalItem[];
  updateGoalCurrent: (id: string, value: number) => void;
  deleteGoal: (id: string) => void;
};

export default function GoalsTab({ goals, updateGoalCurrent, deleteGoal }: GoalsTabProps) {
  return (
    <section className="mt-5 rounded-[24px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]">
      <div className="mb-5 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#17332f] text-[#42d6a0]">
          <Target className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Goals</h2>
          <p className="text-xs text-[#91a2ba]">Track progress toward what matters.</p>
        </div>
      </div>

      {goals.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#31445e] px-4 py-8 text-center text-sm text-[#91a2ba]">
          No goals yet. Add one from the Today tab.
        </p>
      ) : (
        <div className="space-y-3">
          {goals.map((goal) => {
            const progress = Math.min(100, Math.round((goal.current / Math.max(1, goal.target)) * 100));
            return (
              <div key={goal.id} className="rounded-2xl border border-[#26364d] bg-[#0b1422] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-white">{goal.title}</h3>
                    <p className="mt-0.5 text-xs text-[#91a2ba]">{goal.category} · {progress}% complete</p>
                  </div>
                  <button onClick={() => deleteGoal(goal.id)} className="rounded-lg p-2 text-[#91a2ba] hover:bg-[#2a1720] hover:text-[#ff7e83]}" aria-label={`Delete ${goal.title}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#26364d]">
                  <div className="h-full rounded-full bg-[#42d6a0]" style={{ width: `${progress}%` }} />
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs text-[#91a2ba]">
                  <input type="number" min="0" value={goal.current} onChange={(event) => updateGoalCurrent(goal.id, Number(event.target.value) || 0)} className="w-24 rounded-lg border border-[#31445e] bg-[#101a29] px-2 py-1.5 text-white" />
                  <span>/ {goal.target} {goal.unit}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
