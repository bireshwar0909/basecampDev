"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";

interface ProjectFormData {
  title: string;
  description: string;
  techStack: string; // comma-separated input, split into string[] on submit
  repoUrl: string;
  liveUrl: string;
  startDate: string;
  endDate: string;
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

const INITIAL_FORM: ProjectFormData = {
  title: "",
  description: "",
  techStack: "",
  repoUrl: "",
  liveUrl: "",
  startDate: "",
  endDate: "",
};

const FLOATING_ICONS = [
  { label: "</>", top: "14%", left: "6%", delay: "0s", duration: "4.6s", color: "text-cyan-300/70 border-cyan-400/20 bg-cyan-500/5" },
  { label: "{ }", top: "22%", right: "7%", delay: "0.7s", duration: "5.2s", color: "text-violet-300/70 border-violet-400/20 bg-violet-500/5" },
  { label: "TS", bottom: "22%", left: "8%", delay: "1.2s", duration: "4.9s", color: "text-blue-300/70 border-blue-400/20 bg-blue-500/5" },
  { label: "Git", top: "66%", right: "8%", delay: "0.4s", duration: "5.5s", color: "text-orange-300/70 border-orange-400/20 bg-orange-500/5" },
  { label: "DB", top: "48%", left: "4%", delay: "1.6s", duration: "4.3s", color: "text-emerald-300/70 border-emerald-400/20 bg-emerald-500/5" },
  { label: "API", bottom: "16%", right: "18%", delay: "0.9s", duration: "5.0s", color: "text-pink-300/70 border-pink-400/20 bg-pink-500/5" },
];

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
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function AddProjectContent() {
  const params = useParams<{ id?: string; username?: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const id = params?.id ?? "";
  const queryUsername = searchParams?.get("username")?.trim() ?? "";
  const paramUsername = params?.username?.trim() ?? "";

  const [form, setForm] = useState<ProjectFormData>(INITIAL_FORM);
  const [ownerUsername, setOwnerUsername] = useState<string>("");
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const apiUrl = `/api/user/${encodeURIComponent(id)}/add-project`;
  const resolvedUsername = paramUsername || queryUsername || ownerUsername;
  const cancelHref = resolvedUsername
    ? `/components/explore/public-view/${encodeURIComponent(resolvedUsername)}/view`
    : "/components/explore/showprofiles";

  const loadProjects = useCallback(async () => {
    if (!id) {
      setError("User ID is missing from the URL.");
      setLoadingList(false);
      return;
    }

    setLoadingList(true);
    try {
      const res = await axios.get(apiUrl, { withCredentials: true });
      setProjects(Array.isArray(res.data?.projects) ? res.data.projects : []);
      const apiUsername = res.data?.user?.username || res.data?.username || "";
      if (typeof apiUsername === "string" && apiUsername.trim()) {
        setOwnerUsername(apiUsername.trim());
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          setError("Unauthorized. Please log in to add projects.");
        } else if (err.response?.status === 403) {
          setError(
            err.response?.data?.error ||
              "Forbidden. You can only manage your own projects."
          );
        }
      }
    } finally {
      setLoadingList(false);
    }
  }, [apiUrl, id]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError(null);
    if (success) setSuccess(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!id) {
      setError("User ID is missing from the URL.");
      return;
    }

    if (!form.title.trim() || !form.description.trim()) {
      setError("Project title and description are required.");
      return;
    }

    setSubmitting(true);

    try {
      const techStack = form.techStack
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        techStack,
        repoUrl: form.repoUrl.trim() || undefined,
        liveUrl: form.liveUrl.trim() || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
      };

      const res = await axios.post(apiUrl, payload, { withCredentials: true });
      const created: ProjectItem | undefined = res.data?.project;

      if (created) {
        setProjects((prev) => [created, ...prev]);
      }

      setForm(INITIAL_FORM);
      setSuccess(res.data?.message || "Project added successfully.");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error ||
            "Could not add project. Please try again."
        );
      } else {
        setError("An unexpected error occurred while adding the project.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Add Project Form Card */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-7 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-10">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs tracking-wider text-cyan-300">
              PROJECTS
            </span>
            <h1 className="mt-4 bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
              Add Project
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Showcase what you have built with tech stack, live demos, and source links.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-white"
          >
            ← Back
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Title */}
          <div>
            <label
              htmlFor="title"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
            >
              Project Title <span className="text-cyan-400">*</span>
            </label>
            <input
              id="title"
              name="title"
              type="text"
              required
              value={form.title}
              onChange={handleChange}
              placeholder="e.g. Portfolio Platform"
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
            />
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
            >
              Description <span className="text-cyan-400">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              rows={4}
              required
              value={form.description}
              onChange={handleChange}
              placeholder="Describe what your project does, the problem it solves, and your role..."
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
            />
          </div>

          {/* Tech Stack */}
          <div>
            <label
              htmlFor="techStack"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
            >
              Tech Stack (comma-separated)
            </label>
            <input
              id="techStack"
              name="techStack"
              type="text"
              value={form.techStack}
              onChange={handleChange}
              placeholder="e.g. Next.js, TypeScript, MongoDB, Tailwind CSS"
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
            />
          </div>

          {/* Repo URL & Live URL */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="repoUrl"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                GitHub / Repo URL
              </label>
              <input
                id="repoUrl"
                name="repoUrl"
                type="url"
                value={form.repoUrl}
                onChange={handleChange}
                placeholder="https://github.com/username/repo"
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
              />
            </div>

            <div>
              <label
                htmlFor="liveUrl"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Live Demo URL
              </label>
              <input
                id="liveUrl"
                name="liveUrl"
                type="url"
                value={form.liveUrl}
                onChange={handleChange}
                placeholder="https://your-project.vercel.app"
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
              />
            </div>
          </div>

          {/* Start Date & End Date */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="startDate"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Start Date
              </label>
              <input
                id="startDate"
                name="startDate"
                type="date"
                value={form.startDate}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 outline-none transition-colors [color-scheme:dark] focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
              />
            </div>

            <div>
              <label
                htmlFor="endDate"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                End Date
              </label>
              <input
                id="endDate"
                name="endDate"
                type="date"
                value={form.endDate}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 outline-none transition-colors [color-scheme:dark] focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
              {success}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {resolvedUsername ? (
              <Link
                href={cancelHref}
                className="rounded-xl border border-slate-700/80 bg-[#050811] px-5 py-3 text-sm font-semibold text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
              >
                Cancel
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (window.history.length > 1) {
                    router.back();
                  } else {
                    router.push(cancelHref);
                  }
                }}
                className="rounded-xl border border-slate-700/80 bg-[#050811] px-5 py-3 text-sm font-semibold text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-7 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Adding..." : "Add Project"}
            </button>
          </div>
        </form>
      </div>

      {/* Existing Projects Preview */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Your Projects</h2>
          <span className="font-mono text-xs text-slate-400">
            {projects.length} total
          </span>
        </div>

        {loadingList ? (
          <div className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-500">
            No projects added yet. Use the form above to add your first build.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {projects.map((project, idx) => (
              <div
                key={project._id || project.id || idx}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl"
              >
                <div>
                  <h3 className="text-base font-bold text-white">
                    {project.title}
                  </h3>
                  {(project.startDate || project.endDate) && (
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      {formatDate(project.startDate)}
                      {project.startDate && project.endDate ? " – " : ""}
                      {formatDate(project.endDate)}
                    </p>
                  )}
                  <p className="mt-2 text-sm text-slate-400">
                    {project.description}
                  </p>
                  {project.techStack && project.techStack.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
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
                  <div className="mt-4 flex gap-4 border-t border-slate-800/80 pt-3 text-xs font-semibold">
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
      </div>
    </div>
  );
}

export default function AddProjectPage() {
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

      <main className="relative z-20 mx-auto max-w-3xl px-6 py-16">
        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-3xl border border-slate-800 bg-slate-900/70" />
          }
        >
          <AddProjectContent />
        </Suspense>
      </main>
    </div>
  );
}