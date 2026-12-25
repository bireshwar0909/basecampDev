"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";

const ROUTES = {
  signup: "/components/account/signup",
  tour: "/components/explore/showprofiles",
  login: "/components/account/login",
};

const SCROLL_STEPS = [
  {
    id: "welcome",
    badge: "01 / WELCOME",
    title: "Welcome.",
    subtitle: "Your entire developer identity, finally in one place.",
    description:
      "No more hunting for links before an interview or updating three different dashboards every time you ship something new.",
    screenTitle: "basecampdev ~ welcome",
    screenLines: [
      "$ init basecampdev",
      "✓ Loading workspace...",
      "✓ Connecting coding identity...",
      "Ready. Scroll to explore ↓",
    ],
    accent: "from-cyan-400 via-blue-500 to-indigo-500",
    shapeColor: "bg-cyan-400/20 border-cyan-400/50 text-cyan-200",
    scrollPrompt: "Scroll down",
  },
  {
    id: "problem-platforms",
    badge: "02 / THE PROBLEM",
    title: "Juggling platforms is exhausting.",
    subtitle: "GitHub here. LinkedIn there. Certificates buried in your email.",
    description:
      "Keeping GitHub repos, LinkedIn experience, resumes, and PDF certificates aligned across five different sites wastes hours—and recruiters still miss half your work.",
    screenTitle: "scattered-links.warn",
    screenLines: [
      "WARN: github.com/you  -> outdated bio",
      "WARN: linkedin.com    -> missing latest project",
      "WARN: drive/certs     -> broken share link",
      "ERR : resume_final_v9.pdf out of sync",
    ],
    accent: "from-rose-400 via-orange-400 to-amber-400",
    shapeColor: "bg-rose-400/20 border-rose-400/50 text-rose-200",
    scrollPrompt: "Keep scrolling",
  },
  {
    id: "solution-connected",
    badge: "03 / ONE CONNECTED HUB",
    title: "Everything stays together.",
    subtitle: "Resume, experience, projects, and certificates—unified.",
    description:
      "Update your profile details once, add a new project or certificate, and share a single public link that stays live and organized automatically.",
    screenTitle: "basecampdev ~ synced",
    screenLines: [
      "✓ Profile   : GitHub + LinkedIn linked",
      "✓ Projects  : Live repos & demos synced",
      "✓ Certs     : Verified credentials stored",
      "✓ Feedback  : Public or anonymous reviews",
    ],
    accent: "from-emerald-400 via-teal-400 to-cyan-400",
    shapeColor: "bg-emerald-400/20 border-emerald-400/50 text-emerald-200",
    scrollPrompt: "Almost there",
  },
  {
    id: "cta",
    badge: "04 / GET STARTED",
    title: "Ready to build your hub?",
    subtitle: "Create your account, explore the platform, or jump back in.",
    description:
      "Start organizing your projects, certificates, and experience in minutes—and let anyone leave feedback on your public portfolio.",
    screenTitle: "launch.tsx",
    screenLines: [
      "export default function Ready() {",
      "  return <BasecampDev status='live' />;",
      "}",
      "// Choose your next step below ↓",
    ],
    accent: "from-violet-400 via-fuchsia-400 to-pink-400",
    shapeColor: "bg-violet-400/20 border-violet-400/50 text-violet-200",
    scrollPrompt: "You made it!",
  },
];

