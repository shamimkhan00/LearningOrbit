
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getIdToken } from "firebase/auth";
import {
  Check,
  Crown,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  Lock,
  Loader2,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/providers/AuthProvider";
import { FREE_MAX_RULES, PASS_PRICE_INR } from "@/lib/entitlements";
import SiteFooter from "@/components/SiteFooter";

const FREE_FEATURES = [
  `Up to ${FREE_MAX_RULES} daily habits & non-negotiables`,
  "Basic live Focus Timer",
  "Daily streak & completion tracking",
  "Routine blocks, Goals & Progress charts",
  "Firebase cloud sync across devices",
];

const PASS_FEATURES = [
  "Unlimited daily habits & non-negotiables",
  "Custom timer durations, stopwatch & subject tags",
  "Today's Top 3 priorities & daily reflection notes",
  "Full Attempt Archive for Strict Mode resets & past runs",
  "All upcoming 90-day challenge & proof card features",
];

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    width: "100%",
    boxSizing: "border-box",
    padding: "clamp(20px, 5vw, 55px) clamp(14px, 4vw, 24px) 70px",
    color: "#f4f3ff",
    background:
      "radial-gradient(ellipse at 50% -15%, #38265d 0%, transparent 48%), radial-gradient(ellipse at 100% 65%, #172e49 0%, transparent 45%), #0b0b12",
    fontFamily: "Inter, system-ui, sans-serif",
  },

  container: {
    width: "100%",
    maxWidth: "960px",
    margin: "0 auto",
  },

  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "15px",
    marginBottom: "clamp(40px, 8vw, 75px)",
  },

  logo: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    textDecoration: "none",
    minWidth: 0,
  },

  brand: {
    fontSize: "17px",
    fontWeight: 800,
    color: "#fff",
  },

  tagline: {
    fontSize: "11px",
    color: "#9290a8",
    marginTop: "3px",
  },

  back: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
    padding: "10px 13px",
    border: "1px solid #302c40",
    borderRadius: "10px",
    color: "#c6c2d8",
    background: "#171622",
    textDecoration: "none",
    fontSize: "12px",
    fontWeight: 600,
    whiteSpace: "nowrap",
  },

  hero: {
    textAlign: "center",
    width: "100%",
    maxWidth: "650px",
    margin: "0 auto clamp(32px, 6vw, 48px)",
  },

  badge: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: "7px",
    padding: "8px 14px",
    border: "1px solid #59427b",
    borderRadius: "30px",
    background: "rgba(104, 70, 148, 0.15)",
    color: "#d7b8ff",
    fontSize: "11px",
    fontWeight: 700,
    marginBottom: "22px",
  },

  heading: {
    fontSize: "clamp(28px, 6vw, 46px)",
    fontWeight: 850,
    letterSpacing: "-1.8px",
    lineHeight: 1.15,
    color: "#fff",
    margin: 0,
  },

  description: {
    color: "#a5a0b8",
    fontSize: "clamp(13px, 2vw, 14px)",
    lineHeight: 1.8,
    marginTop: "17px",
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
    gap: "20px",
    alignItems: "stretch",
    width: "100%",
  },

  passCard: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    boxSizing: "border-box",
    overflow: "hidden",
    padding: "clamp(20px, 4vw, 30px)",
    borderRadius: "22px",
    border: "1px solid #554078",
    background:
      "linear-gradient(145deg, #29213b 0%, #1a1b2c 55%, #151521 100%)",
    boxShadow: "0 20px 65px rgba(0,0,0,0.35)",
  },

  freeCard: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    boxSizing: "border-box",
    padding: "clamp(20px, 4vw, 30px)",
    borderRadius: "22px",
    border: "1px solid #30303e",
    background: "linear-gradient(145deg, #1c1c29, #14141e)",
    boxShadow: "0 20px 65px rgba(0,0,0,0.2)",
  },

  planTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "10px",
  },

  planName: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    color: "#d5a8ff",
    fontSize: "11px",
    fontWeight: 800,
    letterSpacing: "1.5px",
  },

  recommended: {
    background: "rgba(209, 164, 255, 0.12)",
    border: "1px solid #70518e",
    color: "#e4caff",
    borderRadius: "20px",
    padding: "5px 9px",
    fontSize: "9px",
    fontWeight: 800,
    whiteSpace: "nowrap",
  },

  price: {
    display: "flex",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: "9px",
    marginTop: "24px",
  },

  amount: {
    color: "#fff",
    fontSize: "clamp(34px, 5vw, 43px)",
    fontWeight: 850,
    letterSpacing: "-2px",
  },

  duration: {
    color: "#c6a6ed",
    fontSize: "12px",
  },

  subtitle: {
    fontSize: "12px",
    lineHeight: 1.7,
    color: "#a9a5b8",
    marginTop: "8px",
  },

  divider: {
    height: "1px",
    flexShrink: 0,
    background: "rgba(255,255,255,0.09)",
    margin: "25px 0",
  },

  featureList: {
    listStyle: "none",
    padding: 0,
    margin: 0,
    display: "flex",
    flexDirection: "column",
    gap: "17px",
    flex: 1,
  },

  feature: {
    display: "flex",
    alignItems: "flex-start",
    gap: "11px",
    fontSize: "12px",
    lineHeight: 1.6,
    color: "#e2dfed",
  },

  check: {
    display: "grid",
    placeItems: "center",
    width: "21px",
    height: "21px",
    flexShrink: 0,
    borderRadius: "50%",
    background: "rgba(186, 137, 255, 0.16)",
    color: "#d2a7ff",
  },

  button: {
    width: "100%",
    boxSizing: "border-box",
    marginTop: "30px",
    padding: "15px 12px",
    border: "none",
    borderRadius: "11px",
    background: "linear-gradient(110deg, #c49aff, #a77be9)",
    color: "#21142e",
    fontSize: "clamp(11px, 2vw, 13px)",
    fontWeight: 850,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: "9px",
    boxShadow: "0 8px 25px rgba(170, 123, 233, 0.2)",
  },

  error: {
    marginTop: "18px",
    padding: "12px",
    borderRadius: "10px",
    border: "1px solid #843e53",
    background: "#321d29",
    color: "#ffb9c7",
    fontSize: "12px",
    overflowWrap: "anywhere",
  },

  security: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "7px",
    marginTop: "15px",
    color: "#aaa5b9",
    fontSize: "10px",
  },

  freeButton: {
    display: "block",
    textAlign: "center",
    marginTop: "30px",
    padding: "14px",
    borderRadius: "11px",
    border: "1px solid #3a3949",
    background: "#252432",
    color: "#e4e0f0",
    textDecoration: "none",
    fontSize: "12px",
    fontWeight: 750,
  },
};

