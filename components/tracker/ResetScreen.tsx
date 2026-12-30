"use client";

import { RotateCcw, ShieldAlert } from "lucide-react";

type ResetScreenProps = {
  previousAttemptNumber: number;
  reachedDay: number;
  missedRuleTitle: string;
  nextAttemptNumber: number;
  onStartNextAttempt: () => void;
};

export default function ResetScreen({
  previousAttemptNumber,
  reachedDay,
  missedRuleTitle,
  nextAttemptNumber,
  onStartNextAttempt,
}: ResetScreenProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090408]/95 p-4 backdrop-blur-md">
      <div className="w-full max-w-md rounded-[28px] border border-[#703a43] bg-gradient-to-br from-[#2a141b] to-[#120b10] p-7 text-center shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-[#703a43] bg-[#43252c] text-[#ff7e83]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <div className="text-[11px] font-extrabold tracking-[2px] text-[#ff7e83] uppercase">
          Strict Mode Reset
        </div>
        <h2 className="mt-2 text-2xl font-bold text-white">
          Attempt #{previousAttemptNumber} ended on Day {reachedDay}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#e6c3c8]">
          Your streak broke because a non-negotiable rule was missed before midnight:
        </p>
        <div className="my-4 rounded-xl border border-[#703a43] bg-[#1a0c11] px-4 py-3 text-sm font-bold text-[#ffc2c6]">
          “{missedRuleTitle}”
        </div>
        <p className="mb-6 text-xs text-[#b8979d]">
          Your run has been archived. Own the reset, tighten your system, and go again.
        </p>
        <button
          onClick={onStartNextAttempt}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#42d6a0] px-5 py-3.5 text-sm font-extrabold text-[#06251d] transition hover:bg-[#55e0ad]"
        >
          <RotateCcw className="h-4 w-4" />
          Start Attempt #{nextAttemptNumber} (Day 1)
        </button>
      </div>
    </div>
  );
}
