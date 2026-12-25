"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";

const ROUTES = {
  home: "/",
  main: "/components/explore/main",
  login: "/components/account/login",
  tour: "/components/explore/showprofiles",
  verifyNotice: "/components/account/email-verification",
  apiSignup: "/api/account/signup",
};

const FLOATING_ICONS = [
  { label: "</>", top: "14%", left: "6%", delay: "0s", duration: "4.6s", color: "text-cyan-300/70 border-cyan-400/20 bg-cyan-500/5" },
  { label: "{ }", top: "22%", right: "7%", delay: "0.7s", duration: "5.2s", color: "text-violet-300/70 border-violet-400/20 bg-violet-500/5" },
  { label: "TS", bottom: "22%", left: "8%", delay: "1.2s", duration: "4.9s", color: "text-blue-300/70 border-blue-400/20 bg-blue-500/5" },
  { label: "Git", top: "66%", right: "8%", delay: "0.4s", duration: "5.5s", color: "text-orange-300/70 border-orange-400/20 bg-orange-500/5" },
  { label: "DB", top: "48%", left: "4%", delay: "1.6s", duration: "4.3s", color: "text-emerald-300/70 border-emerald-400/20 bg-emerald-500/5" },
  { label: "API", bottom: "16%", right: "18%", delay: "0.9s", duration: "5.0s", color: "text-pink-300/70 border-pink-400/20 bg-pink-500/5" },
];

export default function SignupPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mounted) return;
    const x = (e.clientX / window.innerWidth - 0.5) * 18;
    const y = (e.clientY / window.innerHeight - 0.5) * 18;
    setMouseOffset({ x, y });
  };

  const mx = mounted ? mouseOffset.x : 0;
  const my = mounted ? mouseOffset.y : 0;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmedUsername = username.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedUsername || !trimmedEmail || !password || !confirmPassword) {
      setError("Please fill in username, email, password, and confirm password.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(
        ROUTES.apiSignup,
        {
          username: trimmedUsername,
          email: trimmedEmail,
          password,
          confirmPassword,
        },
        { withCredentials: true }
      );

      const savedEmail = response.data?.user?.email || trimmedEmail;
      if (typeof window !== "undefined") {
        sessionStorage.setItem("pendingVerifyEmail", savedEmail);
      }

      setSuccessMessage(
        response.data?.message ||
          "Account created! Redirecting to verification..."
      );

      setTimeout(() => {
        router.push(ROUTES.verifyNotice);
      }, 900);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error || "Could not create your account."
        );
      } else {
        setError("Something went wrong while signing up.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-screen overflow-x-hidden bg-[#070b14] text-slate-100 selection:bg-cyan-500/30"
    >
      {/* Top Accent Bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-slate-800/70">
        <div className="h-full w-1/3 bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500" />
      </div>

      {/* Background Shapes & Bouncing Coding Icons (behind content) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl transition-transform duration-300"
          style={{
            transform: `translate3d(${mx * -1.2}px, ${my * -1.2}px, 0)`,
          }}
        />
        <div
          className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl transition-transform duration-300"
          style={{
            transform: `translate3d(${mx * 1.4}px, ${my * 1.4}px, 0)`,
          }}
        />
        <div
          className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-fuchsia-500/10 blur-3xl transition-transform duration-300"
          style={{
            transform: `translate3d(${mx * 0.8}px, ${my * -0.8}px, 0)`,
          }}
        />

        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b22_1px,transparent_1px),linear-gradient(to_bottom,#1e293b22_1px,transparent_1px)] bg-[size:48px_48px]" />

        {FLOATING_ICONS.map((icon, i) => (
          <div
            key={icon.label}
            className={`pp-float absolute flex h-11 w-11 md:h-12 md:w-12 items-center justify-center rounded-2xl border font-mono text-xs font-bold opacity-55 backdrop-blur-sm ${icon.color}`}
            style={{
              top: icon.top,
              left: icon.left,
              right: icon.right,
              bottom: icon.bottom,
              animationDelay: icon.delay,
              animationDuration: icon.duration,
              transform: `translate3d(${mx * ((i % 3) + 0.5) * 0.35}px, ${my * ((i % 2) + 0.5) * 0.35}px, 0)`,
            }}
          >
            {icon.label}
          </div>
        ))}
      </div>

      {/* Header */}
      <header className="relative z-20 flex items-center justify-between px-6 py-5 md:px-12">
        <Link
          href={ROUTES.main}
          className="flex items-center gap-2 font-bold tracking-tight text-white transition-opacity hover:opacity-90"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500 text-xs font-black text-slate-950">
            PP
          </span>
          <span>BasecampDev</span>
        </Link>

        <div className="flex items-center gap-3 text-sm">
          <Link
            href={ROUTES.tour}
            className="rounded-lg border border-slate-700/70 bg-slate-900/70 px-3.5 py-1.5 text-slate-300 backdrop-blur-md transition-colors hover:border-cyan-400/60 hover:text-white"
          >
            Take a Tour
          </Link>
          <Link
            href={ROUTES.login}
            className="rounded-lg bg-cyan-400/15 px-3.5 py-1.5 font-semibold text-cyan-200 ring-1 ring-cyan-400/30 transition-colors hover:bg-cyan-400/25"
          >
            Visiting again? Log yourself in
          </Link>
        </div>
      </header>

      {/* Signup Card */}
      <main className="relative z-20 flex min-h-[calc(100vh-84px)] items-center justify-center px-6 py-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/85 p-7 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-9">
          <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs tracking-wider text-cyan-300">
            01 / CREATE ACCOUNT
          </span>

          <h1 className="mt-4 bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl">
            Build Your Hub.
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Start with your credentials. Verify your email, log in, and add your
            profile, projects, and certificates.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {/* Username */}
            <div>
              <label
                htmlFor="username"
                className="block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. aarav_dev"
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#050811]/90 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              />
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#050811]/90 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#050811]/90 px-4 py-3 pr-16 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 font-mono text-xs text-slate-400 hover:text-cyan-300"
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Confirm Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#050811]/90 px-4 py-3 pr-16 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 font-mono text-xs text-slate-400 hover:text-cyan-300"
                >
                  {showConfirmPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
                {error}
              </div>
            )}

            {successMessage && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-200">
                {successMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-slate-800/80 pt-5 text-xs text-slate-400">
            <span>Visiting again?</span>
            <Link
              href={ROUTES.login}
              className="font-semibold text-cyan-300 hover:text-cyan-200"
            >
              Log yourself in →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}