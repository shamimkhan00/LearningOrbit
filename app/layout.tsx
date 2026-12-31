import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/providers/AuthProvider";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://learningorbit.in"),
  title: {
    default: "LearningOrbit — All-in-One Habit, Goal & Study Tracker",
    template: "%s · LearningOrbit",
  },
  description:
    "Track daily habits, focused study hours, routines, and long-term goals in one calm command center. Visualize progress with interactive charts, streaks, and heatmaps — synced with Firebase.",
  keywords: [
    "habit tracker",
    "study tracker",
    "goal tracker",
    "90 day challenge tracker",
    "daily routine planner",
    "study hours log",
    "progress analytics",
    "productivity dashboard",
    "streak tracker",
    "LearningOrbit",
  ],
  authors: [{ name: "LearningOrbit", url: "https://learningorbit.in" }],
  creator: "LearningOrbit",
  publisher: "LearningOrbit",
  category: "Productivity",
  openGraph: {
    type: "website",
    url: "https://learningorbit.in",
    siteName: "LearningOrbit",
    title: "LearningOrbit — All-in-One Habit, Goal & Study Tracker",
    description:
      "Build consistent habits, log deep study hours, customize your daily routine, and hit your 90-day goals with visual progress charts.",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "LearningOrbit — Habit, Goal & Study Tracker",
    description:
      "One calm command center for your habits, routines, study hours, and 90-day goals.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "https://learningorbit.in",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body style={{ fontFamily: "var(--font-inter), 'Segoe UI', system-ui, sans-serif" }}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
