"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, Sparkles, Check, Flame, ArrowRight } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import type { ChallengeMode } from "@/lib/entitlements";
import { MODE_OPTIONS, STARTER_TEMPLATES } from "@/lib/templates";
import {
  createId,
  getDefaultTrackerData,
  loadTrackerData,
  localDateString,
  saveTrackerData,
} from "@/services/tracker.service";

export default function SetupPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [selectedMode, setSelectedMode] = useState<ChallengeMode>("strict");
  const [selectedTemplateId, setSelectedTemplateId] = useState(STARTER_TEMPLATES[1].id);
  const [saving, setSaving] = useState(false);

  const selectedTemplate =
    STARTER_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? STARTER_TEMPLATES[0];

  async function handleStartChallenge() {
    if (!user) {
      router.replace("/sign-in");
      return;
    }

    setSaving(true);
    try {
      const existing = await loadTrackerData(user.uid).catch(() => getDefaultTrackerData());
      const today = localDateString();

      const nextData = {
        ...existing,
        config: {
          ...existing.config,
          mode: selectedMode,
          templateId: selectedTemplate.id,
          heroEyebrow: selectedMode === "strict" ? "90-Day Hard" : "90-Day Builder",
          heroHeading: selectedTemplate.heroHeading,
          heroDescription: selectedTemplate.heroDescription,
          dailyStudyTargetHours: selectedTemplate.dailyStudyTargetHours,
          startDate: today,
          durationDays: 90,
          attemptNumber: existing.config.attemptNumber || 1,
          onboardingCompleted: true,
          lastCheckedDate: today,
        },
        habits: selectedTemplate.habits.map((h) => ({ ...h, id: createId("h") })),
        routine: selectedTemplate.routine.map((r) => ({ ...r, id: createId("r") })),
        goals: selectedTemplate.goals.map((g) => ({ ...g, id: createId("g") })),
        updatedAt: Date.now(),
      };

      await saveTrackerData(user.uid, nextData);
      router.replace("/dashboard");
    } catch (err) {
      console.error("Setup save failed:", err);
      router.replace("/dashboard");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center p-4 text-[#edf4ff]"
      style={{
        background:
          "radial-gradient(ellipse at 80% -10%, #1b3150 0%, transparent 40%), #080e19",
      }}
    >
      <div className="w-full max-w-3xl rounded-[28px] border border-[#2d455f] bg-gradient-to-br from-[#121e30] to-[#0b1422] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.65)] sm:p-9">
        {/* Header */}
        <div className="mb-7 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#3c7366] bg-[#163a34]/80 px-3 py-1 text-[11px] font-bold tracking-wider text-[#a5e8d3] uppercase">
            <Flame className="h-3.5 w-3.5 text-[#f3bd68]" />
            90-Day Setup
          </div>
          <h1 className="mt-3 mb-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Hard Challenge or Soft Challenge?
          </h1>
          <p className="text-sm text-[#9eb0c5]">
            Choose your accountability style and a 1-click starter template. You can edit
            everything inside the dashboard anytime.
          </p>
        </div>

        {/* Step 1: Hard vs Soft Mode */}
        <div className="mb-6">
          <div className="mb-2.5 text-xs font-bold tracking-wider text-[#91a2ba] uppercase">
            1. Choose Challenge Mode
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {MODE_OPTIONS.map((m) => {
              const active = selectedMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMode(m.id)}
                  className={`rounded-2xl border p-5 text-left transition ${
                    active
                      ? m.id === "strict"
                        ? "border-[#ff7e83] bg-[#2a1720]"
                        : "border-[#42d6a0] bg-[#102a28]"
                      : "border-[#26364d] bg-[#111b2b] hover:border-[#3c5472]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-white">
                      {m.id === "strict" ? (
                        <ShieldAlert className="h-5 w-5 text-[#ff7e83]" />
                      ) : (
                        <Sparkles className="h-5 w-5 text-[#42d6a0]" />
                      )}
                      <span className="text-[15px]">{m.title}</span>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#42d6a0]" />}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#a8bad0]">{m.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Starter Template */}
        <div className="mb-7">
          <div className="mb-2.5 text-xs font-bold tracking-wider text-[#91a2ba] uppercase">
            2. Pick a Starter Template
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {STARTER_TEMPLATES.map((tpl) => {
              const active = selectedTemplateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  className={`flex flex-col rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-[#42d6a0] bg-[#102a28]"
                      : "border-[#26364d] bg-[#111b2b] hover:border-[#3c5472]"
                  }`}
                >
                  <span className="mb-2 inline-block w-fit rounded-full bg-[#1a2a40] px-2.5 py-0.5 text-[10px] font-bold text-[#a5e8d3]">
                    {tpl.badge}
                  </span>
                  <div className="text-sm font-bold text-white">{tpl.name}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#9eb0c5]">
                    {tpl.description}
                  </p>
                  <div className="mt-auto pt-3 text-[10px] font-semibold text-[#42d6a0]">
                    {tpl.habits.length} daily rules included
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* CTA */}
        <button
          type="button"
          disabled={saving}
          onClick={handleStartChallenge}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#42d6a0] py-3.5 text-sm font-extrabold text-[#06251d] transition hover:bg-[#55e0ad] disabled:opacity-60"
        >
          {saving ? (
            "Setting up your challenge…"
          ) : (
            <>
              Launch Day 1 — {selectedTemplate.name} (
              {selectedMode === "strict" ? "Hard Mode" : "Soft Mode"})
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
