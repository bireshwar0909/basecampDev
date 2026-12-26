"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";

const TARGET_SPOTLIGHT_COUNT = 5;

const ROUTES = {
  signup: "/components/account/signup",
  login: "/components/account/login",
  allProfiles: "/components/explore/show-all-profiles",
  apiShowProfiles: "/api/explore/showprofiles",
  apiIsAuthenticated: "/components/account/isauthenticated",
  publicView: (username: string) =>
    `/components/explore/public-view/${encodeURIComponent(username)}/view`,
};

interface ProjectPreview {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  techStack?: string[];
  repoUrl?: string;
  liveUrl?: string;
}

interface ExploreUser {
  _id?: string;
  id?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  photoUpdatedAt?: string | Date | null;
  githubLink?: string;
  linkedinLink?: string;
  isVerified?: boolean;
  isPlaceholder?: boolean;
  projects?: ProjectPreview[];
}

const AVATAR_PALETTES = [
  { bgA: "#06b6d4", bgB: "#3b82f6", accent: "#a5f3fc", ring: "ring-cyan-400/40" },
  { bgA: "#8b5cf6", bgB: "#ec4899", accent: "#fbcfe8", ring: "ring-fuchsia-400/40" },
  { bgA: "#10b981", bgB: "#0ea5e9", accent: "#a7f3d0", ring: "ring-emerald-400/40" },
  { bgA: "#f59e0b", bgB: "#ef4444", accent: "#fde68a", ring: "ring-amber-400/40" },
  { bgA: "#6366f1", bgB: "#06b6d4", accent: "#c7d2fe", ring: "ring-indigo-400/40" },
];

const PLACEHOLDER_USERS: ExploreUser[] = [
  {
    _id: "demo-aarav",
    username: "aarav_builds",
    firstName: "Aarav",
    lastName: "Sharma",
    isVerified: true,
    isPlaceholder: true,
    githubLink: "https://github.com",
    linkedinLink: "https://linkedin.com",
    projects: [
      {
        title: "PulseDeploy CLI",
        description: "Zero-config preview environments for monorepo PRs.",
        techStack: ["TypeScript", "Node.js", "Docker"],
      },
      {
        title: "CertVault",
        description: "Shareable credential wallet with instant verification.",
        techStack: ["Next.js", "MongoDB"],
      },
    ],
  },
  {
    _id: "demo-maya",
    username: "maya_ui",
    firstName: "Maya",
    lastName: "Lin",
    isVerified: true,
    isPlaceholder: true,
    githubLink: "https://github.com",
    projects: [
      {
        title: "GridCraft",
        description: "Visual layout inspector for CSS subgrid & motion.",
        techStack: ["React", "Tailwind CSS"],
      },
    ],
  },
  {
    _id: "demo-devon",
    username: "devon_ops",
    firstName: "Devon",
    lastName: "Brooks",
    isVerified: false,
    isPlaceholder: true,
    linkedinLink: "https://linkedin.com",
    projects: [
      {
        title: "LogLens",
        description: "Streaming error triage for serverless API routes.",
        techStack: ["Go", "Redis", "Next.js"],
      },
    ],
  },
  {
    _id: "demo-priya",
    username: "priya_ml",
    firstName: "Priya",
    lastName: "Nair",
    isVerified: true,
    isPlaceholder: true,
    githubLink: "https://github.com",
    projects: [
      {
        title: "DocSynth",
        description: "Turns READMEs and OpenAPI specs into interactive guides.",
        techStack: ["Python", "FastAPI", "React"],
      },
    ],
  },
  {
    _id: "demo-lucas",
    username: "lucas_shipped",
    firstName: "Lucas",
    lastName: "Silva",
    isVerified: false,
    isPlaceholder: true,
    githubLink: "https://github.com",
    linkedinLink: "https://linkedin.com",
    projects: [
      {
        title: "ShipLog",
        description: "Weekly changelog digests generated from git tags.",
        techStack: ["TypeScript", "PostgreSQL"],
      },
    ],
  },
];

