"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import axios from "axios";

const ROUTES = {
  home: "/",
  signup: "/components/account/signup",
  login: "/components/account/login",
  spotlight: "/components/explore/showprofiles",
  // Uses your existing showprofiles route with a higher limit to load all profiles
  // Swap to "/api/explore/show-all-profiles" if you create a dedicated route
  apiAllProfiles: "/api/explore/showprofiles",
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
  description?: string;
  avatarUrl?: string;
  photoUpdatedAt?: string | Date | null;
  githubLink?: string;
  linkedinLink?: string;
  isVerified?: boolean;
  projects?: ProjectPreview[];
}

const AVATAR_PALETTES = [
  { bgA: "#06b6d4", bgB: "#3b82f6", accent: "#a5f3fc", ring: "ring-cyan-400/40" },
  { bgA: "#8b5cf6", bgB: "#ec4899", accent: "#fbcfe8", ring: "ring-fuchsia-400/40" },
  { bgA: "#10b981", bgB: "#0ea5e9", accent: "#a7f3d0", ring: "ring-emerald-400/40" },
  { bgA: "#f59e0b", bgB: "#ef4444", accent: "#fde68a", ring: "ring-amber-400/40" },
  { bgA: "#6366f1", bgB: "#06b6d4", accent: "#c7d2fe", ring: "ring-indigo-400/40" },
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

function ProfileAvatar({ user, index }: { user: ExploreUser; index: number }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const displayName = getDisplayName(user);
  const initials = getInitials(displayName);
  const rawId = String(user._id || user.id || "");
  const seed = rawId || user.username || displayName;
  const palette = AVATAR_PALETTES[(hashSeed(seed) + index) % AVATAR_PALETTES.length];
  const gradId = `all-avatar-grad-${seed.replace(/[^a-zA-Z0-9_-]/g, "")}-${index}`;

  const version = user.photoUpdatedAt
    ? new Date(user.photoUpdatedAt).getTime()
    : "1";
  const dbPhotoUrl = rawId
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

export default function ShowAllProfilesPage() {
  const [users, setUsers] = useState<ExploreUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const fetchAllProfiles = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await axios.get(ROUTES.apiAllProfiles, {
        params: { limit: 100 },
        withCredentials: true,
      });
      setUsers(normalizeUsersPayload(response.data));
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error ||
            "Could not load profiles from the database right now."
        );
      } else {
        setError("An unexpected error occurred while fetching profiles.");
      }
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllProfiles();
  }, [fetchAllProfiles]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      if (verifiedOnly && !user.isVerified) return false;
      if (!query) return true;

      const haystack = [
        user.username,
        user.firstName,
        user.lastName,
        user.description,
        ...(user.projects?.map((p) => p.title) ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [users, search, verifiedOnly]);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#070b14] text-slate-100 selection:bg-cyan-500/30">
      {/* Ambient Background */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-28 -left-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-fuchsia-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b22_1px,transparent_1px),linear-gradient(to_bottom,#1e293b22_1px,transparent_1px)] bg-[size:48px_48px]" />
      </div>

      {/* Header */}
      <header className="relative z-20 flex items-center justify-between border-b border-slate-800/70 bg-[#070b14]/80 px-6 py-4 backdrop-blur-md md:px-12">
        <Link
          href={ROUTES.home}
          className="flex items-center gap-2 font-bold tracking-tight text-white transition-opacity hover:opacity-90"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500 text-xs font-black text-slate-950">
            BD
          </span>
          <span>basecampDev</span>
        </Link>

        <div className="flex items-center gap-3 text-sm">
          <Link
            href={ROUTES.spotlight}
            className="rounded-lg border border-slate-700/70 bg-slate-900/70 px-3.5 py-1.5 text-slate-300 transition-colors hover:border-cyan-400/60 hover:text-white"
          >
            Spotlight
          </Link>
          <Link
            href={ROUTES.signup}
            className="rounded-lg bg-cyan-400/15 px-3.5 py-1.5 font-semibold text-cyan-200 ring-1 ring-cyan-400/30 transition-colors hover:bg-cyan-400/25"
          >
            Sign Up
          </Link>

          <Link
            href={ROUTES.login}
            className="rounded-lg bg-cyan-400/15 px-3.5 py-1.5 font-semibold text-cyan-200 ring-1 ring-cyan-400/30 transition-colors hover:bg-cyan-400/25"
          >
            Log In
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-6 py-14 md:px-10">
        {/* Title & Controls */}
        <section className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs tracking-wider text-cyan-300">
              DIRECTORY
            </span>
            <h1 className="mt-4 bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl">
              All Builder Profiles
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Click any profile card to view their full public portfolio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, @username, or project..."
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50 sm:w-72"
            />

            <button
              type="button"
              onClick={() => setVerifiedOnly((prev) => !prev)}
              className={`rounded-xl border px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition-colors ${
                verifiedOnly
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                  : "border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-500"
              }`}
            >
              {verifiedOnly ? "✓ Verified Only" : "Verified Only"}
            </button>
          </div>
        </section>

        {/* Count Bar */}
        <div className="mt-8 flex items-center justify-between border-b border-slate-800/80 pb-4 text-xs font-mono text-slate-400">
          <span>
            Showing {filteredUsers.length} of {users.length} profile
            {users.length === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            onClick={fetchAllProfiles}
            disabled={loading}
            className="text-cyan-300 transition-colors hover:text-cyan-200 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* Content */}
        <section className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-56 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center">
              <p className="text-sm font-medium text-rose-200">{error}</p>
              <button
                type="button"
                onClick={fetchAllProfiles}
                className="mt-4 rounded-xl border border-rose-400/40 bg-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-500/30"
              >
                Try Again
              </button>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-12 text-center">
              <p className="text-base font-semibold text-slate-200">
                No profiles match your search.
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Try clearing your search filter or check back once more builders join.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredUsers.map((user, index) => {
                const displayName = getDisplayName(user);
                const username = user.username?.trim() || "";
                const userId = user._id || user.id || `${username}-${index}`;
                const profileHref = username
                  ? `/components/explore/public-view/${encodeURIComponent(
                      username
                    )}/view`
                  : "#";
                const topProjects = user.projects?.slice(0, 2) ?? [];

                return (
                  <Link
                    key={userId}
                    href={profileHref}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-cyan-400/50 hover:shadow-cyan-500/10"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <ProfileAvatar user={user} index={index} />
                          <div className="min-w-0">
                            <h2 className="truncate text-lg font-bold text-white transition-colors group-hover:text-cyan-300">
                              {displayName}
                            </h2>
                            {username && (
                              <p className="truncate font-mono text-xs text-slate-400">
                                @{username}
                              </p>
                            )}
                          </div>
                        </div>

                        {user.isVerified && (
                          <span className="shrink-0 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
                            Verified
                          </span>
                        )}
                      </div>

                      {user.description && (
                        <p className="mt-4 line-clamp-2 text-sm text-slate-400">
                          {user.description}
                        </p>
                      )}

                      {topProjects.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {topProjects.map((project, pIdx) => (
                            <span
                              key={project._id || project.id || `${userId}-p-${pIdx}`}
                              className="rounded-md border border-slate-800 bg-[#050811]/80 px-2.5 py-1 font-mono text-[11px] text-cyan-200"
                            >
                              {project.title}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4 text-xs">
                      <span className="font-mono text-slate-500">
                        {user.projects?.length ?? 0} project
                        {(user.projects?.length ?? 0) === 1 ? "" : "s"}
                      </span>
                      <span className="font-semibold text-cyan-300 transition-transform group-hover:translate-x-0.5">
                        View Profile →
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}