const FLOATING_ICONS = [
  { label: "</>", top: "14%", left: "6%", delay: "0s", duration: "4.5s", color: "text-cyan-300/70 border-cyan-400/20 bg-cyan-500/5" },
  { label: "{ }", top: "22%", right: "7%", delay: "0.7s", duration: "5.2s", color: "text-violet-300/70 border-violet-400/20 bg-violet-500/5" },
  { label: "TS", bottom: "26%", left: "9%", delay: "1.2s", duration: "4.8s", color: "text-blue-300/70 border-blue-400/20 bg-blue-500/5" },
  { label: "Git", top: "68%", right: "9%", delay: "0.4s", duration: "5.5s", color: "text-orange-300/70 border-orange-400/20 bg-orange-500/5" },
  { label: "DB", top: "48%", left: "4%", delay: "1.6s", duration: "4.2s", color: "text-emerald-300/70 border-emerald-400/20 bg-emerald-500/5" },
  { label: "API", bottom: "18%", right: "20%", delay: "0.9s", duration: "5.0s", color: "text-pink-300/70 border-pink-400/20 bg-pink-500/5" },
];

export default function LandingPage() {
  const [activeStep, setActiveStep] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);

    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(scrollTop / docHeight, 1) : 0;
      setScrollProgress(progress);

      const stepIndex = Math.min(
        SCROLL_STEPS.length - 1,
        Math.floor(progress * SCROLL_STEPS.length)
      );
      setActiveStep(stepIndex);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const x = (e.clientX / window.innerWidth - 0.5) * 20;
    const y = (e.clientY / window.innerHeight - 0.5) * 20;
    setMouseOffset({ x, y });
  };

  const scrollToStep = (index: number) => {
    const el = document.getElementById(`section-${index}`);
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const current = SCROLL_STEPS[activeStep];
  const mx = mounted ? mouseOffset.x : 0;
  const my = mounted ? mouseOffset.y : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative min-h-screen bg-[#070b14] text-slate-100 overflow-x-hidden selection:bg-cyan-500/30"
    >
      {/* Top Scroll Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-slate-800/70">
        <div
          className={`h-full bg-gradient-to-r ${current.accent} transition-all duration-300`}
          style={{ width: `${Math.max(4, scrollProgress * 100)}%` }}
        />
      </div>

      {/* Background Shapes & Bouncing Coding Icons (strictly behind text) */}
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

      {/* Fixed Minimal Header */}
      <header className="fixed top-1 left-0 right-0 z-40 flex items-center justify-between px-6 py-4 md:px-12">
        <div className="flex items-center gap-2 font-bold tracking-tight text-white">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500 text-xs font-black text-slate-950">
            BD
          </span>
          <span>BasecampDev</span>
        </div>

        <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-700/60 bg-slate-900/70 px-3 py-1.5 backdrop-blur-md">
          {SCROLL_STEPS.map((step, idx) => (
            <button
              key={step.id}
              type="button"
              onClick={() => scrollToStep(idx)}
              aria-label={`Go to ${step.title}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                activeStep === idx
                  ? "w-6 bg-cyan-400"
                  : "w-2 bg-slate-600 hover:bg-slate-400"
              }`}
            />
          ))}
        </div>
      </header>

      {/* Scrollable Sections */}
      <main className="relative z-20">
        {SCROLL_STEPS.map((step, idx) => {
          const isLast = idx === SCROLL_STEPS.length - 1;
          const isActive = activeStep === idx;

          return (
            <section
              key={step.id}
              id={`section-${idx}`}
              className="flex min-h-screen flex-col items-center justify-center px-6 py-24 md:flex-row md:gap-12 md:px-16 lg:px-24"
            >
              {/* Left Column: Text Story */}
              <div
                className={`relative z-20 w-full max-w-xl rounded-2xl bg-[#070b14]/65 p-2 sm:p-4 backdrop-blur-[2px] transition-all duration-700 ${
                  isActive
                    ? "translate-y-0 opacity-100"
                    : "translate-y-8 opacity-45"
                }`}
              >
                <span className="inline-block rounded-full border border-slate-700 bg-slate-900/85 px-3 py-1 font-mono text-xs tracking-wider text-cyan-300">
                  {step.badge}
                </span>

                <h1
                  className={`mt-5 bg-gradient-to-r ${step.accent} bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl lg:text-6xl`}
                >
                  {step.title}
                </h1>

                <p className="mt-4 text-xl font-medium text-slate-200">
                  {step.subtitle}
                </p>

                <p className="mt-4 text-base leading-relaxed text-slate-400">
                  {step.description}
                </p>

                {isLast && (
                  <div className="mt-10 flex flex-wrap gap-4">
                    <Link
                      href={ROUTES.signup}
                      className="pp-bounce inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-transform hover:scale-105 active:scale-95"
                      style={{ animationDelay: "0s" }}
                    >
                      Create Account
                    </Link>

                    <Link
                      href={ROUTES.tour}
                      className="pp-bounce inline-flex items-center justify-center rounded-xl border border-slate-600 bg-slate-900/90 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition-all hover:scale-105 hover:border-cyan-400 hover:bg-slate-800 active:scale-95"
                      style={{ animationDelay: "0.2s" }}
                    >
                      Take a Tour
                    </Link>

                    <Link
                      href={ROUTES.login}
                      className="pp-bounce inline-flex items-center justify-center rounded-xl border border-violet-500/50 bg-violet-500/15 px-6 py-3.5 text-sm font-bold text-violet-200 backdrop-blur-md transition-all hover:scale-105 hover:bg-violet-500/25 active:scale-95"
                      style={{ animationDelay: "0.4s" }}
                    >
                      Revisiting again? Login
                    </Link>
                  </div>
                )}
              </div>

              {/* Right Column: Interactive Computer Illustration */}
              <div
                className="relative z-20 mt-12 w-full max-w-lg transition-transform duration-300 md:mt-0"
                style={{
                  transform: `perspective(1000px) rotateY(${mx * 0.4}deg) rotateX(${my * -0.4}deg)`,
                }}
              >
                <div className="relative rounded-2xl border border-slate-700/80 bg-slate-900/90 p-3 shadow-2xl shadow-black/60 backdrop-blur-xl">
                  <div className="flex items-center justify-between border-b border-slate-800 px-2 pb-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-full bg-rose-500/80" />
                      <span className="h-3 w-3 rounded-full bg-amber-400/80" />
                      <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
                    </div>
                    <span className="font-mono text-xs text-slate-400">
                      {step.screenTitle}
                    </span>
                    <span className="w-10" />
                  </div>

                  <div className="mt-3 rounded-xl bg-[#050811] p-5 font-mono text-sm leading-7 text-slate-200 min-h-[190px] border border-slate-800/80">
                    {step.screenLines.map((line, i) => (
                      <div
                        key={line}
                        className={`transition-all duration-500 ${
                          line.startsWith("ERR")
                            ? "text-rose-400"
                            : line.startsWith("WARN")
                              ? "text-amber-300"
                              : line.startsWith("✓")
                                ? "text-emerald-400"
                                : "text-cyan-300"
                        }`}
                        style={{ transitionDelay: `${i * 100}ms` }}
                      >
                        {line}
                      </div>
                    ))}
                    <span className="inline-block h-4 w-2 animate-pulse bg-cyan-400 align-middle mt-1" />
                  </div>
                </div>

                <div className="mx-auto h-5 w-20 bg-slate-800/90 border-x border-slate-700" />
                <div className="mx-auto h-2.5 w-44 rounded-full bg-slate-700/80 shadow-lg" />
              </div>
            </section>
          );
        })}
      </main>

      {/* Shape Coming Forward Telling the User to Scroll */}
      {activeStep < SCROLL_STEPS.length - 1 && (
        <button
          type="button"
          onClick={() => scrollToStep(activeStep + 1)}
          className={`pp-pop fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2.5 rounded-full border px-5 py-2.5 text-xs font-semibold uppercase tracking-widest backdrop-blur-md shadow-xl transition-all duration-500 hover:scale-110 active:scale-95 ${current.shapeColor}`}
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-current text-[10px]">
            ↓
          </span>
          <span>{current.scrollPrompt}</span>
        </button>
      )}
    </div>
  );
}