export default function PricingPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleUpgrade = async () => {
    setError("");
    setLoading(true);

    try {
      const currentUser = user ?? auth.currentUser;

      if (!currentUser) {
        window.location.href = "/sign-in?next=/pricing";
        return;
      }

      const idToken = await getIdToken(currentUser, true);

      const response = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ plan: "90_day_pass" }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to start payment.");
      }

      const paymentSessionId = data.paymentSessionId ?? data.payment_session_id;

      if (!paymentSessionId) {
        throw new Error("Payment session was not created.");
      }

      const { load } = await import("@cashfreepayments/cashfree-js");

      const cashfreeMode =
        process.env.NEXT_PUBLIC_CASHFREE_MODE === "sandbox"
          ? "sandbox"
          : "production";

      const cashfree = await load({ mode: cashfreeMode });

      if (!cashfree) {
        throw new Error("Unable to load Cashfree Checkout.");
      }

      await cashfree.checkout({
        paymentSessionId,
        redirectTarget: "_self",
      });
    } catch (err) {
    
      console.error("Payment error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to start payment."
      );

      setLoading(false);
    }
  };

  return (
    <main style={styles.page}>
      <div style={styles.container}>

        {/* HEADER */}

        <header style={styles.header}>
          <Link href="/" style={styles.logo}>
            <Image
              src="/web-app-manifest-512x512.png"
              alt="LearningOrbit"
              width={42}
              height={42}
              priority
              style={{
                borderRadius: "12px",
                flexShrink: 0,
              }}
            />

            <div>
              <div style={styles.brand}>LearningOrbit</div>
              <div style={styles.tagline}>
                Habit · Goal · Study Tracker
              </div>
            </div>
          </Link>

          <Link href="/" style={styles.back}>
            <ArrowLeft size={14} />
            Back to tracker
          </Link>
        </header>

        {/* HERO */}

        <section style={styles.hero}>
          <div style={styles.badge}>
            <Sparkles size={14} />
            ONE-TIME PAYMENT · NO SUBSCRIPTION
          </div>

          <h1 style={styles.heading}>
            Invest in your next 90 days.
          </h1>

          <p style={styles.description}>
            Start building consistency for free, or unlock
            the complete LearningOrbit experience with a
            single payment of ₹{PASS_PRICE_INR}. No recurring
            charges. Just 90 days of focused progress.
          </p>
        </section>

        {/* PRICING CARDS */}

        <section style={styles.grid}>

          {/* 90 DAY PASS */}

          <div style={styles.passCard}>
            <div style={styles.planTop}>
              <span style={styles.planName}>
                <Crown size={15} />
                90-DAY PASS
              </span>

              <span style={styles.recommended}>
                RECOMMENDED
              </span>
            </div>

            <div style={styles.price}>
              <span style={styles.amount}>
                ₹{PASS_PRICE_INR}
              </span>

              <span style={styles.duration}>
                one-time · 90 days
              </span>
            </div>

            <p style={styles.subtitle}>
              One payment. No auto-debit. Full access for
              your 90-day challenge.
            </p>

            <div style={styles.divider} />

            <ul style={styles.featureList}>
              {PASS_FEATURES.map((item) => (
                <li key={item} style={styles.feature}>
                  <span style={styles.check}>
                    <Check size={13} strokeWidth={3} />
                  </span>

                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {error && (
              <div style={styles.error}>
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleUpgrade}
              disabled={loading}
              style={{
                ...styles.button,
                opacity: loading ? 0.6 : 1,
                cursor: loading ? "not-allowed" : "pointer",
              }}
            >
              {loading ? (
                <>
                  <Loader2
                    size={16}
                    style={{
                      animation: "pricingSpin 1s linear infinite",
                    }}
                  />
                  Opening Checkout...
                </>
              ) : (
                <>
                  <Lock size={15} />
                  Unlock 90-Day Pass · ₹{PASS_PRICE_INR}
                </>
              )}
            </button>

            <div style={styles.security}>
              <ShieldCheck size={14} />
              Secure checkout powered by Cashfree
            </div>
          </div>

          {/* FREE PLAN */}

          <div style={styles.freeCard}>
            <div style={styles.planTop}>
              <span
                style={{
                  ...styles.planName,
                  color: "#aaa7bb",
                }}
              >
                STARTER
              </span>
            </div>

            <div style={styles.price}>
              <span style={styles.amount}>₹0</span>

              <span
                style={{
                  ...styles.duration,
                  color: "#aaa7bb",
                }}
              >
                forever
              </span>
            </div>

            <p style={styles.subtitle}>
              Everything you need to start building your
              first daily streak.
            </p>

            <div style={styles.divider} />

            <ul style={styles.featureList}>
              {FREE_FEATURES.map((item) => (
                <li key={item} style={styles.feature}>
                  <span
                    style={{
                      ...styles.check,
                      background: "#30303d",
                      color: "#aaa7bb",
                    }}
                  >
                    <Check size={13} strokeWidth={3} />
                  </span>

                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <Link href="/" style={styles.freeButton}>
              Continue with Free
            </Link>
          </div>

        </section>
      </div>

      {/* SPINNER ANIMATION */}

      <style>{`
        @keyframes pricingSpin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        * {
          box-sizing: border-box;
        }

        @media (max-width: 480px) {
          .pricing-mobile {
            font-size: 12px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          * {
            scroll-behavior: auto !important;
          }
        }
      `}</style>
      <SiteFooter />
    </main>
  );
}
