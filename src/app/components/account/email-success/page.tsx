"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";

const ROUTES = {
  home: "/",
  login: "/components/account/login",
  signup: "/components/account/signup",
  verifyApi: "/api/account/email-success",
};

const FLOATING_ICONS = [
  { label: "</>", top: "14%", left: "6%", delay: "0s", duration: "4.6s", color: "text-cyan-300/70 border-cyan-400/20 bg-cyan-500/5" },
  { label: "{ }", top: "22%", right: "7%", delay: "0.7s", duration: "5.2s", color: "text-violet-300/70 border-violet-400/20 bg-violet-500/5" },
  { label: "TS", bottom: "22%", left: "8%", delay: "1.2s", duration: "4.9s", color: "text-blue-300/70 border-blue-400/20 bg-blue-500/5" },
  { label: "Git", top: "66%", right: "8%", delay: "0.4s", duration: "5.5s", color: "text-orange-300/70 border-orange-400/20 bg-orange-500/5" },
  { label: "DB", top: "48%", left: "4%", delay: "1.6s", duration: "4.3s", color: "text-emerald-300/70 border-emerald-400/20 bg-emerald-500/5" },
  { label: "API", bottom: "16%", right: "18%", delay: "0.9s", duration: "5.0s", color: "text-pink-300/70 border-pink-400/20 bg-pink-500/5" },
];

export default function EmailVerifiedPage() {
  const [token, setToken] = useState("");
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [mounted, setMounted] = useState(false);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });

  const verifyUserEmail = async (tokenToVerify: string) => {
    setLoading(true);
    setError("");

    try {
      await axios.post(ROUTES.verifyApi, {
        token: tokenToVerify,
      });
      setVerified(true);
      try {
        sessionStorage.removeItem("pendingVerifyEmail");
      } catch {
        // Ignore storage errors
      }
    } catch (err: unknown) {
      setVerified(false);
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error ||
            err.message ||
            "Email verification failed. The token may be invalid or expired."
        );
        console.log(err.response?.data || err.message);
      } else if (err instanceof Error) {
        setError(err.message);
        console.log(err.message);
      } else {
        setError(
          "Email verification failed. The token may be invalid or expired."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get("token") || "";
    setToken(urlToken);
  }, []);

  useEffect(() => {
    if (token.length > 0) {
      verifyUserEmail(token);
    }
  }, [token]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mounted) return;
    const x = (e.clientX / window.innerWidth - 0.5) * 18;
    const y = (e.clientY / window.innerHeight - 0.5) * 18;
    setMouseOffset({ x, y });
  };

  const mx = mounted ? mouseOffset.x : 0;
  const my = mounted ? mouseOffset.y : 0;

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-screen overflow-x-hidden bg-[#070b14] text-slate-100 selection:bg-cyan-500/30"
    >
      {/* Top Accent Bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-slate-800/70">
        <div className="h-full w-full bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500" />
      </div>

      {/* Background Shapes & Floating Coding Icons */}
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
          href={ROUTES.home}
          className="flex items-center gap-2 font-bold tracking-tight text-white transition-opacity hover:opacity-90"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500 text-xs font-black text-slate-950">
            BD
          </span>
          <span>basecampDev</span>
        </Link>

        <Link
          href={ROUTES.login}
          className="rounded-lg bg-cyan-400/15 px-3.5 py-1.5 text-sm font-semibold text-cyan-200 ring-1 ring-cyan-400/30 transition-colors hover:bg-cyan-400/25"
        >
          Log In
        </Link>
      </header>

      {/* Main Card */}
      <main className="relative z-20 flex min-h-[calc(100vh-84px)] items-center justify-center px-6 py-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/85 p-7 text-center shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-9">
          {loading && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
              </div>
              <span className="mt-5 inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs tracking-wider text-cyan-300">
                03 / VERIFYING
              </span>
              <h1 className="mt-4 bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
                Verifying your email...
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Please wait a moment while we confirm your basecampDev account.
              </p>
            </>
          )}

          {!loading && verified && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/15 text-2xl font-bold text-emerald-300">
                ✓
              </div>
              <span className="mt-5 inline-block rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 font-mono text-xs tracking-wider text-emerald-300">
                03 / VERIFIED
              </span>
              <h1 className="mt-4 bg-gradient-to-r from-emerald-300 via-cyan-300 to-indigo-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
                Email Verification Successful
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Your email address has been verified. You can now log in to your
                basecampDev account.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={ROUTES.login}
                  className="flex-1 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  Log In
                </Link>

                <Link
                  href={ROUTES.home}
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-5 py-3.5 text-sm font-bold text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-white"
                >
                  Welcome Page
                </Link>
              </div>
            </>
          )}

          {!loading && error && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-2xl font-bold text-rose-300">
                !
              </div>
              <span className="mt-5 inline-block rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1 font-mono text-xs tracking-wider text-rose-300">
                VERIFICATION ERROR
              </span>
              <h1 className="mt-4 bg-gradient-to-r from-rose-300 via-orange-300 to-amber-300 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
                Verification Failed
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {error}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={ROUTES.signup}
                  className="flex-1 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  Back to Sign Up
                </Link>

                <Link
                  href={ROUTES.login}
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-5 py-3.5 text-sm font-bold text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-white"
                >
                  Log In
                </Link>
              </div>
            </>
          )}

          {!loading && !verified && !error && !token && (
            <>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-600/40 bg-slate-800/60 text-2xl font-bold text-slate-300">
                ?
              </div>
              <span className="mt-5 inline-block rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 font-mono text-xs tracking-wider text-slate-300">
                MISSING TOKEN
              </span>
              <h1 className="mt-4 bg-gradient-to-r from-slate-100 via-cyan-200 to-indigo-300 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
                No verification token found
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Please open the verification link directly from your email
                inbox.
              </p>
              <div className="mt-8">
                <Link
                  href={ROUTES.login}
                  className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  Log In
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}