function getDisplayName(user: ExploreUser): string {
  const fullName = [user.firstName, user.lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");
  return fullName || user.username || "Builder";
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function hashSeed(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function normalizeUsersPayload(data: unknown): ExploreUser[] {
  if (Array.isArray(data)) return data as ExploreUser[];
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.users)) return obj.users as ExploreUser[];
    if (Array.isArray(obj.profiles)) return obj.profiles as ExploreUser[];
    if (Array.isArray(obj.data)) return obj.data as ExploreUser[];
  }
  return [];
}

function buildSpotlightUsers(rawUsers: ExploreUser[]): ExploreUser[] {
  const trimmed = rawUsers.slice(0, TARGET_SPOTLIGHT_COUNT).map((u) => ({
    ...u,
    isPlaceholder: false,
  }));

  if (trimmed.length >= TARGET_SPOTLIGHT_COUNT) {
    return trimmed;
  }

  const seenKeys = new Set(
    trimmed.map((u) => String(u._id || u.id || u.username || "").toLowerCase())
  );

  const filler = PLACEHOLDER_USERS.filter((p) => {
    const key = String(p._id || p.username || "").toLowerCase();
    return !seenKeys.has(key);
  }).slice(0, TARGET_SPOTLIGHT_COUNT - trimmed.length);

  return [...trimmed, ...filler];
}

function extractUsernameFromAuthResponse(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const obj = payload as Record<string, unknown>;
  const dataObj =
    obj.data && typeof obj.data === "object"
      ? (obj.data as Record<string, unknown>)
      : null;
  const userObj =
    obj.user && typeof obj.user === "object"
      ? (obj.user as Record<string, unknown>)
      : null;

  const candidate =
    dataObj?.username ?? userObj?.username ?? obj.username ?? null;

  return typeof candidate === "string" && candidate.trim()
    ? candidate.trim()
    : null;
}

function ProfileAvatar({
  user,
  index,
}: {
  user: ExploreUser;
  index: number;
}) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const displayName = getDisplayName(user);
  const initials = getInitials(displayName);
  const rawId = String(user._id || user.id || "");
  const seed = rawId || user.username || displayName;
  const palette = AVATAR_PALETTES[(hashSeed(seed) + index) % AVATAR_PALETTES.length];
  const gradId = `avatar-grad-${seed.replace(/[^a-zA-Z0-9_-]/g, "")}-${index}`;

  const version = user.photoUpdatedAt
    ? new Date(user.photoUpdatedAt).getTime()
    : "1";
  const dbPhotoUrl =
    !user.isPlaceholder && rawId
      ? `/api/user/${encodeURIComponent(rawId)}/profile-photo?v=${version}`
      : "";

  if (dbPhotoUrl && !photoFailed) {
    return (
      <img
        src={dbPhotoUrl}
        alt={`${displayName}'s avatar`}
        onError={() => setPhotoFailed(true)}
        className={`h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ${palette.ring}`}
      />
    );
  }

  if (user.avatarUrl && !avatarFailed) {
    return (
      <img
        src={user.avatarUrl}
        alt={`${displayName}'s avatar`}
        onError={() => setAvatarFailed(true)}
        className={`h-12 w-12 shrink-0 rounded-xl object-cover ring-1 ${palette.ring}`}
      />
    );
  }

  return (
    <div
      className={`relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl ring-1 ${palette.ring}`}
      aria-label={`${displayName} avatar`}
    >
      <svg
        viewBox="0 0 48 48"
        className="h-full w-full"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.bgA} />
            <stop offset="100%" stopColor={palette.bgB} />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="12" fill={`url(#${gradId})`} />
        <circle cx="24" cy="18" r="8" fill="#070b14" fillOpacity="0.28" />
        <path
          d="M9 44c2.5-8.5 8.8-13 15-13s12.5 4.5 15 13"
          fill="#070b14"
          fillOpacity="0.28"
        />
        <text
          x="24"
          y="29"
          textAnchor="middle"
          fill={palette.accent}
          fontSize="13"
          fontWeight="800"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        >
          {initials}
        </text>
      </svg>
    </div>
  );
}

