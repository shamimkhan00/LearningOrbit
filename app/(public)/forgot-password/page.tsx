"use client";

import Link from "next/link";
import { signInWithCustomToken, type AuthError } from "firebase/auth";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";

import { useAuthUser } from "@/app/hooks/use-auth-user";
import { auth } from "@/lib/firebase";

type Step = "email" | "otp";

type SendOtpResponse = {
  message?: string;
  challengeToken?: string;
  expiresInMinutes?: number;
};

type ResetPasswordResponse = {
  message?: string;
  customToken?: string;
};

const inputStyle = {
  width: "100%",
  background: "rgba(8,14,25,0.7)",
  border: "1px solid rgba(66,214,160,0.22)",
  borderRadius: "10px",
  padding: "0.75rem 0.875rem 0.75rem 2.75rem",
  color: "#edf4ff",
  fontSize: "0.9rem",
  outline: "none",
  boxSizing: "border-box" as const,
  transition: "border-color 0.15s",
};

const labelStyle = {
  display: "block",
  color: "#91a2ba",
  fontSize: "0.8rem",
  fontWeight: 600,
  marginBottom: "0.5rem",
  letterSpacing: "0.02em",
};

function FieldIcon({ path }: { path: string }) {
  return (
    <span
      style={{
        position: "absolute",
        left: "14px",
        top: "50%",
        transform: "translateY(-50%)",
        color: "#64748b",
        pointerEvents: "none",
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" width="16" height="16">
        <path
          d={path}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function Spinner({ dark = false }: { dark?: boolean }) {
  const strokeColor = dark ? "#080e19" : "#edf4ff";
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      width="16"
      height="16"
      aria-hidden="true"
      style={{ animation: "spin 0.8s linear infinite" }}
    >
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke={strokeColor}
        strokeOpacity="0.25"
        strokeWidth="2.5"
      />
      <path
        d="M12 2a10 10 0 0110 10"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "8px",
        background: "rgba(239,68,68,0.1)",
        border: "1px solid rgba(239,68,68,0.28)",
        borderRadius: "8px",
        padding: "0.65rem 0.875rem",
        marginTop: "1rem",
      }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        width="15"
        height="15"
        style={{ flexShrink: 0, marginTop: "1px" }}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" stroke="#EF4444" strokeWidth="1.8" />
        <line
          x1="12"
          y1="8"
          x2="12"
          y2="12"
          stroke="#EF4444"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <line
          x1="12"
          y1="16"
          x2="12.01"
          y2="16"
          stroke="#EF4444"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <p style={{ color: "#FCA5A5", fontSize: "0.82rem", lineHeight: 1.45 }}>
        {message}
      </p>
    </div>
  );
}

export default function Page() {
  const router = useRouter();
  const { loading, user } = useAuthUser();
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [challengeToken, setChallengeToken] = useState("");
  const [step, setStep] = useState<Step>("email");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/");
    }
  }, [loading, router, user]);

  const handleOtpChange = (idx: number, val: string) => {
    const digit = val.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[idx] = digit;
    setOtp(next);
    if (digit && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(""));
      otpRefs.current[5]?.focus();
      e.preventDefault();
    }
  };

  const otpString = otp.join("");

  const handleSendOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsSendingOtp(true);

    try {
      const response = await fetch("/api/auth/email-otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const payload = (await response.json()) as SendOtpResponse;

      if (!response.ok) {
        throw new Error(payload.message || "Unable to send OTP.");
      }

      if (!payload.challengeToken) {
        throw new Error("OTP was sent, but no session was returned.");
      }

      setChallengeToken(payload.challengeToken);
      setStep("otp");
      setSuccessMessage(
        payload.message ||
          `OTP sent to your inbox. It expires in ${payload.expiresInMinutes ?? 10} minutes.`,
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to send OTP.",
      );
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleResetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsResetting(true);

    try {
      const response = await fetch("/api/auth/forgot-password/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          newPassword,
          otp: otpString,
          challengeToken,
        }),
      });

      const payload = (await response.json()) as ResetPasswordResponse;

      if (!response.ok) {
        throw new Error(payload.message || "Password reset failed.");
      }

      if (!payload.customToken) {
        throw new Error("Reset succeeded but no token was returned.");
      }

      await signInWithCustomToken(auth, payload.customToken);
      router.replace("/");
    } catch (error) {
      const authError = error as AuthError;
      setErrorMessage(authError.message || "Unable to reset password.");
    } finally {
      setIsResetting(false);
    }
  };

  const handleChangeEmail = () => {
    setStep("email");
    setOtp(["", "", "", "", "", ""]);
    setNewPassword("");
    setChallengeToken("");
    setErrorMessage("");
    setSuccessMessage("");
  };

  const isBusy = isSendingOtp || isResetting;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#080e19",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1.5rem",
        fontFamily:
          "var(--font-inter, 'Inter', 'Segoe UI', system-ui, sans-serif)",
      }}
    >
      {/* Subtle emerald orbit background */}
      <svg
        style={{
          position: "fixed",
          inset: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          opacity: 0.45,
        }}
        viewBox="0 0 900 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="fpGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#42d6a0" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#080e19" stopOpacity="0" />
          </radialGradient>
          <style>{`
            @keyframes orbitFp{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
            .fp-dot1{transform-box:fill-box;transform-origin:center;animation:orbitFp 22s linear infinite}
            .fp-dot2{transform-box:fill-box;transform-origin:center;animation:orbitFp 14s linear infinite reverse}
            @media(prefers-reduced-motion:reduce){.fp-dot1,.fp-dot2{animation:none}}
          `}</style>
        </defs>
        <circle
          r="380"
          cx="450"
          cy="450"
          fill="none"
          stroke="#42d6a0"
          strokeOpacity="0.08"
          strokeWidth="1"
        />
        <circle
          r="250"
          cx="450"
          cy="450"
          fill="none"
          stroke="#42d6a0"
          strokeOpacity="0.08"
          strokeWidth="1"
        />
        <g className="fp-dot1">
          <circle r="4" cx="830" cy="450" fill="#42d6a0" fillOpacity="0.55" />
        </g>
        <g className="fp-dot2">
          <circle r="3" cx="700" cy="450" fill="#42d6a0" fillOpacity="0.45" />
        </g>
        <circle r="320" cx="450" cy="450" fill="url(#fpGlow)" />
      </svg>

      <div
        style={{
          width: "100%",
          maxWidth: "440px",
          position: "relative",
          zIndex: 10,
        }}
      >
        {/* Logo */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginBottom: "2.25rem",
          }}
        >
          <Link
            href="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
            }}
            aria-label="LearningOrbit home"
          >
            <img
              src="/web-app-manifest-512x512.png"
              alt="LearningOrbit logo"
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "10px",
                objectFit: "cover",
                flexShrink: 0,
                boxShadow: "0 0 20px rgba(66,214,160,0.28)",
              }}
            />
            <span
              style={{
                fontWeight: 700,
                fontSize: "1.15rem",
                letterSpacing: "-0.02em",
                color: "#edf4ff",
              }}
            >
              LearningOrbit
            </span>
          </Link>
        </div>

        {/* Card */}
        <div
          style={{
            background: "rgba(15,24,41,0.82)",
            border: "1px solid rgba(66,214,160,0.18)",
            borderRadius: "18px",
            padding: "2.25rem 2rem",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            boxShadow:
              "0 25px 50px rgba(0,0,0,0.45), 0 0 0 1px rgba(66,214,160,0.06)",
          }}
        >
          {loading ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "12px",
                padding: "2rem 0",
              }}
            >
              <Spinner />
              <p
                style={{
                  color: "#91a2ba",
                  fontSize: "0.78rem",
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                }}
              >
                Loading...
              </p>
            </div>
          ) : (
            <>
              {/* Step Indicator */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  marginBottom: "1.75rem",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <div
                    style={{
                      width: "24px",
                      height: "24px",
                      borderRadius: "50%",
                      background: "#42d6a0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {step === "otp" ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        width="12"
                        height="12"
                        aria-hidden="true"
                      >
                        <path
                          d="M20 6L9 17l-5-5"
                          stroke="#080e19"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <span
                        style={{
                          color: "#080e19",
                          fontSize: "0.72rem",
                          fontWeight: 800,
                        }}
                      >
                        1
                      </span>
                    )}
                  </div>
                  <span
                    style={{
                      color: step === "email" ? "#edf4ff" : "#91a2ba",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                    }}
                  >
                    Email
                  </span>
                </div>

                <div
                  style={{
                    flex: 1,
                    height: "1px",
                    background:
                      step === "otp"
                        ? "rgba(66,214,160,0.5)"
                        : "rgba(66,214,160,0.16)",
                  }}
                />

                <div
                  style={{ display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <div
                    style={{
                      width: "24px",
                      height: "24px",
                      borderRadius: "50%",
                      background:
                        step === "otp" ? "#42d6a0" : "rgba(66,214,160,0.1)",
                      border:
                        step === "otp"
                          ? "none"
                          : "1px solid rgba(66,214,160,0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        color: step === "otp" ? "#080e19" : "#64748b",
                        fontSize: "0.72rem",
                        fontWeight: 800,
                      }}
                    >
                      2
                    </span>
                  </div>
                  <span
                    style={{
                      color: step === "otp" ? "#edf4ff" : "#64748b",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                    }}
                  >
                    New password
                  </span>
                </div>
              </div>

              {/* Heading */}
              <div style={{ marginBottom: "1.5rem" }}>
                <h1
                  style={{
                    color: "#edf4ff",
                    fontSize: "1.5rem",
                    fontWeight: 800,
                    letterSpacing: "-0.03em",
                    marginBottom: "0.4rem",
                  }}
                >
                  {step === "email" ? "Forgot password?" : "Reset your password"}
                </h1>
                <p style={{ color: "#91a2ba", fontSize: "0.875rem" }}>
                  {step === "email"
                    ? "Enter your email and we'll send a 6-digit verification code"
                    : `We sent a 6-digit code to ${email}`}
                </p>
              </div>

              <form
                onSubmit={step === "email" ? handleSendOtp : handleResetPassword}
                noValidate
              >
                {/* Email field */}
                <div style={{ marginBottom: step === "otp" ? "1.1rem" : "0.25rem" }}>
                  <label htmlFor="reset-email" style={labelStyle}>
                    Email address
                  </label>
                  <div style={{ position: "relative" }}>
                    <FieldIcon path="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6" />
                    <input
                      id="reset-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      disabled={step === "otp"}
                      autoComplete="email"
                      style={{
                        ...inputStyle,
                        opacity: step === "otp" ? 0.65 : 1,
                        cursor: step === "otp" ? "not-allowed" : "text",
                      }}
                      onFocus={(e) =>
                        (e.target.style.borderColor = "rgba(66,214,160,0.65)")
                      }
                      onBlur={(e) =>
                        (e.target.style.borderColor = "rgba(66,214,160,0.22)")
                      }
                    />
                  </div>
                </div>

                {/* OTP & New Password Step */}
                {step === "otp" && (
                  <>
                    {successMessage && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "8px",
                          background: "rgba(66,214,160,0.1)",
                          border: "1px solid rgba(66,214,160,0.28)",
                          borderRadius: "8px",
                          padding: "0.65rem 0.875rem",
                          marginBottom: "1.25rem",
                        }}
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          width="15"
                          height="15"
                          style={{ flexShrink: 0, marginTop: "1px" }}
                          aria-hidden="true"
                        >
                          <path
                            d="M22 11.08V12a10 10 0 11-5.93-9.14"
                            stroke="#42d6a0"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M22 4L12 14.01l-3-3"
                            stroke="#42d6a0"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <p
                          style={{
                            color: "#86efca",
                            fontSize: "0.82rem",
                            lineHeight: 1.45,
                          }}
                        >
                          {successMessage}
                        </p>
                      </div>
                    )}

                    {/* 6-digit OTP boxes */}
                    <div style={{ marginBottom: "1.25rem" }}>
                      <label style={{ ...labelStyle, marginBottom: "0.65rem" }}>
                        Enter 6-digit code
                      </label>
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          justifyContent: "center",
                        }}
                        onPaste={handleOtpPaste}
                      >
                        {otp.map((digit, idx) => (
                          <input
                            key={idx}
                            ref={(el) => {
                              otpRefs.current[idx] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) =>
                              handleOtpChange(idx, e.target.value)
                            }
                            onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                            aria-label={`OTP digit ${idx + 1}`}
                            style={{
                              width: "46px",
                              height: "54px",
                              textAlign: "center",
                              fontSize: "1.4rem",
                              fontWeight: 700,
                              background: "rgba(8,14,25,0.7)",
                              border: digit
                                ? "1px solid rgba(66,214,160,0.65)"
                                : "1px solid rgba(66,214,160,0.2)",
                              borderRadius: "10px",
                              color: "#edf4ff",
                              outline: "none",
                              caretColor: "#42d6a0",
                              transition: "border-color 0.15s",
                            }}
                            onFocus={(e) =>
                              (e.target.style.borderColor =
                                "rgba(66,214,160,0.8)")
                            }
                            onBlur={(e) =>
                              (e.target.style.borderColor = digit
                                ? "rgba(66,214,160,0.65)"
                                : "rgba(66,214,160,0.2)")
                            }
                          />
                        ))}
                      </div>
                    </div>

                    {/* New Password */}
                    <div style={{ marginBottom: "0.5rem" }}>
                      <label htmlFor="new-password" style={labelStyle}>
                        New password{" "}
                        <span style={{ color: "#64748b", fontWeight: 400 }}>
                          (min. 6 characters)
                        </span>
                      </label>
                      <div style={{ position: "relative" }}>
                        <FieldIcon path="M21 2H3v16h18V2zM7 11V7a5 5 0 0110 0v4" />
                        <input
                          id="new-password"
                          type={showPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="••••••••"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          style={{ ...inputStyle, paddingRight: "2.75rem" }}
                          onFocus={(e) =>
                            (e.target.style.borderColor =
                              "rgba(66,214,160,0.65)")
                          }
                          onBlur={(e) =>
                            (e.target.style.borderColor =
                              "rgba(66,214,160,0.22)")
                          }
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                          style={{
                            position: "absolute",
                            right: "12px",
                            top: "50%",
                            transform: "translateY(-50%)",
                            background: "none",
                            border: "none",
                            color: "#64748b",
                            cursor: "pointer",
                            padding: "4px",
                            display: "flex",
                            alignItems: "center",
                          }}
                        >
                          {showPassword ? (
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              width="16"
                              height="16"
                            >
                              <path
                                d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <line
                                x1="1"
                                y1="1"
                                x2="23"
                                y2="23"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                              />
                            </svg>
                          ) : (
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              width="16"
                              height="16"
                            >
                              <path
                                d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <circle
                                cx="12"
                                cy="12"
                                r="3"
                                stroke="currentColor"
                                strokeWidth="1.8"
                              />
                            </svg>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Password strength bar */}
                    {newPassword.length > 0 && (
                      <div
                        style={{ marginTop: "0.5rem", marginBottom: "0.25rem" }}
                      >
                        <div
                          style={{
                            height: "3px",
                            borderRadius: "2px",
                            background: "rgba(66,214,160,0.12)",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              height: "100%",
                              borderRadius: "2px",
                              width:
                                newPassword.length < 6
                                  ? "33%"
                                  : newPassword.length < 10
                                    ? "66%"
                                    : "100%",
                              background:
                                newPassword.length < 6
                                  ? "#EF4444"
                                  : newPassword.length < 10
                                    ? "#F59E0B"
                                    : "#42d6a0",
                              transition: "width 0.3s, background 0.3s",
                            }}
                          />
                        </div>
                        <p
                          style={{
                            color:
                              newPassword.length < 6
                                ? "#EF4444"
                                : newPassword.length < 10
                                  ? "#F59E0B"
                                  : "#42d6a0",
                            fontSize: "0.72rem",
                            marginTop: "4px",
                          }}
                        >
                          {newPassword.length < 6
                            ? "Too short"
                            : newPassword.length < 10
                              ? "Good"
                              : "Strong"}
                        </p>
                      </div>
                    )}
                  </>
                )}

                {errorMessage && <ErrorAlert message={errorMessage} />}

                {/* Primary Submit Button */}
                <button
                  type="submit"
                  disabled={
                    isBusy || (step === "otp" && otpString.length < 6)
                  }
                  style={{
                    width: "100%",
                    marginTop: "1.5rem",
                    background:
                      isBusy || (step === "otp" && otpString.length < 6)
                        ? "rgba(66,214,160,0.4)"
                        : "#42d6a0",
                    color: "#080e19",
                    border: "none",
                    borderRadius: "10px",
                    padding: "0.85rem",
                    fontWeight: 700,
                    fontSize: "0.95rem",
                    letterSpacing: "-0.01em",
                    cursor:
                      isBusy || (step === "otp" && otpString.length < 6)
                        ? "not-allowed"
                        : "pointer",
                    boxShadow:
                      isBusy || (step === "otp" && otpString.length < 6)
                        ? "none"
                        : "0 0 24px rgba(66,214,160,0.28)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  {isBusy && <Spinner dark />}
                  {step === "email"
                    ? isSendingOtp
                      ? "Sending code…"
                      : "Send verification code"
                    : isResetting
                      ? "Resetting password…"
                      : "Reset password"}
                </button>

                {/* Change Email Button */}
                {step === "otp" && (
                  <button
                    type="button"
                    onClick={handleChangeEmail}
                    disabled={isBusy}
                    style={{
                      width: "100%",
                      marginTop: "0.75rem",
                      background: "transparent",
                      color: "#91a2ba",
                      border: "1px solid rgba(66,214,160,0.2)",
                      borderRadius: "10px",
                      padding: "0.75rem",
                      fontWeight: 600,
                      fontSize: "0.85rem",
                      cursor: isBusy ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      width="14"
                      height="14"
                      aria-hidden="true"
                    >
                      <path
                        d="M19 12H5M12 19l-7-7 7-7"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Change email
                  </button>
                )}
              </form>
            </>
          )}
        </div>

        {/* Footer Link */}
        <p
          style={{
            textAlign: "center",
            marginTop: "1.5rem",
            color: "#64748b",
            fontSize: "0.875rem",
          }}
        >
          Remember your password?{" "}
          <Link
            href="/sign-in"
            style={{
              color: "#42d6a0",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Sign in →
          </Link>
        </p>
      </div>
    </div>
  );
}