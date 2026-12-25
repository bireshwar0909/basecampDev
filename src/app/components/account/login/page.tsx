"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";

const ROUTES = {
  home: "/",
  signup: "/components/account/signup",
  forgotPassword: "/components/account/forgotpassword",
  tour: "/components/explore/showprofiles",
  apiLogin: "/api/account/login",
};

const FLOATING_ICONS = [
  { label: "</>", top: "14%", left: "6%", delay: "0s", duration: "4.6s", color: "text-cyan-300/70 border-cyan-400/20 bg-cyan-500/5" },
  { label: "{ }", top: "22%", right: "7%", delay: "0.7s", duration: "5.2s", color: "text-violet-300/70 border-violet-400/20 bg-violet-500/5" },
  { label: "TS", bottom: "22%", left: "8%", delay: "1.2s", duration: "4.9s", color: "text-blue-300/70 border-blue-400/20 bg-blue-500/5" },
  { label: "Git", top: "66%", right: "8%", delay: "0.4s", duration: "5.5s", color: "text-orange-300/70 border-orange-400/20 bg-orange-500/5" },
  { label: "DB", top: "48%", left: "4%", delay: "1.6s", duration: "4.3s", color: "text-emerald-300/70 border-emerald-400/20 bg-emerald-500/5" },
  { label: "API", bottom: "16%", right: "18%", delay: "0.9s", duration: "5.0s", color: "text-pink-300/70 border-pink-400/20 bg-pink-500/5" },
];

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [mounted, setMounted] = useState(false);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    const savedEmail = sessionStorage.getItem("pendingVerifyEmail");
    if (savedEmail) {
      setEmail(savedEmail);
    }
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mounted) return;
    const x = (e.clientX / window.innerWidth - 0.5) * 18;
    const y = (e.clientY / window.innerHeight - 0.5) * 18;
    setMouseOffset({ x, y });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setError("Email and password are required.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(
        ROUTES.apiLogin,
        {
          email: normalizedEmail,
          password,
        },
        { withCredentials: true }
      );

      sessionStorage.removeItem("pendingVerifyEmail");

      const username: string | undefined = response.data?.user?.username;
      setSuccessMessage(response.data?.message || "Login successful.");

      const destination = username
        ? `/components/explore/public-view/${encodeURIComponent(username)}/form`
        : ROUTES.tour;

      setTimeout(() => {
        router.push(destination);
      }, 600);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.error || "Invalid email or password.");
      } else {
        setError("Something went wrong while logging in.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const activeOffset = mounted ? mouseOffset : { x: 0, y: 0 };

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-screen overflow-x-hidden bg-[#070b14] text-slate-100 selection:bg-cyan-500/30"
    >
      {/* Top Accent Bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-slate-800/70">
        <div className="h-full w-2/3 bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500" />
      </div>

      {/* Background Shapes & Floating Coding Icons */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl transition-transform duration-300"
          style={{
            transform: `translate3d(${activeOffset.x * -1.2}px, ${activeOffset.y * -1.2}px, 0)`,
          }}
        />
        <div
          className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl transition-transform duration-300"
          style={{
            transform: `translate3d(${activeOffset.x * 1.4}px, ${activeOffset.y * 1.4}px, 0)`,
          }}
        />
        <div
          className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-fuchsia-500/10 blur-3xl transition-transform duration-300"
          style={{
            transform: `translate3d(${activeOffset.x * 0.8}px, ${activeOffset.y * -0.8}px, 0)`,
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
              transform: `translate3d(${activeOffset.x * ((i % 3) + 0.5) * 0.35}px, ${activeOffset.y * ((i % 2) + 0.5) * 0.35}px, 0)`,
            }}
          >
            {icon.label}
          </div>
        ))}
      </div>

      {/* Header */}
      <header className="relative z-20 flex items-center justify-between px-6 py-5 md:px-12">
        <Link
          href={ROUTES.home}
          className="flex items-center gap-2 font-bold tracking-tight text-white transition-opacity hover:opacity-90"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500 text-xs font-black text-slate-950">
            PP
          </span>
          <span>basecampDev</span>
        </Link>

        <div className="flex items-center gap-3 text-sm">
          <Link
            href={ROUTES.tour}
            className="rounded-lg border border-slate-700/70 bg-slate-900/70 px-3.5 py-1.5 text-slate-300 backdrop-blur-md transition-colors hover:border-cyan-400/60 hover:text-white"
          >
            Take a Tour
          </Link>
          <Link
            href={ROUTES.signup}
            className="rounded-lg bg-cyan-400/15 px-3.5 py-1.5 font-semibold text-cyan-200 ring-1 ring-cyan-400/30 transition-colors hover:bg-cyan-400/25"
          >
            Sign Up
          </Link>
        </div>
      </header>

      {/* Login Card */}
      <main className="relative z-20 flex min-h-[calc(100vh-84px)] items-center justify-center px-6 py-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/85 p-7 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-9">
          <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs tracking-wider text-cyan-300">
            02 / WELCOME BACK
          </span>

          <h1 className="mt-4 bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl">
            Log In.
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in with your verified email to edit your profile, projects, and
            certificates.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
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
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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
              {submitting ? "Logging In..." : "Log In"}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-slate-800/80 pt-5 text-xs text-slate-400">
            <span>Trouble signing in?</span>
            <Link
              href={ROUTES.forgotPassword}
              className="font-semibold text-cyan-300 hover:text-cyan-200"
            >
              Forgot password? →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}