export default function ShowProfilesPage() {
  const router = useRouter();

  const [users, setUsers] = useState<ExploreUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [revealedCount, setRevealedCount] = useState(0);

  const [loggedInUsername, setLoggedInUsername] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [navigatingProfile, setNavigatingProfile] = useState(false);

  const fetchCurrentSession = useCallback(async () => {
    setCheckingSession(true);
    try {
      const res = await axios.get(ROUTES.apiIsAuthenticated, {
        withCredentials: true,
      });
      setLoggedInUsername(extractUsernameFromAuthResponse(res.data));
    } catch {
      setLoggedInUsername(null);
    } finally {
      setCheckingSession(false);
    }
  }, []);

  const fetchRandomProfiles = useCallback(async () => {
    setLoading(true);
    setRevealedCount(0);

    try {
      const response = await axios.get(ROUTES.apiShowProfiles, {
        params: { limit: TARGET_SPOTLIGHT_COUNT, random: true },
        withCredentials: true,
      });

      const rawList = normalizeUsersPayload(response.data);
      setUsers(buildSpotlightUsers(rawList));
    } catch {
      setUsers(buildSpotlightUsers([]));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentSession();
    fetchRandomProfiles();
  }, [fetchCurrentSession, fetchRandomProfiles]);

  // Staggered pop-up effect as each user card enters
  useEffect(() => {
    if (loading || users.length === 0) return;

    setRevealedCount(0);
    const timers: ReturnType<typeof setTimeout>[] = [];

    users.forEach((_, index) => {
      const timer = setTimeout(() => {
        setRevealedCount((prev) => Math.max(prev, index + 1));
      }, index * 150);
      timers.push(timer);
    });

    return () => timers.forEach(clearTimeout);
  }, [loading, users]);

  const handleVisitYourProfile = useCallback(async () => {
    setNavigatingProfile(true);
    try {
      if (loggedInUsername) {
        router.push(ROUTES.publicView(loggedInUsername));
        return;
      }

      const res = await axios.get(ROUTES.apiIsAuthenticated, {
        withCredentials: true,
      });
      const username = extractUsernameFromAuthResponse(res.data);

      if (username) {
        setLoggedInUsername(username);
        router.push(ROUTES.publicView(username));
      } else {
        router.push(ROUTES.login);
      }
    } catch {
      router.push(ROUTES.login);
    } finally {
      setNavigatingProfile(false);
    }
  }, [loggedInUsername, router]);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#070b14] text-slate-100 selection:bg-cyan-500/30">
      {/* Ambient Background */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-28 -left-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-fuchsia-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b22_1px,transparent_1px),linear-gradient(to_bottom,#1e293b22_1px,transparent_1px)] bg-[size:48px_48px]" />
      </div>

      <main className="relative z-10 mx-auto max-w-6xl px-6 py-16 md:px-10 lg:py-20">
        {/* Hero / Persuasive Copy */}
        <section className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-4 py-1.5 font-mono text-xs tracking-wider text-cyan-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
            <span>LIVE BUILDER SPOTLIGHT</span>
          </div>

          <h1 className="mt-6 bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl lg:text-6xl">
            Stop Chasing Links. Start Letting Your Work Speak.
          </h1>

          <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
            A lot of people have quietly made their lives a whole lot easier just
            by showing up here. Instead of scrambling before interviews with a
            panicked mix of outdated résumés, buried certificates, and five
            half-synced tabs, builders keep{" "}
            <span className="font-semibold text-white">
              projects, proof, and personality under one roof
            </span>
            .
          </p>

          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            One link. Zero awkward explanations. Your future self—and every
            recruiter who clicks your name—will thank you.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={ROUTES.signup}
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-transform hover:scale-105 active:scale-95"
            >
              Claim Your Link — Create Account
            </Link>
            <Link
              href={ROUTES.login}
              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-slate-200 backdrop-blur-md transition-colors hover:border-cyan-400/60 hover:text-white"
            >
              Log In
            </Link>
          </div>
        </section>

        {/* Random Users Pop-Up Grid */}
        <section className="mt-16">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Fresh Faces Making It Look Effortless
              </h2>
              <p className="text-sm text-slate-400">
                A random peek at builders from the community.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchRandomProfiles}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cyan-300 transition-all hover:border-cyan-400/60 hover:bg-slate-800 disabled:opacity-50"
            >
              <span>{loading ? "Shuffling..." : "Shuffle Spotlight"}</span>
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: TARGET_SPOTLIGHT_COUNT }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {users.map((user, index) => {
                const displayName = getDisplayName(user);
                const isPopped = index < revealedCount;
                const projects = user.projects?.slice(0, 2) ?? [];
                const userId = user._id || user.id || String(index);

                return (
                  <article
                    key={userId}
                    style={{ transitionDelay: `${index * 60}ms` }}
                    className={`group relative flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl backdrop-blur-xl transition-all duration-500 hover:-translate-y-1.5 hover:border-cyan-400/50 hover:shadow-cyan-500/10 ${
                      isPopped
                        ? "translate-y-0 scale-100 opacity-100"
                        : "translate-y-8 scale-95 opacity-0"
                    }`}
                  >
                    <div>
                      {/* Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <ProfileAvatar user={user} index={index} />
                          <div>
                            <h3 className="text-lg font-bold text-white transition-colors group-hover:text-cyan-300">
                              {displayName}
                            </h3>
                            {user.username && (
                              <p className="font-mono text-xs text-slate-400">
                                @{user.username}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Little Bit of Projects */}
                      <div className="mt-5 space-y-2.5">
                        <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                          Featured Projects
                        </p>

                        {projects.length > 0 ? (
                          projects.map((project, pIdx) => (
                            <div
                              key={project._id || project.id || `${userId}-${pIdx}`}
                              className="rounded-xl border border-slate-800/90 bg-[#050811]/80 p-3"
                            >
                              <p className="text-sm font-semibold text-slate-100">
                                {project.title}
                              </p>
                              {project.description && (
                                <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                                  {project.description}
                                </p>
                              )}
                              {project.techStack && project.techStack.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {project.techStack.slice(0, 3).map((tech) => (
                                    <span
                                      key={tech}
                                      className="rounded-md bg-slate-800/90 px-2 py-0.5 font-mono text-[10px] text-cyan-200"
                                    >
                                      {tech}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))
                        ) : (
                          <div className="rounded-xl border border-dashed border-slate-800 bg-[#050811]/50 p-3.5 text-xs text-slate-400">
                            Shipping builds &amp; polishing their hub — projects
                            preview ready as soon as they attach.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer Links */}
                    <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4 text-xs">
                      <div className="flex items-center gap-3 font-mono text-slate-400">
                        {user.githubLink && (
                          <a
                            href={user.githubLink}
                            target="_blank"
                            rel="noreferrer"
                            className="hover:text-cyan-300"
                          >
                            GitHub ↗
                          </a>
                        )}
                        {user.linkedinLink && (
                          <a
                            href={user.linkedinLink}
                            target="_blank"
                            rel="noreferrer"
                            className="hover:text-cyan-300"
                          >
                            LinkedIn ↗
                          </a>
                        )}
                        {!user.githubLink && !user.linkedinLink && (
                          <span>Portfolio Hub</span>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Checkout Profiles CTA */}
        <section className="mt-20 rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900/90 via-[#0b1224] to-indigo-950/50 p-8 text-center shadow-2xl backdrop-blur-xl sm:p-12">
          <p className="font-mono text-xs uppercase tracking-widest text-violet-300">
            Don’t Just Scroll Past Someone Else’s Highlight Reel
          </p>
          <h2 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
            Want to see everyone in the directory?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
            Browse the full community roster for inspiration or jump straight in
            and put your own projects on the map.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => router.push(ROUTES.allProfiles)}
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 px-8 py-4 text-sm font-extrabold text-slate-950 shadow-lg shadow-fuchsia-500/20 transition-transform hover:scale-105 active:scale-95"
            >
              Checkout Profiles
            </button>

            <button
              type="button"
              onClick={handleVisitYourProfile}
              disabled={checkingSession || navigatingProfile}
              className="inline-flex items-center justify-center rounded-xl border border-cyan-400/50 bg-slate-900/90 px-8 py-4 text-sm font-extrabold text-cyan-200 shadow-lg shadow-cyan-500/10 transition-all hover:scale-105 hover:border-cyan-300 hover:bg-slate-800 active:scale-95 disabled:opacity-60"
            >
              {navigatingProfile
                ? "Redirecting..."
                : "Visit Your Profile"}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}