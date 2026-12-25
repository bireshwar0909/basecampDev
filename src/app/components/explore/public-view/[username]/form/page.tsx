"use client";

import React, { Suspense, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";

interface ProfileFormData {
  firstName: string;
  lastName: string;
  description: string;
  dob: string; // YYYY-MM-DD for <input type="date" />
  phoneNumber: string;
  githubLink: string;
  linkedinLink: string;
  resumeTitle: string;
  resumeUrl: string;
}

const INITIAL_FORM: ProfileFormData = {
  firstName: "",
  lastName: "",
  description: "",
  dob: "",
  phoneNumber: "",
  githubLink: "",
  linkedinLink: "",
  resumeTitle: "",
  resumeUrl: "",
};

function ProfileFormContent() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const username = decodeURIComponent(params?.username ?? "");

  const [form, setForm] = useState<ProfileFormData>(INITIAL_FORM);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const apiUrl = `/api/explore/public-view/${encodeURIComponent(username)}/form`;

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError(null);
    if (success) setSuccess(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setResumeFile(null);
      return;
    }

    const maxSizeBytes = 5 * 1024 * 1024; // 5 MB
    if (file.size > maxSizeBytes) {
      setError("Resume file must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    setResumeFile(file);
    if (!form.resumeTitle.trim()) {
      setForm((prev) => ({
        ...prev,
        resumeTitle: file.name.replace(/\.[^/.]+$/, ""),
      }));
    }
    if (error) setError(null);
    if (success) setSuccess(null);
  }

  function handleClearSelectedFile() {
    setResumeFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!username) {
      setError("Username is missing from the URL.");
      return;
    }

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First name and last name are required.");
      return;
    }

    setSaving(true);

    try {
      let res;

      if (resumeFile) {
        const formData = new FormData();
        formData.append("firstName", form.firstName.trim());
        formData.append("lastName", form.lastName.trim());
        formData.append("description", form.description.trim());
        formData.append("dob", form.dob || "");
        formData.append("phoneNumber", form.phoneNumber.trim());
        formData.append("githubLink", form.githubLink.trim());
        formData.append("linkedinLink", form.linkedinLink.trim());
        formData.append("resumeTitle", form.resumeTitle.trim() || "My Resume");
        formData.append("resume", resumeFile);

        res = await axios.patch(apiUrl, formData, { withCredentials: true });
      } else {
        const payload = {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          description: form.description.trim(),
          dob: form.dob || null,
          phoneNumber: form.phoneNumber.trim(),
          githubLink: form.githubLink.trim(),
          linkedinLink: form.linkedinLink.trim(),
          resumeUrl: form.resumeUrl.trim(),
          resumeTitle: form.resumeTitle.trim() || "My Resume",
        };

        res = await axios.patch(apiUrl, payload, { withCredentials: true });
      }

      setSuccess(res.data?.message || "Profile details saved successfully.");

      setTimeout(() => {
        router.push("/components/explore/public-view/[username]/view".replace("[username]", encodeURIComponent(username)));
      }, 900);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error ||
            "Could not save your profile details. Please try again."
        );
      } else {
        setError("An unexpected error occurred while saving.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-7 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-10">
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 font-mono text-xs tracking-wider text-cyan-300">
          <span className="h-2 w-2 rounded-full bg-cyan-400" />
          <span>@{username || "user"}</span>
        </div>

        <h1 className="mt-4 bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
          Complete Your Profile
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Add your remaining details so your portfolio hub is ready to share.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* First Name & Last Name */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="firstName"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              First Name <span className="text-cyan-400">*</span>
            </label>
            <input
              id="firstName"
              name="firstName"
              type="text"
              required
              value={form.firstName}
              onChange={handleChange}
              placeholder="e.g. Biresh"
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
            />
          </div>

          <div>
            <label
              htmlFor="lastName"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Last Name <span className="text-cyan-400">*</span>
            </label>
            <input
              id="lastName"
              name="lastName"
              type="text"
              required
              value={form.lastName}
              onChange={handleChange}
              placeholder="e.g. Panda"
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
            />
          </div>
        </div>

        {/* Description / Bio */}
        <div>
          <label
            htmlFor="description"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
          >
            Description / Bio
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            value={form.description}
            onChange={handleChange}
            placeholder="Write a short bio about who you are, what you build, and what you're focused on..."
            className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
          />
        </div>

        {/* DOB & Phone Number */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="dob"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Date of Birth
            </label>
            <input
              id="dob"
              name="dob"
              type="date"
              value={form.dob}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 outline-none transition-colors [color-scheme:dark] focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
            />
          </div>

          <div>
            <label
              htmlFor="phoneNumber"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Phone Number
            </label>
            <input
              id="phoneNumber"
              name="phoneNumber"
              type="tel"
              value={form.phoneNumber}
              onChange={handleChange}
              placeholder="+91 98765 43210"
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
            />
          </div>
        </div>

        {/* GitHub Link */}
        <div>
          <label
            htmlFor="githubLink"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
          >
            GitHub Link
          </label>
          <input
            id="githubLink"
            name="githubLink"
            type="url"
            value={form.githubLink}
            onChange={handleChange}
            placeholder="https://github.com/yourusername"
            className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
          />
        </div>

        {/* LinkedIn Link */}
        <div>
          <label
            htmlFor="linkedinLink"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
          >
            LinkedIn Link
          </label>
          <input
            id="linkedinLink"
            name="linkedinLink"
            type="url"
            value={form.linkedinLink}
            onChange={handleChange}
            placeholder="https://linkedin.com/in/yourusername"
            className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
          />
        </div>

        {/* Resume Upload / Link Section */}
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#050811]/70 p-5">
          <div>
            <h2 className="font-mono text-xs uppercase tracking-wider text-cyan-300">
              Resume (Optional)
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Upload a PDF, DOC, or DOCX (max 5 MB), or paste a link to your resume.
            </p>
          </div>

          {resumeFile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-emerald-200">
                  Ready to upload: {resumeFile.name}
                </p>
                <p className="font-mono text-[11px] text-emerald-300/70">
                  {(resumeFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearSelectedFile}
                className="shrink-0 rounded-lg border border-emerald-400/30 px-2.5 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
              >
                Cancel File
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="resumeTitle"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Resume Title
              </label>
              <input
                id="resumeTitle"
                name="resumeTitle"
                type="text"
                value={form.resumeTitle}
                onChange={handleChange}
                placeholder="e.g. Full Stack Resume"
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
              />
            </div>

            <div>
              <label
                htmlFor="resumeFile"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Upload File
              </label>
              <input
                ref={fileInputRef}
                id="resumeFile"
                name="resumeFile"
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileChange}
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-3 py-2.5 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-500/20 file:px-3 file:py-1.5 file:font-mono file:text-xs file:font-semibold file:text-cyan-200 hover:file:bg-cyan-500/30"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="resumeUrl"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
            >
              Or Resume Link (optional)
            </label>
            <input
              id="resumeUrl"
              name="resumeUrl"
              type="url"
              value={form.resumeUrl}
              onChange={handleChange}
              disabled={Boolean(resumeFile)}
              placeholder="https://drive.google.com/..."
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
        </div>

        {/* Feedback Banners */}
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

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Link
            href="/components/explore/showprofiles"
            className="text-sm font-medium text-slate-400 transition-colors hover:text-slate-200"
          >
            Skip for now →
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-7 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Profile Details"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function CompleteProfileFormPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#070b14] text-slate-100 selection:bg-cyan-500/30">
      {/* Ambient Background */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-28 -left-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-fuchsia-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b22_1px,transparent_1px),linear-gradient(to_bottom,#1e293b22_1px,transparent_1px)] bg-[size:48px_48px]" />
      </div>

      <main className="relative z-10 mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6 py-16">
        <Suspense
          fallback={
            <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-7 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-10">
              <div className="space-y-4">
                <div className="h-6 w-32 animate-pulse rounded-full bg-slate-800/70" />
                <div className="h-9 w-2/3 animate-pulse rounded-xl bg-slate-800/70" />
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-12 animate-pulse rounded-xl bg-slate-800/70"
                  />
                ))}
              </div>
            </div>
          }
        >
          <ProfileFormContent />
        </Suspense>
      </main>
    </div>
  );
}