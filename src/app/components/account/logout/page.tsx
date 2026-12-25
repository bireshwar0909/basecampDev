"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";

const ROUTES = {
  home: "/",
  login: "/components/account/login",
  logoutApi: "/api/account/logout",
};

const SAD_SHAPES = [
  {
    label: ":(",
    shape: "rounded-full",
    top: "14%",
    left: "6%",
    delay: "0s",
    duration: "4.8s",
    color: "text-slate-300/75 border-slate-500/30 bg-slate-800/40",
  },
  {
    label: "EOF",
    shape: "rounded-2xl",
    top: "24%",
    right: "7%",
    delay: "0.7s",
    duration: "5.4s",
    color: "text-indigo-300/70 border-indigo-400/25 bg-indigo-950/40",
  },
  {
    label: "408",
    shape: "rounded-full",
    bottom: "22%",
    left: "8%",
    delay: "1.1s",
    duration: "5.1s",
    color: "text-blue-300/70 border-blue-400/25 bg-blue-950/40",
  },
  {
    label: ";_;",
    shape: "rounded-xl",
    top: "66%",
    right: "9%",
    delay: "0.4s",
    duration: "5.7s",
    color: "text-rose-300/70 border-rose-400/25 bg-rose-950/35",
  },
  {
    label: "null",
    shape: "rounded-2xl",
    top: "48%",
    left: "4%",
    delay: "1.5s",
    duration: "4.6s",
    color: "text-slate-400/75 border-slate-600/30 bg-slate-900/50",
  },
  {
    label: "bye",
    shape: "rounded-full",
    bottom: "16%",
    right: "18%",
    delay: "0.9s",
    duration: "5.2s",
    color: "text-violet-300/70 border-violet-400/25 bg-violet-950/35",
  },
];

export default function LogoutPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mounted) return;
    const x = (e.clientX / window.innerWidth - 0.5) * 16;
    const y = (e.clientY / window.innerHeight - 0.5) * 16;
    setMouseOffset({ x, y });
  };

  const handleLogout = async () => {
    setSubmitting(true);
    setError(null);

    try {
      await axios.post(ROUTES.logoutApi);
      try {
        sessionStorage.removeItem("pendingVerifyEmail");
      } catch {
        // Ignore storage errors
      }
      router.push(ROUTES.home);
      router.refresh();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.error || "Failed to log out. Try again.");
      } else {
        setError("Network error while logging out.");
      }
      setSubmitting(false);
    }
  };

  const mx = mounted ? mouseOffset.x : 0;
  const my = mounted ? mouseOffset.y : 0;

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-screen overflow-x-hidden bg-[#070b14] text-slate-100 selection:bg-rose-500/30"
    >
      {/* Top Progress Accent */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-slate-800/70">
        <div className="h-full w-full bg-gradient-to-r from-slate-500 via-indigo-400 to-rose-400/80" />
      </div>

      {/* Sad Bouncing Shapes Behind Text */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-indigo-500/15 blur-3xl transition-transform duration-300"
          style={{
            transform: `translate3d(${mx * -1.1}px, ${my * -1.1}px, 0)`,
          }}
        />
        <div
          className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-rose-500/10 blur-3xl transition-transform duration-300"
          style={{
            transform: `translate3d(${mx * 1.2}px, ${my * 1.2}px, 0)`,
          }}
        />
        <div
          className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-slate-600/15 blur-3xl transition-transform duration-300"
          style={{
            transform: `translate3d(${mx * 0.7}px, ${my * -0.7}px, 0)`,
          }}
        />

        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b22_1px,transparent_1px),linear-gradient(to_bottom,#1e293b22_1px,transparent_1px)] bg-[size:48px_48px]" />

        {SAD_SHAPES.map((item, i) => (
          <div
            key={item.label}
            className={`pp-sad-bounce ${item.shape} absolute flex h-12 w-12 md:h-14 md:w-14 items-center justify-center border font-mono text-xs font-bold opacity-60 backdrop-blur-sm ${item.color}`}
            style={{
              top: item.top,
              left: item.left,
              right: item.right,
              bottom: item.bottom,
              animationDelay: item.delay,
              animationDuration: item.duration,
              transform: `translate3d(${mx * ((i % 3) + 0.5) * 0.35}px, ${my * ((i % 2) + 0.5) * 0.35}px, 0)`,
            }}
          >
            {item.label}
          </div>
        ))}
      </div>

      {/* Header */}
      <header className="relative z-20 flex items-center justify-between px-6 py-5 md:px-12">
        <Link
          href={ROUTES.home}
          className="flex items-center gap-2 font-bold tracking-tight text-white transition-opacity hover:opacity-90"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-slate-300 to-indigo-400 text-xs font-black text-slate-950">
            BD
          </span>
          <span>basecampDev</span>
        </Link>

        <Link
          href={ROUTES.login}
          className="rounded-lg border border-slate-700 bg-slate-900/80 px-3.5 py-1.5 text-sm font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
        >
          Login
        </Link>
      </header>

      {/* Center Confirmation Card */}
      <main className="relative z-20 flex min-h-[calc(100vh-84px)] items-center justify-center px-6 py-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/85 p-7 text-center shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-9">
          {/* Drooping Frown Badge */}
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/10 text-rose-300">
            <svg
              viewBox="0 0 24 24"
              className="h-9 w-9"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M9 10h.01" />
              <path d="M15 10h.01" />
              <path d="M8.5 16.2c1-1.3 2.2-2 3.5-2s2.5.7 3.5 2" />
            </svg>
          </div>

          <span className="mt-5 inline-block rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 font-mono text-xs tracking-wider text-slate-300">
            SESSION ENDING
          </span>

          <h1 className="mt-4 bg-gradient-to-r from-slate-100 via-indigo-200 to-rose-200 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
            You sure wanna go?
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Sad to see you go
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleLogout}
              disabled={submitting}
              className="flex-1 rounded-xl bg-gradient-to-r from-rose-400 to-indigo-500 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-rose-500/15 transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Logging out..." : "Log Out"}
            </button>

            <Link
              href={ROUTES.home}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-5 py-3.5 text-sm font-bold text-slate-200 transition-colors hover:border-indigo-400/60 hover:text-white"
            >
              Main Page
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}