import Link from "next/link";
import Image from "next/image";
import { NavActions } from "@/app/components/NavActions";
import {
  CheckCircle2,
  BarChart3,
  Target,
  CalendarClock,
  Cloud,
  Flame,
  ArrowRight,
  BookOpen,
} from "lucide-react";

const FEATURES = [
  {
    title: "Daily Habit Checklists",
    desc: "Add, edit, or remove your own non-negotiables with categories and durations. Check them off each day to build unstoppable streaks.",
    icon: CheckCircle2,
  },
  {
    title: "Interactive Progress Graphs",
    desc: "See weekly completion bars, 14-day study hour trends, subject breakdowns, and a full 90-day consistency heatmap.",
    icon: BarChart3,
  },
  {
    title: "Editable Routine Blocks",
    desc: "Design your ideal daily schedule with custom time blocks, descriptions, and tags. Adjust it anytime as life changes.",
    icon: CalendarClock,
  },
  {
    title: "Measurable Goal Tracking",
    desc: "Set targets for study hours, books read, projects shipped, or personal milestones and track progress with live bars.",
    icon: Target,
  },
  {
    title: "Study Session Logger",
    desc: "Log focused study blocks by subject and minutes. Your weekly study hours and analytics charts update automatically.",
    icon: BookOpen,
  },
  {
    title: "Firebase Cloud Sync",
    desc: "Your entire command center stays securely synced to your account across devices, with JSON export/import backups anytime.",
    icon: Cloud,
  },
];

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "LearningOrbit",
            url: "https://learningorbit.in",
            description:
              "All-in-one habit, goal, routine, and study tracker with visual progress graphs, streaks, and Firebase cloud sync.",
            applicationCategory: "ProductivityApplication",
            operatingSystem: "All",
            offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
            inLanguage: "en-IN",
          }),
        }}
      />

      <div
        className="min-h-screen text-[#edf4ff]"
        style={{
          background:
            "radial-gradient(ellipse at 80% -10%, #1b3150 0%, transparent 40%), #080e19",
        }}
      >
        {/* Top Bar */}
        <header className="mx-auto flex max-w-[1100px] items-center justify-between px-4 py-5">
          <Link href="/" className="flex items-center gap-3 no-underline">
            <Image
              src="/web-app-manifest-512x512.png"
              alt="LearningOrbit logo"
              width={40}
              height={40}
              priority
              className="h-10 w-10 rounded-[14px] object-cover shadow-[0_8px_25px_rgba(49,200,155,0.25)]"
            />
            <div>
              <div className="text-[17px] font-bold tracking-tight text-white">LearningOrbit</div>
              <div className="text-[11px] text-[#91a2ba]">Habit · Goal · Study Tracker</div>
            </div>
          </Link>
          <NavActions />
        </header>

        {/* Hero Section */}
        <main className="mx-auto max-w-[1100px] px-4 pt-6 pb-20">
          <section
            className="relative overflow-hidden rounded-[28px] border border-[#31524f] p-7 shadow-[0_20px_50px_rgba(0,0,0,0.4)] sm:p-12"
            style={{
              background: "linear-gradient(125deg, #173a3a, #15243a 60%, #1b2940)",
            }}
          >
            <div className="pointer-events-none absolute -top-28 -right-20 h-72 w-72 rounded-full border border-white/10 shadow-[0_0_0_30px_rgba(255,255,255,0.03),0_0_0_60px_rgba(255,255,255,0.02)]" />
            <div className="relative z-10 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#3c7366] bg-[#163a34]/80 px-3 py-1 text-[11px] font-bold tracking-wider text-[#a5e8d3] uppercase">
                <Flame className="h-3.5 w-3.5 text-[#f3bd68]" />
                Free to use · Synced with Firebase
              </div>
              <h1 className="mt-5 mb-4 text-[clamp(30px,5.5vw,52px)] leading-[1.08] font-bold tracking-tight text-white">
                One calm command center for your habits, goals &amp; study.
              </h1>
              <p className="mb-7 max-w-xl text-base leading-relaxed text-[#bdd0d9]">
                Build a custom 90-day challenge, check off daily non-negotiables, log study hours,
                and visualize your consistency with interactive charts and heatmaps. No hardcoded
                templates — everything is yours to edit.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/sign-up"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#42d6a0] px-6 py-3 text-sm font-extrabold text-[#06251d] transition hover:bg-[#55e0ad]"
                >
                  Start tracking free <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#344963] bg-[#101a29]/80 px-6 py-3 text-sm font-bold text-[#d7e7fa] transition hover:border-[#42d6a0]/50"
                >
                  Open dashboard
                </Link>
              </div>
            </div>
          </section>

          {/* Features Grid */}
          <section className="mt-14">
            <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="m-0 text-2xl font-bold text-white">
                  Everything you need to stay consistent
                </h2>
                <p className="mt-1 text-sm text-[#91a2ba]">
                  Designed for students, builders, and anyone chasing a focused 90-day goal.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <article
                    key={f.title}
                    className="rounded-[20px] border border-[#26364d] bg-gradient-to-br from-[#121e30] to-[#0f1928] p-5 shadow-[0_14px_40px_rgba(0,0,0,0.3)]"
                  >
                    <div className="mb-3 inline-grid h-10 w-10 place-items-center rounded-xl border border-[#245b4d] bg-[#163a34] text-[#42d6a0]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mb-1.5 text-[15px] font-bold text-white">{f.title}</h3>
                    <p className="m-0 text-[13px] leading-relaxed text-[#9eb0c5]">{f.desc}</p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Footer */}
          <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-[#26364d] pt-6 text-xs text-[#91a2ba]">
            <span>© {new Date().getFullYear()} LearningOrbit. All rights reserved.</span>
            <div className="flex gap-5">
              <Link href="/contact" className="hover:text-[#edf4ff]">
                Contact
              </Link>
              <Link href="/privacy-policy" className="hover:text-[#edf4ff]">
                Privacy Policy
              </Link>
              <Link href="/terms-and-conditions" className="hover:text-[#edf4ff]">
                Terms
              </Link>
            </div>
          </footer>
        </main>
      </div>
    </>
  );
}
