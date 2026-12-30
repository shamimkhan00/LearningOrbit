import type { ChallengeMode, BillingEntitlement } from "@/lib/entitlements";

export type { ChallengeMode, BillingEntitlement };

export type HabitCategory =
  | "Habit"
  | "Study"
  | "Health"
  | "Focus"
  | "Personal"
  | "Career"
  | "Custom";

export type HabitItem = {
  id: string;
  name: string;
  category: string;
  duration: string;
  isNonNegotiable?: boolean;
};

export type RoutineBlock = {
  id: string;
  time: string;
  title: string;
  description: string;
  tag: string;
};

export type GoalItem = {
  id: string;
  title: string;
  category: string;
  current: number;
  target: number;
  unit: string;
  deadline?: string;
};

export type StudySession = {
  id: string;
  date: string; // YYYY-MM-DD
  ruleId?: string;
  subject: string;
  minutes: number;
  notes?: string;
  timestamp?: number;
};

export type PriorityItem = {
  id: string;
  text: string;
  done: boolean;
};

export type DayEntry = {
  completedHabits: Record<string, boolean>;
  priorities: PriorityItem[];
  note: string;
  photoPath?: string;
  graceUsed?: boolean;
};

export type AttemptStatus = "active" | "reset" | "completed";

export type AttemptRecord = {
  id: string;
  attemptNumber: number;
  mode: ChallengeMode;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reachedDay: number;
  status: AttemptStatus;
  missedRuleTitle?: string;
};

export type ActiveTimerState = {
  ruleId?: string;
  subject: string;
  durationMinutes: number;
  endTime: number; // epoch ms when timer finishes
  mode: "countdown" | "stopwatch";
  startedAt: number; // epoch ms
};

export type TrackerConfig = {
  title: string;
  subtitle: string;
  heroEyebrow: string;
  heroHeading: string;
  heroDescription: string;
  durationDays: number;
  startDate: string; // YYYY-MM-DD
  dailyStudyTargetHours: number;
  mode: ChallengeMode;
  templateId?: string;
  attemptNumber: number;
  onboardingCompleted: boolean;
  gracePassUsed?: boolean;
  activeTimer?: ActiveTimerState | null;
  lastCheckedDate?: string; // YYYY-MM-DD for strict reset rollover check
};

export type TrackerData = {
  config: TrackerConfig;
  habits: HabitItem[];
  routine: RoutineBlock[];
  goals: GoalItem[];
  studySessions: StudySession[];
  days: Record<string, DayEntry>;
  attempts: AttemptRecord[];
  entitlement: BillingEntitlement;
  updatedAt: number;
};
