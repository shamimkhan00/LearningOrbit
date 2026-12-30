import type { ChallengeMode, HabitItem, RoutineBlock, GoalItem } from "@/types/tracker";

export type StarterTemplateId = "classic_90_hard" | "exam_study_hard" | "builder_coding_hard";

export type StarterTemplate = {
  id: StarterTemplateId;
  name: string;
  badge: string;
  description: string;
  heroHeading: string;
  heroDescription: string;
  dailyStudyTargetHours: number;
  habits: Omit<HabitItem, "id">[];
  routine: Omit<RoutineBlock, "id">[];
  goals: Omit<GoalItem, "id">[];
};

export const MODE_OPTIONS: {
  id: ChallengeMode;
  title: string;
  badge: string;
  description: string;
}[] = [
  {
    id: "strict",
    title: "90-Day Hard (Strict Mode)",
    badge: "No excuses",
    description:
      "Missing any non-negotiable rule before local midnight archives your run and resets you to Day 1.",
  },
  {
    id: "builder",
    title: "90-Day Builder (Soft Mode)",
    badge: "Momentum",
    description:
      "Tracks rolling completion % and streaks without resetting to Day 1. Ideal for long-term sustainability.",
  },
];

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: "classic_90_hard",
    name: "Classic 90 Hard",
    badge: "Mental Toughness",
    description:
      "Two 45-min workouts (one outdoor), hydration, 10 pages reading, clean diet, and daily progress photo.",
    heroHeading: "No shortcuts. Earn every day.",
    heroDescription:
      "Two workouts, clean fuel, sharp mind, zero excuses. Complete every non-negotiable before midnight.",
    dailyStudyTargetHours: 2,
    habits: [
      { name: "45-min workout (Indoor)", category: "Health", duration: "45 min", isNonNegotiable: true },
      { name: "45-min workout (Outdoor)", category: "Health", duration: "45 min", isNonNegotiable: true },
      { name: "Drink 3.8L water", category: "Health", duration: "All day", isNonNegotiable: true },
      { name: "Read 10 pages (non-fiction)", category: "Personal", duration: "25 min", isNonNegotiable: true },
      { name: "Stick to clean diet (zero junk)", category: "Health", duration: "All day", isNonNegotiable: true },
    ],
    routine: [
      { time: "6:30 AM", title: "Morning hydration & walk", description: "Start with 500ml water and sunlight.", tag: "Health" },
      { time: "7:00 AM", title: "Outdoor workout", description: "45 minutes outside regardless of weather.", tag: "Fitness" },
      { time: "1:00 PM", title: "Clean meal + water check", description: "Stay on diet and hit hydration pace.", tag: "Fuel" },
      { time: "6:00 PM", title: "Indoor workout", description: "Strength, mobility, or conditioning session.", tag: "Fitness" },
      { time: "9:30 PM", title: "Read 10 pages & check off", description: "Log progress before midnight.", tag: "Mind" },
    ],
    goals: [
      { title: "Complete 90 consecutive days", category: "Discipline", current: 0, target: 90, unit: "days" },
      { title: "Read 900 pages", category: "Personal", current: 0, target: 900, unit: "pages" },
    ],
  },
  {
    id: "exam_study_hard",
    name: "90-Day Exam / Study Hard",
    badge: "Academic Focus",
    description:
      "Deep study blocks, daily revision, practice questions, zero doomscroll, and short daily movement.",
    heroHeading: "Deep study. Zero noise.",
    heroDescription:
      "Protect your focus blocks, hit your daily syllabus target, and revise relentlessly for 90 straight days.",
    dailyStudyTargetHours: 6,
    habits: [
      { name: "Deep study block (6+ hrs target)", category: "Study", duration: "6 hrs", isNonNegotiable: true },
      { name: "Daily active recall / revision", category: "Study", duration: "45 min", isNonNegotiable: true },
      { name: "Solve practice questions / mocks", category: "Study", duration: "60 min", isNonNegotiable: true },
      { name: "Zero doomscroll / social feeds", category: "Focus", duration: "All day", isNonNegotiable: true },
      { name: "30-min walk or workout", category: "Health", duration: "30 min", isNonNegotiable: true },
    ],
    routine: [
      { time: "7:00 AM", title: "Deep study block 1", description: "Hardest subject first while mind is fresh.", tag: "Study" },
      { time: "10:30 AM", title: "Short break & reset", description: "Stretch, water, no phone scrolling.", tag: "Break" },
      { time: "11:00 AM", title: "Deep study block 2", description: "Practice problems and weak topics.", tag: "Study" },
      { time: "4:00 PM", title: "Revision & flashcards", description: "Active recall on today's chapters.", tag: "Revision" },
      { time: "6:30 PM", title: "Walk / light workout", description: "Reset energy for evening review.", tag: "Health" },
    ],
    goals: [
      { title: "Log 500 study hours", category: "Study", current: 0, target: 500, unit: "hrs" },
      { title: "Complete syllabus chapters", category: "Study", current: 0, target: 30, unit: "chapters" },
    ],
  },
  {
    id: "builder_coding_hard",
    name: "90-Day Builder / Coding Hard",
    badge: "Ship Daily",
    description:
      "2–4 hrs deep coding, daily commit or ship log, 45-min workout, 10 pages reading, and reflection note.",
    heroHeading: "Build daily. Ship relentlessly.",
    heroDescription:
      "Consistent deep work compounds. Commit code, train your body, read sharply, and review every single day.",
    dailyStudyTargetHours: 4,
    habits: [
      { name: "Deep work / coding block", category: "Career", duration: "3 hrs", isNonNegotiable: true },
      { name: "Daily commit or shipping log", category: "Career", duration: "15 min", isNonNegotiable: true },
      { name: "45-min workout / movement", category: "Health", duration: "45 min", isNonNegotiable: true },
      { name: "Read 10 pages", category: "Personal", duration: "20 min", isNonNegotiable: true },
      { name: "Daily reflection note", category: "Focus", duration: "10 min", isNonNegotiable: true },
    ],
    routine: [
      { time: "8:00 AM", title: "Deep coding block", description: "Build core product features with zero distractions.", tag: "Build" },
      { time: "11:30 AM", title: "Ship log & PR review", description: "Document progress and commit cleanly.", tag: "Ship" },
      { time: "5:30 PM", title: "45-min workout", description: "Step away from screens and train hard.", tag: "Health" },
      { time: "9:00 PM", title: "Read & reflect", description: "10 pages + tomorrow's top 3 priorities.", tag: "Focus" },
    ],
    goals: [
      { title: "Ship 90 daily commits", category: "Career", current: 0, target: 90, unit: "commits" },
      { title: "Deep work hours", category: "Focus", current: 0, target: 270, unit: "hrs" },
    ],
  },
];
