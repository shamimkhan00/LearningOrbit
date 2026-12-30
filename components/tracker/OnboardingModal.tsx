"use client";

import { useState } from "react";
import { ShieldAlert, Sparkles, Check, Flame } from "lucide-react";
import type { ChallengeMode } from "@/lib/entitlements";
import { MODE_OPTIONS, STARTER_TEMPLATES, type StarterTemplate } from "@/lib/templates";

type OnboardingModalProps = {
  onConfirm: (mode: ChallengeMode, template: StarterTemplate) => void;
};

export default function OnboardingModal({ onConfirm }: OnboardingModalProps) {
  const [selectedMode, setSelectedMode] = useState<ChallengeMode>("strict");
  const [selectedTemplateId, setSelectedTemplateId] = useState(STARTER_TEMPLATES[1].id);

  const selectedTemplate =
    STARTER_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? STARTER_TEMPLATES[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#040811]/90 p-4 backdrop-blur-md">
      <div className="w-full max-w-3xl rounded-[28px] border border-[#2d455f] bg-gradient-to-br from-[#121e30] to-[#0b1422] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.65)] sm:p-8">
        <div className="mb-6 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#3c7366] bg-[#163a34]/80 px-3 py-1 text-[11px] font-bold tracking-wider text-[#a5e8d3] uppercase">
            <Flame className="h-3.5 w-3.5 text-[#f3bd68]" />
            90-Day Hard Edition
          </div>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Configure your 90-day challenge
          </h2>
          <p className="mt-1 text-sm text-[#9eb0c5]">
            Pick your accountability mode and a starter template. Everything is editable later.
          </p>
        </div>

        {/* Step 1: Choose Mode */}
        <div className="mb-6">
          <div className="mb-2.5 text-xs font-bold tracking-wider text-[#91a2ba] uppercase">
            1. Choose Mode
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {MODE_OPTIONS.map((m) => {
              const active = selectedMode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedMode(m.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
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
                        <ShieldAlert className="h-4 w-4 text-[#ff7e83]" />
                      ) : (
                        <Sparkles className="h-4 w-4 text-[#42d6a0]" />
                      )}
                      <span className="text-sm">{m.title}</span>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#42d6a0]" />}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#a8bad0]">{m.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Choose Starter Template */}
        <div className="mb-6">
          <div className="mb-2.5 text-xs font-bold tracking-wider text-[#91a2ba] uppercase">
            2. Choose a 1-Click Starter Template
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {STARTER_TEMPLATES.map((tpl) => {
              const active = selectedTemplateId === tpl.id;
              return (
                <button
                  key={tpl.id}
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

        <button
          onClick={() => onConfirm(selectedMode, selectedTemplate)}
          className="w-full rounded-xl bg-[#42d6a0] py-3.5 text-sm font-extrabold text-[#06251d] transition hover:bg-[#55e0ad]"
        >
          Start Day 1 — {selectedTemplate.name} ({selectedMode === "strict" ? "Strict" : "Builder"})
        </button>
      </div>
    </div>
  );
}
