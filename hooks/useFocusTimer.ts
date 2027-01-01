"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ActiveTimerState } from "@/types/tracker";

const TIMER_LOCAL_KEY = "learningorbit_active_timer";

function playChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.16); // E5
    osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.32); // G5
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.92);
  } catch {
    // ignore audio restrictions
  }
}

export function formatTimerMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

type UseFocusTimerOptions = {
  initialTimer?: ActiveTimerState | null;
  onPersistTimer: (timer: ActiveTimerState | null) => void;
  onComplete: (completed: {
    ruleId?: string;
    subject: string;
    minutes: number;
  }) => void;
};

export function useFocusTimer({
  initialTimer,
  onPersistTimer,
  onComplete,
}: UseFocusTimerOptions) {
  const [activeTimer, setActiveTimer] = useState<ActiveTimerState | null>(() => {
    if (initialTimer) return initialTimer;
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(TIMER_LOCAL_KEY);
      return raw ? (JSON.parse(raw) as ActiveTimerState) : null;
    } catch {
      return null;
    }
  });

  const [displaySeconds, setDisplaySeconds] = useState(0);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const originalTitleRef = useRef<string>("");
  const finishedRef = useRef(false);

  const releaseWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      void wakeLockRef.current.release().catch(() => undefined);
      wakeLockRef.current = null;
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock) {
        wakeLockRef.current = await nav.wakeLock.request("screen");
      }
    } catch {
      // ignore unsupported or denied wake lock
    }
  }, []);

  const clearTimerState = useCallback(() => {
    setActiveTimer(null);
    setDisplaySeconds(0);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(TIMER_LOCAL_KEY);
    }
    if (originalTitleRef.current) {
      document.title = originalTitleRef.current;
    }
    releaseWakeLock();
    onPersistTimer(null);
  }, [onPersistTimer, releaseWakeLock]);

  const computeAndSync = useCallback(
    (timer: ActiveTimerState) => {
      const now = Date.now();
      if (timer.mode === "stopwatch") {
        const elapsed = Math.max(0, Math.floor((now - timer.startedAt) / 1000));
        setDisplaySeconds(elapsed);
        document.title = `${formatTimerMMSS(elapsed)} • ${timer.subject} — LearningOrbit`;
        return;
      }

      const remaining = Math.max(0, Math.round((timer.endTime - now) / 1000));
      setDisplaySeconds(remaining);
      if (remaining > 0) {
        document.title = `${formatTimerMMSS(remaining)} • ${timer.subject} — LearningOrbit`;
      } else if (!finishedRef.current) {
        finishedRef.current = true;
        playChime();
        try {
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            new Notification("Focus session complete!", {
              body: `${timer.durationMinutes} min of ${timer.subject} logged.`,
            });
          }
        } catch {
          // ignore notification error
        }
        const completed = {
          ruleId: timer.ruleId,
          subject: timer.subject,
          minutes: timer.durationMinutes,
        };
        clearTimerState();
        onComplete(completed);
      }
    },
    [clearTimerState, onComplete],
  );

  // Sync ticking + visibilitychange for background tab / mobile resume safety
  useEffect(() => {
    if (!activeTimer) return;
    if (!originalTitleRef.current) {
      originalTitleRef.current = document.title;
    }
    const initialSync = window.setTimeout(() => computeAndSync(activeTimer), 0);

    const interval = window.setInterval(() => {
      computeAndSync(activeTimer);
    }, 1000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        computeAndSync(activeTimer);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearTimeout(initialSync);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [activeTimer, computeAndSync]);

  const startTimer = useCallback(
    (params: {
      durationMinutes: number;
      subject: string;
      ruleId?: string;
      mode?: "countdown" | "stopwatch";
    }) => {
      const mode = params.mode ?? "countdown";
      const now = Date.now();
      const mins = Math.max(1, Math.round(params.durationMinutes));
      const timer: ActiveTimerState = {
        ruleId: params.ruleId,
        subject: params.subject.trim() || "Deep Focus",
        durationMinutes: mins,
        mode,
        startedAt: now,
        endTime: mode === "countdown" ? now + mins * 60 * 1000 : now,
      };
      finishedRef.current = false;
      setActiveTimer(timer);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(TIMER_LOCAL_KEY, JSON.stringify(timer));
      }
      onPersistTimer(timer);
      void requestWakeLock();
      try {
        if (typeof Notification !== "undefined" && Notification.permission === "default") {
          void Notification.requestPermission();
        }
      } catch {
        // ignore
      }
    },
    [onPersistTimer, requestWakeLock],
  );

  const stopTimer = useCallback(
    (logIfStopwatch = false) => {
      if (activeTimer && logIfStopwatch && activeTimer.mode === "stopwatch") {
        const elapsedMins = Math.max(1, Math.round((Date.now() - activeTimer.startedAt) / 60000));
        const completed = {
          ruleId: activeTimer.ruleId,
          subject: activeTimer.subject,
          minutes: elapsedMins,
        };
        clearTimerState();
        onComplete(completed);
        return;
      }
      clearTimerState();
    },
    [activeTimer, clearTimerState, onComplete],
  );

  return {
    activeTimer,
    displaySeconds,
    isRunning: Boolean(activeTimer),
    startTimer,
    stopTimer,
  };
}
