"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";

interface UserProfile {
  _id: string;
  id: string;
  username: string;
  email?: string;
  isVerified?: boolean;
  firstName?: string;
  lastName?: string;
  description?: string;
  dob?: string | Date | null;
  phoneNumber?: string;
  githubLink?: string;
  linkedinLink?: string;
  resumeUrl?: string;
  resumeTitle?: string;
  resumeFileName?: string;
  photoUpdatedAt?: string | Date | null;
  createdAt?: string;
}

interface CertificateItem {
  _id?: string;
  id?: string;
  title: string;
  issuer: string;
  issueDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  description?: string;
}

interface ProjectItem {
  _id?: string;
  id?: string;
  title: string;
  description: string;
  techStack?: string[];
  repoUrl?: string;
  liveUrl?: string;
  startDate?: string;
  endDate?: string;
}

interface ExperienceItem {
  _id?: string;
  id?: string;
  role: string;
  company: string;
  duration?: string;
  location?: string;
  description?: string;
}

interface FeedbackItem {
  _id?: string;
  id?: string;
  targetUserId?: string;
  senderName: string;
  isAnonymous: boolean;
  message: string;
  rating?: number;
  createdAt?: string;
}

const MAX_FEEDBACK_LENGTH = 1000;

const FLOATING_ICONS = [
  { label: "</>", top: "14%", left: "6%", delay: "0s", duration: "4.5s", color: "text-cyan-300/70 border-cyan-400/20 bg-cyan-500/5" },
  { label: "{ }", top: "22%", right: "7%", delay: "0.7s", duration: "5.2s", color: "text-violet-300/70 border-violet-400/20 bg-violet-500/5" },
  { label: "TS", bottom: "26%", left: "9%", delay: "1.2s", duration: "4.8s", color: "text-blue-300/70 border-blue-400/20 bg-blue-500/5" },
  { label: "Git", top: "68%", right: "9%", delay: "0.4s", duration: "5.5s", color: "text-orange-300/70 border-orange-400/20 bg-orange-500/5" },
  { label: "DB", top: "48%", left: "4%", delay: "1.6s", duration: "4.2s", color: "text-emerald-300/70 border-emerald-400/20 bg-emerald-500/5" },
  { label: "API", bottom: "18%", right: "20%", delay: "0.9s", duration: "5.0s", color: "text-pink-300/70 border-pink-400/20 bg-pink-500/5" },
];

type TabId = "profile" | "certificates" | "projects" | "experience" | "feedback";

