"use client";

import { X, Check, Crown, Flame } from "lucide-react";
import { PASS_PRICE_INR } from "@/lib/entitlements";
import { PAYMENTS_ENABLED } from "@/lib/features";

type UpgradeModalProps = {
  open: boolean;
  reason?: string;
  onClose: () => void;
};

const PERKS = [
  "Unlimited daily rules, goals & custom challenges",
  "1 Emergency Grace Pass for sickness or travel",
  "Focus Timer: custom durations, stopwatch & subject tags",
  "Full 90-day heatmap & past Attempt Archive",
  "Watermark-free Share Proof Card + custom dark themes",
  "Private Daily Photo Vault + Day 1 vs Day 90 slider",
  "JSON + CSV / PDF progress summary export",
];

export default function UpgradeModal({ open, reason, onClose }: UpgradeModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/85 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-[26px] border border-[#3d6357] bg-gradient-to-br from-[#14262e] to-[#0d1624] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.7)]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-xl p-1.5 text-[#91a2ba] hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#f3bd68]/40 bg-[#f3bd68]/10 px-3 py-1 text-[11px] font-bold text-[#f3bd68]">
          <Crown className="h-3.5 w-3.5" />
          90-Day Hard Pass
        </div>

        <h3 className="text-xl font-bold text-white">
          Unlock the full 90-Day Pass — ₹{PASS_PRICE_INR}
        </h3>
        {reason && <p className="mt-1.5 text-xs text-[#f3bd68]">{reason}</p>}
        <p className="mt-1 text-xs text-[#a8bad0]">
          One-time payment for 90 days. No recurring subscription. No ads ever.
        </p>

        <ul className="my-5 space-y-2.5 text-xs text-[#d7e7fa]">
          {PERKS.map((perk) => (
            <li key={perk} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 flex-none text-[#42d6a0]" />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        {PAYMENTS_ENABLED ? (
          <a
            href="/pricing"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#42d6a0] py-3 text-sm font-extrabold text-[#06251d] transition hover:bg-[#55e0ad]"
          >
            <Flame className="h-4 w-4" />
            Unlock 90-Day Pass — ₹{PASS_PRICE_INR}
          </a>
        ) : (
          <div className="rounded-xl border border-[#2c4a46] bg-[#102422] px-4 py-3 text-center text-xs text-[#a5e8d3]">
            Checkout is currently paused while in preview. You&apos;ll be able to unlock this
            one-time ₹{PASS_PRICE_INR} pass as soon as payments are turned on.
          </div>
        )}
      </div>
    </div>
  );
}
