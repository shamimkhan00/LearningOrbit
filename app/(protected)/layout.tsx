"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";

import { useAuth } from "@/providers/AuthProvider";
import { db } from "@/lib/firebase";
import { hasActiveAccess } from "@/lib/subscription";
import { PAYMENTS_ENABLED } from "@/lib/features";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [checkingAccess, setCheckingAccess] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [accessError, setAccessError] = useState("");

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/sign-in");
      return;
    }

    // Payments are turned off for now — all authenticated users get full access.
    if (!PAYMENTS_ENABLED) {
      setHasAccess(true);
      setCheckingAccess(false);
      return;
    }

    let cancelled = false;

    async function checkSubscription() {
      if (!user) return;

      try {
        const userRef = doc(db, "users", user.uid);
        const snapshot = await getDoc(userRef);

        if (!snapshot.exists()) {
          router.replace("/pricing");
          return;
        }

        const access = hasActiveAccess(snapshot.data());

        if (cancelled) return;

        if (!access) {
          router.replace("/pricing");
          return;
        }

        setHasAccess(true);
      } catch (error) {
        console.error("Subscription check failed:", error);

        if (!cancelled) {
          setAccessError(
            "We could not verify your subscription right now. Please check your connection and try again.",
          );
        }
      } finally {
        if (!cancelled) {
          setCheckingAccess(false);
        }
      }
    }

    checkSubscription();

    return () => {
      cancelled = true;
    };
  }, [loading, user, router]);

  if (loading || checkingAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080e19] text-[#edf4ff]">
        <div className="text-sm text-[#91a2ba]">Loading your command center…</div>
      </div>
    );
  }

  if (!user || (!hasAccess && !accessError)) {
    return null;
  }

  if (accessError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080e19] p-6 text-center text-[#edf4ff]">
        <div className="max-w-md">
          <h1 className="mb-3 text-xl font-bold">Subscription check paused</h1>
          <p className="mb-5 text-sm text-[#91a2ba]">{accessError}</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-xl bg-[#42d6a0] px-5 py-2.5 text-sm font-bold text-[#06251d]"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return children;
}