function getDisplayName(user: UserProfile | null, fallbackUsername: string): string {
  if (!user) return fallbackUsername || "Builder";
  const fullName = [user.firstName, user.lastName]
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(" ");
  return fullName || user.username || fallbackUsername || "Builder";
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function formatDate(raw?: string | Date | null): string {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

function ensureUrl(url?: string): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith("/")
    ? trimmed
    : `https://${trimmed}`;
}

function normalizeFeedbackItem(
  raw: Partial<FeedbackItem> | null | undefined,
  fallback?: FeedbackItem
): FeedbackItem | null {
  if (!raw && !fallback) return null;
  const source = raw ?? fallback!;
  const trimmedName = (source.senderName || "").trim();
  const isAnonymous =
    typeof source.isAnonymous === "boolean"
      ? source.isAnonymous
      : !trimmedName || trimmedName.toLowerCase() === "anonymous";

  return {
    _id: source._id || source.id || fallback?._id,
    id: source.id || source._id || fallback?.id,
    targetUserId: source.targetUserId || fallback?.targetUserId,
    senderName: isAnonymous ? "Anonymous" : trimmedName,
    isAnonymous,
    message: (source.message || fallback?.message || "").trim(),
    createdAt: source.createdAt || fallback?.createdAt || new Date().toISOString(),
  };
}

function GitHubIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function LinkedInIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

function PublicProfileViewContent() {
  const params = useParams<{ username: string }>();
  const username = decodeURIComponent(params?.username ?? "").trim();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [photoImgError, setPhotoImgError] = useState<boolean>(false);
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);

  const [isOwner, setIsOwner] = useState<boolean>(false);
  const [editMenuOpen, setEditMenuOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<TabId>("profile");

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);

  const [senderName, setSenderName] = useState<string>("");
  const [feedbackMessage, setFeedbackMessage] = useState<string>("");
  const [submittingFeedback, setSubmittingFeedback] = useState<boolean>(false);
  const [refreshingFeedback, setRefreshingFeedback] = useState<boolean>(false);
  const [feedbackStatus, setFeedbackStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadPortfolio = useCallback(async () => {
    if (!username) {
      setError("Username is missing from the URL.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await axios.get(
        `/api/explore/public-view/${encodeURIComponent(username)}/view`,
        { withCredentials: true }
      );

      const data = res.data;

      if (!data?.user) {
        setError(`No profile found for @${username}.`);
        return;
      }

      const loadedUser: UserProfile = data.user;
      const userId = loadedUser._id || loadedUser.id;
      const version = loadedUser.photoUpdatedAt
        ? new Date(loadedUser.photoUpdatedAt).getTime()
        : Date.now();

      setProfile(loadedUser);
      setPhotoImgError(false);
      setPhotoUrl(
        userId
          ? `/api/user/${encodeURIComponent(userId)}/profile-photo?v=${version}`
          : ""
      );
      setIsOwner(Boolean(data.isOwner));
      setCertificates(Array.isArray(data.certificates) ? data.certificates : []);
      setProjects(Array.isArray(data.projects) ? data.projects : []);
      setExperiences(Array.isArray(data.experiences) ? data.experiences : []);

      const parsedFeedbacks = Array.isArray(data.feedbacks)
        ? data.feedbacks
            .map((item: FeedbackItem) => normalizeFeedbackItem(item))
            .filter((item: FeedbackItem | null): item is FeedbackItem => Boolean(item))
        : [];
      setFeedbacks(parsedFeedbacks);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 404) {
          setError(`No profile found for @${username}.`);
        } else {
          setError(
            err.response?.data?.error ||
              "Could not load this profile right now. Please try again."
          );
        }
      } else {
        setError("Something went wrong while loading this profile.");
      }
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  const refreshFeedbacks = useCallback(
    async (targetUserId?: string) => {
      const idToQuery = targetUserId || profile?._id || profile?.id;
      if (!idToQuery) return;

      setRefreshingFeedback(true);
      try {
        const res = await axios.get(
          `/api/user/${encodeURIComponent(idToQuery)}/feedback`,
          { withCredentials: true }
        );
        const list = Array.isArray(res.data?.feedbacks)
          ? res.data.feedbacks
          : Array.isArray(res.data?.data)
            ? res.data.data
            : null;

        if (list) {
          const normalized = list
            .map((item: FeedbackItem) => normalizeFeedbackItem(item))
            .filter((item: FeedbackItem | null): item is FeedbackItem => Boolean(item));
          setFeedbacks(normalized);
        }
      } catch {
        // Keep existing state if background refresh fails
      } finally {
        setRefreshingFeedback(false);
      }
    },
    [profile?._id, profile?.id]
  );

  async function handleCopyShareUrl() {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    }
  }

  async function handleFeedbackSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedbackStatus(null);

    const trimmedMsg = feedbackMessage.trim();
    if (!trimmedMsg) {
      setFeedbackStatus({
        type: "error",
        text: "Please write a message before submitting feedback.",
      });
      return;
    }

    if (trimmedMsg.length > MAX_FEEDBACK_LENGTH) {
      setFeedbackStatus({
        type: "error",
        text: `Feedback must be ${MAX_FEEDBACK_LENGTH} characters or fewer.`,
      });
      return;
    }

    setSubmittingFeedback(true);

    const trimmedName = senderName.trim();
    const isAnonymous = !trimmedName;
    const payload = {
      senderName: isAnonymous ? "Anonymous" : trimmedName,
      isAnonymous,
      message: trimmedMsg,
    };

    const tempId = `temp-${Date.now()}`;
    const optimisticItem: FeedbackItem = {
      ...payload,
      _id: tempId,
      createdAt: new Date().toISOString(),
    };

    try {
      const targetUserId = profile?._id || profile?.id;
      const feedbackEndpoint = targetUserId
        ? `/api/user/${encodeURIComponent(targetUserId)}/feedback`
        : `/api/explore/public-view/${encodeURIComponent(username)}/feedback`;

      const res = await axios.post(feedbackEndpoint, payload, {
        withCredentials: true,
      });

      const savedRaw = res.data?.feedback || res.data?.data || null;
      const savedFeedback = normalizeFeedbackItem(savedRaw, optimisticItem)!;

      setFeedbacks((prev) => [
        savedFeedback,
        ...prev.filter((item) => (item._id || item.id) !== savedFeedback._id),
      ]);
      setSenderName("");
      setFeedbackMessage("");
      setFeedbackStatus({
        type: "success",
        text: "Thanks! Your feedback has been posted.",
      });

      if (targetUserId) {
        refreshFeedbacks(targetUserId);
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setFeedbackStatus({
          type: "error",
          text:
            err.response?.data?.error ||
            "Could not submit feedback right now. Please try again.",
        });
      } else {
        setFeedbackStatus({
          type: "error",
          text: "Could not submit feedback right now.",
        });
      }
    } finally {
      setSubmittingFeedback(false);
    }
  }

  const displayName = getDisplayName(profile, username);
  const ownerId = profile?._id || profile?.id;
  const email = profile?.email?.trim() || "";
  const phoneNumber = profile?.phoneNumber?.trim() || "";
  const hasVisiblePhoto = Boolean(photoUrl) && !photoImgError;

  const navItems: { id: TabId; label: string }[] = [
    { id: "profile", label: "Profile" },
    { id: "certificates", label: "Certificates" },
    { id: "projects", label: "Projects" },
    { id: "experience", label: "Experience" },
    { id: "feedback", label: "Feedback" },
  ];

  return (
    <>
      <style>{`
        @keyframes ppFeedbackBounce {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-9px);
          }
        }
        .pp-feedback-bounce {
          animation: ppFeedbackBounce 2.4s ease-in-out infinite;
          will-change: transform;
        }
        .pp-feedback-bounce:hover {
          animation-play-state: paused;
        }
      `}</style>

      {/* Floating Navbar */}
      <nav className="fixed top-5 left-1/2 z-50 w-full max-w-fit -translate-x-1/2 px-4">
        <div className="flex items-center gap-1 rounded-full border border-slate-700/80 bg-slate-900/85 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-xl sm:gap-2">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setEditMenuOpen(false);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all sm:px-4 sm:text-sm ${
                  isActive
                    ? "bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 shadow-md shadow-cyan-500/20"
                    : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}

          {isOwner && (
            <div className="relative ml-3 border-l border-slate-700/80 pl-3">
              <button
                type="button"
                onClick={() => setEditMenuOpen((prev) => !prev)}
                className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-4 py-1.5 text-xs font-bold text-cyan-200 transition-all hover:bg-cyan-500/25 sm:text-sm"
              >
                Edit ▾
              </button>

              {editMenuOpen && (
                <div className="absolute right-0 mt-3 w-52 overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/95 p-1.5 shadow-2xl backdrop-blur-xl">
                  <Link
                    href={`/components/user/${ownerId}/edit-profile`}
                    className="block rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-cyan-300"
                    onClick={() => setEditMenuOpen(false)}
                  >
                    Edit Profile
                  </Link>
                  <Link
                    href={`/components/user/${ownerId}/add-certificates`}
                    className="block rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-cyan-300"
                    onClick={() => setEditMenuOpen(false)}
                  >
                    Add Certificate
                  </Link>
                  <Link
                    href={`/components/user/${ownerId}/add-experience`}
                    className="block rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-cyan-300"
                    onClick={() => setEditMenuOpen(false)}
                  >
                    Add Experience
                  </Link>
                  <Link
                    href={`/components/user/${ownerId}/add-project`}
                    className="block rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-cyan-300"
                    onClick={() => setEditMenuOpen(false)}
                  >
                    Add Projects
                  </Link>
                  <div className="my-1 border-t border-slate-800" />
                  <Link
                    href="/components/account/logout"
                    className="block rounded-xl px-3.5 py-2.5 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/15 hover:text-rose-200"
                    onClick={() => setEditMenuOpen(false)}
                  >
                    Logout
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-20 mx-auto max-w-5xl px-6 pt-28 pb-28">
        {loading ? (
          <div className="h-72 animate-pulse rounded-3xl border border-slate-800 bg-slate-900/70" />
        ) : error ? (
          <div className="rounded-3xl border border-rose-500/30 bg-rose-500/10 p-10 text-center">
            <h1 className="text-2xl font-bold text-rose-200">{error}</h1>
            <Link
              href="/components/explore/showprofiles"
              className="mt-5 inline-flex rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:border-cyan-400/50"
            >
              ← Back to Explore
            </Link>
          </div>
        ) : (
          <>
            {/* 1. PROFILE TAB */}
            {activeTab === "profile" && (
              <section className="rounded-3xl border border-slate-800 bg-slate-900/85 p-7 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-10">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-5">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-400 to-indigo-500 font-mono text-2xl font-black text-slate-950 shadow-lg shadow-cyan-500/20">
                      {hasVisiblePhoto ? (
                        <img
                          src={photoUrl}
                          alt={`${displayName} profile photo`}
                          onError={() => setPhotoImgError(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>{getInitials(displayName)}</span>
                      )}
                    </div>
                    <div>
                      <h1 className="bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl">
                        {displayName}
                      </h1>
                      <p className="mt-1 font-mono text-sm text-slate-400">
                        @{profile?.username || username}
                      </p>
                      {profile?.description && (
                        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
                          {profile.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Details Flex Row: Email/Phone, GitHub, LinkedIn, Resume */}
                <div className="mt-8 flex flex-wrap items-stretch gap-3">
                  <div className="flex w-fit max-w-full flex-col justify-center gap-1.5 rounded-2xl border border-slate-800/90 bg-[#050811]/80 px-3.5 py-3">
                    {email || phoneNumber ? (
                      <>
                        {email && (
                          <div className="flex items-baseline gap-2">
                            <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                              Email
                            </span>
                            <a
                              href={`mailto:${email}`}
                              className="whitespace-nowrap text-xs font-semibold text-cyan-300 hover:underline sm:text-[13px]"
                              title={email}
                            >
                              {email}
                            </a>
                          </div>
                        )}
                        {phoneNumber && (
                          <div className="flex items-baseline gap-2">
                            <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                              Phone
                            </span>
                            <a
                              href={`tel:${phoneNumber}`}
                              className="whitespace-nowrap font-mono text-xs text-slate-200 hover:text-cyan-300"
                              title={phoneNumber}
                            >
                              {phoneNumber}
                            </a>
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="whitespace-nowrap text-xs text-slate-500">
                        Not added yet
                      </span>
                    )}
                  </div>

                  <div className="flex w-fit items-center justify-center rounded-2xl border border-slate-800/90 bg-[#050811]/80 px-3 py-3">
                    {profile?.githubLink ? (
                      <a
                        href={ensureUrl(profile.githubLink)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Visit GitHub profile"
                        className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-semibold text-cyan-300 transition-colors hover:text-cyan-200"
                      >
                        <GitHubIcon className="h-4 w-4 shrink-0" />
                        <span>GitHub</span>
                      </a>
                    ) : (
                      <span className="whitespace-nowrap text-xs text-slate-500">
                        No GitHub
                      </span>
                    )}
                  </div>

                  <div className="flex w-fit items-center justify-center rounded-2xl border border-slate-800/90 bg-[#050811]/80 px-3 py-3">
                    {profile?.linkedinLink ? (
                      <a
                        href={ensureUrl(profile.linkedinLink)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Visit LinkedIn profile"
                        className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-semibold text-cyan-300 transition-colors hover:text-cyan-200"
                      >
                        <LinkedInIcon className="h-4 w-4 shrink-0" />
                        <span>LinkedIn</span>
                      </a>
                    ) : (
                      <span className="whitespace-nowrap text-xs text-slate-500">
                        No LinkedIn
                      </span>
                    )}
                  </div>

                  <div className="flex w-fit items-center justify-center rounded-2xl border border-slate-800/90 bg-[#050811]/80 px-3 py-3">
                    {profile?.resumeUrl ? (
                      <a
                        href={ensureUrl(profile.resumeUrl)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="View Resume"
                        className="whitespace-nowrap text-xs font-semibold text-cyan-300 hover:animate-pulse sm:text-[13.3px]"
                      >
                        {"View " +(profile.resumeTitle || "Resume")}
                      </a>
                    ) : (
                      <span className="whitespace-nowrap text-xs text-slate-500">
                        No resume
                      </span>
                    )}
                  </div>
                </div>

                {/* Share Profile URL Button */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-6">
                  <p className="text-xs text-slate-400">
                    Share this portfolio link so anyone can view your work.
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-5 py-2.5 text-xs font-bold text-cyan-200 transition-all hover:scale-[1.02] hover:bg-cyan-500/25 active:scale-[0.98]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                    <span>{copiedUrl ? "Link Copied!" : "Share Profile"}</span>
                  </button>
                </div>
              </section>
            )}

            {/* 2. CERTIFICATES TAB */}
            {activeTab === "certificates" && (
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-white">Certificates</h2>
                  <span className="font-mono text-xs text-slate-400">
                    {certificates.length} total
                  </span>
                </div>

                {certificates.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center">
                    <p className="text-base font-semibold text-slate-300">
                      No certificates added yet.
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {isOwner
                        ? "Use the Edit button in the floating navbar to add your first certificate."
                        : "Check back later as they add verified credentials."}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {certificates.map((cert, idx) => (
                      <div
                        key={cert._id || cert.id || idx}
                        className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-xl"
                      >
                        <h3 className="text-lg font-bold text-white">
                          {cert.title}
                        </h3>
                        <p className="mt-1 text-sm font-medium text-cyan-300">
                          {cert.issuer}
                          {cert.issueDate && (
                            <span className="text-slate-400">
                              {" "}
                              · {formatDate(cert.issueDate)}
                            </span>
                          )}
                        </p>
                        {cert.description && (
                          <p className="mt-3 text-sm text-slate-400">
                            {cert.description}
                          </p>
                        )}
                        {cert.credentialUrl && (
                          <a
                            href={ensureUrl(cert.credentialUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-4 inline-block text-xs font-semibold text-cyan-300 hover:underline"
                          >
                            Verify Credential ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 3. PROJECTS TAB */}
            {activeTab === "projects" && (
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-white">Projects</h2>
                  <span className="font-mono text-xs text-slate-400">
                    {projects.length} total
                  </span>
                </div>

                {projects.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center">
                    <p className="text-base font-semibold text-slate-300">
                      No projects added yet.
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {isOwner
                        ? "Click Edit → Add Projects in the navbar to showcase your builds."
                        : "This builder hasn't published any projects yet."}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {projects.map((project, idx) => (
                      <div
                        key={project._id || project.id || idx}
                        className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-xl"
                      >
                        <div>
                          <h3 className="text-lg font-bold text-white">
                            {project.title}
                          </h3>
                          <p className="mt-2 text-sm text-slate-400">
                            {project.description}
                          </p>
                          {project.techStack && project.techStack.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-1.5">
                              {project.techStack.map((tech) => (
                                <span
                                  key={tech}
                                  className="rounded-md bg-slate-800 px-2.5 py-1 font-mono text-[11px] text-cyan-200"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {(project.repoUrl || project.liveUrl) && (
                          <div className="mt-5 flex gap-4 border-t border-slate-800/80 pt-3 text-xs font-semibold">
                            {project.repoUrl && (
                              <a
                                href={ensureUrl(project.repoUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="text-slate-300 hover:text-cyan-300"
                              >
                                Code ↗
                              </a>
                            )}
                            {project.liveUrl && (
                              <a
                                href={ensureUrl(project.liveUrl)}
                                target="_blank"
                                rel="noreferrer"
                                className="text-cyan-300 hover:text-cyan-200"
                              >
                                Live Demo ↗
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 4. EXPERIENCE TAB */}
            {activeTab === "experience" && (
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-white">Experience</h2>
                  <span className="font-mono text-xs text-slate-400">
                    {experiences.length} total
                  </span>
                </div>

                {experiences.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center">
                    <p className="text-base font-semibold text-slate-300">
                      No experience added yet.
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {isOwner
                        ? "Click Edit → Add Experience in the navbar to list your roles."
                        : "Work history, internships, and roles will appear here."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {experiences.map((exp, idx) => (
                      <div
                        key={exp._id || exp.id || idx}
                        className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-xl"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-lg font-bold text-white">
                            {exp.role}{" "}
                            <span className="text-cyan-300">@ {exp.company}</span>
                          </h3>
                          {exp.duration && (
                            <span className="font-mono text-xs text-slate-400">
                              {exp.duration}
                            </span>
                          )}
                        </div>
                        {exp.location && (
                          <p className="mt-1 text-xs text-slate-500">
                            {exp.location}
                          </p>
                        )}
                        {exp.description && (
                          <p className="mt-3 text-sm text-slate-400">
                            {exp.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 5. FEEDBACK TAB */}
            {activeTab === "feedback" && (
              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-white">Feedback</h2>
                  <div className="flex items-center gap-3">
                    {refreshingFeedback && (
                      <span className="font-mono text-[11px] text-cyan-300">
                        syncing...
                      </span>
                    )}
                    <span className="font-mono text-xs text-slate-400">
                      {feedbacks.length} shared
                    </span>
                  </div>
                </div>

                {/* Bouncing Feedback Cards (no outer dark box) */}
                <div className="min-h-[120px] py-2">
                  {feedbacks.length === 0 ? (
                    <div className="flex min-h-[100px] items-center justify-center text-center">
                      <p className="text-sm text-slate-500">
                        No feedback shared yet. Be the first to drop a note below!
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-5 py-2 sm:grid-cols-2">
                      {feedbacks.map((fb, idx) => (
                        <article
                          key={fb._id || fb.id || idx}
                          className="pp-feedback-bounce pp-bounce rounded-2xl border border-cyan-400/25 bg-slate-900/90 p-5 shadow-lg shadow-cyan-950/30 backdrop-blur-xl"
                          style={{
                            animationDelay: `${(idx % 6) * 0.28}s`,
                            animationDuration: `${2.2 + (idx % 4) * 0.35}s`,
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-cyan-200">
                              {fb.isAnonymous ? "Anonymous" : fb.senderName}
                            </span>
                            {fb.createdAt && (
                              <span className="font-mono text-[10px] text-slate-500">
                                {formatDate(fb.createdAt)}
                              </span>
                            )}
                          </div>
                          <p className="mt-2 break-words text-sm leading-relaxed text-slate-200">
                            {fb.message}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                {/* Compact Feedback Form (Name above Message) */}
                <form
                  onSubmit={handleFeedbackSubmit}
                  className="mx-auto max-w-2xl space-y-3.5 rounded-3xl border border-slate-800 bg-slate-900/85 p-5 backdrop-blur-xl sm:p-6"
                >
                  <div>
                    <label
                      htmlFor="senderName"
                      className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-300"
                    >
                      Your Name (optional)
                    </label>
                    <input
                      id="senderName"
                      type="text"
                      maxLength={80}
                      value={senderName}
                      onChange={(e) => {
                        setSenderName(e.target.value);
                        if (feedbackStatus) setFeedbackStatus(null);
                      }}
                      placeholder="Anonymous"
                      className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="feedbackMessage"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300"
                      >
                        Message <span className="text-cyan-400">*</span>
                      </label>
                      <span className="font-mono text-[10px] text-slate-500">
                        {feedbackMessage.length}/{MAX_FEEDBACK_LENGTH}
                      </span>
                    </div>
                    <textarea
                      id="feedbackMessage"
                      rows={2}
                      required
                      maxLength={MAX_FEEDBACK_LENGTH}
                      value={feedbackMessage}
                      onChange={(e) => {
                        setFeedbackMessage(e.target.value);
                        if (feedbackStatus) setFeedbackStatus(null);
                      }}
                      placeholder={`Quick note for @${profile?.username || username}...`}
                      className="w-full resize-none rounded-xl border border-slate-700/80 bg-[#050811] px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-400"
                    />
                  </div>

                  {feedbackStatus && (
                    <div
                      role="status"
                      className={`rounded-xl border px-3.5 py-2 text-xs ${
                        feedbackStatus.type === "success"
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                          : "border-rose-500/30 bg-rose-500/10 text-rose-200"
                      }`}
                    >
                      {feedbackStatus.text}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-0.5">
                    <span className="text-[11px] text-slate-400">
                      Posted as{" "}
                      <strong className="text-slate-200">
                        {senderName.trim() || "Anonymous"}
                      </strong>
                    </span>
                    <button
                      type="submit"
                      disabled={submittingFeedback}
                      className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2 text-xs font-bold text-slate-950 transition-transform hover:scale-[1.02] disabled:opacity-60 sm:text-sm"
                    >
                      {submittingFeedback ? "Posting..." : "Post Feedback"}
                    </button>
                  </div>
                </form>
              </section>
            )}
          </>
        )}
      </main>

      {/* Fixed bottom Visit Home CTA */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
        <Link
          href="/components/explore/main"
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/95 px-6 py-3 text-sm font-semibold text-slate-200 shadow-2xl shadow-black/70 backdrop-blur-xl transition-all hover:scale-[1.03] hover:border-cyan-400/60 hover:text-cyan-200 active:scale-[0.98]"
        >
          <span>Visit Home</span>
        </Link>
      </div>
    </>
  );
}

export default function PublicProfileViewPage() {
  const [mounted, setMounted] = useState(false);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });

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

  return (
    <div
      onMouseMove={handleMouseMove}
      className="relative min-h-screen overflow-x-hidden bg-[#070b14] text-slate-100 selection:bg-cyan-500/30"
    >
      {/* Background Shapes & Bouncing Coding Icons */}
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

      <Suspense
        fallback={
          <main className="relative z-20 mx-auto max-w-5xl px-6 pt-28 pb-28">
            <div className="h-72 animate-pulse rounded-3xl border border-slate-800 bg-slate-900/70" />
          </main>
        }
      >
        <PublicProfileViewContent />
      </Suspense>
    </div>
  );
}