"use client";

import React, { Suspense, useEffect, useState, useCallback, useRef } from "react";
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
  resumeUrl: string; // Strictly for user-entered external links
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

const FLOATING_ICONS = [
  { label: "</>", top: "14%", left: "6%", delay: "0s", duration: "4.6s", color: "text-cyan-300/70 border-cyan-400/20 bg-cyan-500/5" },
  { label: "{ }", top: "22%", right: "7%", delay: "0.7s", duration: "5.2s", color: "text-violet-300/70 border-violet-400/20 bg-violet-500/5" },
  { label: "TS", bottom: "22%", left: "8%", delay: "1.2s", duration: "4.9s", color: "text-blue-300/70 border-blue-400/20 bg-blue-500/5" },
  { label: "Git", top: "66%", right: "8%", delay: "0.4s", duration: "5.5s", color: "text-orange-300/70 border-orange-400/20 bg-orange-500/5" },
  { label: "DB", top: "48%", left: "4%", delay: "1.6s", duration: "4.3s", color: "text-emerald-300/70 border-emerald-400/20 bg-emerald-500/5" },
  { label: "API", bottom: "16%", right: "18%", delay: "0.9s", duration: "5.0s", color: "text-pink-300/70 border-pink-400/20 bg-pink-500/5" },
];

const ALLOWED_PHOTO_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function formatDateForInput(raw?: string | Date | null): string {
  if (!raw) return "";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
}

function isExternalUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

function getInitials(firstName: string, lastName: string, username: string): string {
  const full = [firstName, lastName].map((s) => s.trim()).filter(Boolean).join(" ");
  const source = full || username || "U";
  return source
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function EditProfileContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const id = params?.id ?? "";

  const [form, setForm] = useState<ProfileFormData>(INITIAL_FORM);
  const [username, setUsername] = useState<string>("");
  const [email, setEmail] = useState<string>("");

  // Profile photo state
  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [photoImgError, setPhotoImgError] = useState<boolean>(false);
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [removingPhoto, setRemovingPhoto] = useState<boolean>(false);
  const [photoStatus, setPhotoStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Resume state
  const [existingResumeUrl, setExistingResumeUrl] = useState<string>("");
  const [existingResumeFileName, setExistingResumeFileName] = useState<string>("");
  const [removeResume, setRemoveResume] = useState<boolean>(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const apiUrl = `/api/user/${encodeURIComponent(id)}/edit-profile`;
  const photoApiUrl = `/api/user/${encodeURIComponent(id)}/profile-photo`;

  const loadProfile = useCallback(async () => {
    if (!id) {
      setError("User ID is missing from the URL.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await axios.get(apiUrl, { withCredentials: true });
      const user = res.data?.user;

      if (user) {
        const savedResumeUrl = user.resumeUrl || "";
        setUsername(user.username || "");
        setEmail(user.email || "");
        setExistingResumeUrl(savedResumeUrl);
        setExistingResumeFileName(user.resumeFileName || "");
        setRemoveResume(false);
        setPhotoImgError(false);
        setPhotoUrl(`${photoApiUrl}?v=${Date.now()}`);
        setForm({
          firstName: user.firstName || "",
          lastName: user.lastName || "",
          description: user.description || "",
          dob: formatDateForInput(user.dob),
          phoneNumber: user.phoneNumber || "",
          githubLink: user.githubLink || "",
          linkedinLink: user.linkedinLink || "",
          resumeTitle: user.resumeTitle || "",
          resumeUrl: isExternalUrl(savedResumeUrl) ? savedResumeUrl : "",
        });
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          setError("Unauthorized. Please log in to edit your profile.");
        } else if (err.response?.status === 403) {
          setError(
            err.response?.data?.error ||
              "Forbidden. You can only edit your own profile."
          );
        } else {
          setError(
            err.response?.data?.error ||
              "Could not load your profile details right now."
          );
        }
      } else {
        setError("An unexpected error occurred while loading your profile.");
      }
    } finally {
      setLoading(false);
    }
  }, [apiUrl, id, photoApiUrl]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoStatus(null);

    if (file.size > MAX_PHOTO_SIZE_BYTES) {
      setPhotoStatus({
        type: "error",
        text: "Profile photo must be 5 MB or smaller.",
      });
      e.target.value = "";
      return;
    }

    const normalizedType =
      file.type === "image/jpg" ? "image/jpeg" : file.type.toLowerCase();
    if (!ALLOWED_PHOTO_TYPES.has(normalizedType)) {
      setPhotoStatus({
        type: "error",
        text: "Only JPEG, PNG, WebP, or GIF images are allowed.",
      });
      e.target.value = "";
      return;
    }

    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append("photo", file);

      const res = await axios.post(photoApiUrl, formData, {
        withCredentials: true,
      });

      setPhotoImgError(false);
      setPhotoUrl(res.data?.photoUrl || `${photoApiUrl}?v=${Date.now()}`);
      setPhotoStatus({
        type: "success",
        text: res.data?.message || "Profile photo updated.",
      });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setPhotoStatus({
          type: "error",
          text:
            err.response?.data?.error ||
            "Could not upload profile photo. Please try again.",
        });
      } else {
        setPhotoStatus({
          type: "error",
          text: "An unexpected error occurred while uploading your photo.",
        });
      }
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) {
        photoInputRef.current.value = "";
      }
    }
  }

  async function handlePhotoRemove() {
    setPhotoStatus(null);
    setRemovingPhoto(true);
    try {
      await axios.delete(photoApiUrl, { withCredentials: true });
      setPhotoUrl("");
      setPhotoImgError(true);
      setPhotoStatus({
        type: "success",
        text: "Profile photo removed.",
      });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setPhotoStatus({
          type: "error",
          text:
            err.response?.data?.error ||
            "Could not remove profile photo. Please try again.",
        });
      } else {
        setPhotoStatus({
          type: "error",
          text: "An unexpected error occurred while removing your photo.",
        });
      }
    } finally {
      setRemovingPhoto(false);
    }
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (name === "resumeUrl" && value.trim()) {
      setRemoveResume(false);
    }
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
    setRemoveResume(false);
    if (!form.resumeTitle.trim()) {
      setForm((prev) => ({
        ...prev,
        resumeTitle: file.name.replace(/\.[^/.]+$/, ""),
        resumeUrl: "",
      }));
    } else {
      setForm((prev) => ({ ...prev, resumeUrl: "" }));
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

  function handleRemoveResume() {
    setResumeFile(null);
    setExistingResumeUrl("");
    setExistingResumeFileName("");
    setRemoveResume(true);
    setForm((prev) => ({ ...prev, resumeUrl: "", resumeTitle: "" }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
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

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First name and last name are required.");
      return;
    }

    const trimmedResumeUrl = form.resumeUrl.trim();
    if (!resumeFile && trimmedResumeUrl && !isExternalUrl(trimmedResumeUrl)) {
      setError("Resume link must start with https:// or http://.");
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
        const payload: Record<string, string | null> = {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          description: form.description.trim(),
          dob: form.dob || null,
          phoneNumber: form.phoneNumber.trim(),
          githubLink: form.githubLink.trim(),
          linkedinLink: form.linkedinLink.trim(),
        };

        if (removeResume) {
          payload.resumeUrl = "";
        } else if (trimmedResumeUrl) {
          payload.resumeUrl = trimmedResumeUrl;
          payload.resumeTitle = form.resumeTitle.trim() || "My Resume";
        }

        res = await axios.patch(apiUrl, payload, { withCredentials: true });
      }

      const updatedUser = res.data?.user;
      if (updatedUser) {
        const savedResumeUrl = updatedUser.resumeUrl || "";
        setExistingResumeUrl(savedResumeUrl);
        setExistingResumeFileName(updatedUser.resumeFileName || "");
        setRemoveResume(false);
        setForm((prev) => ({
          ...prev,
          description: updatedUser.description ?? prev.description,
          resumeTitle: updatedUser.resumeTitle || "",
          resumeUrl: isExternalUrl(savedResumeUrl) ? savedResumeUrl : "",
        }));
      }

      handleClearSelectedFile();
      setSuccess(res.data?.message || "Profile updated successfully.");

      if (username) {
        setTimeout(() => {
          router.push(
            `/components/explore/public-view/${encodeURIComponent(username)}/view`
          );
        }, 800);
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error ||
            "Could not update profile. Please try again."
        );
      } else {
        setError("An unexpected error occurred while updating your profile.");
      }
    } finally {
      setSaving(false);
    }
  }

  const hasVisiblePhoto = Boolean(photoUrl) && !photoImgError;

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-7 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-10">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs tracking-wider text-cyan-300">
            {username ? `@${username}` : "PROFILE"}
          </span>
          <h1 className="mt-4 bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
            Edit Profile
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Update your profile photo, personal details, description, social links, and resume.
            {email && (
              <span className="mt-1 block font-mono text-xs text-slate-500">
                Signed in as {email}
              </span>
            )}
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

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-12 animate-pulse rounded-xl bg-slate-800/70"
            />
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Profile Photo Section */}
          <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#050811]/70 p-5">
            <div className="flex flex-wrap items-center gap-5">
              {/* Avatar Preview */}
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-700/80 bg-gradient-to-br from-cyan-400 to-indigo-500 font-mono text-2xl font-black text-slate-950 shadow-lg shadow-cyan-500/15">
                {hasVisiblePhoto ? (
                  <img
                    src={photoUrl}
                    alt={`${form.firstName || username || "User"} profile photo`}
                    onError={() => setPhotoImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{getInitials(form.firstName, form.lastName, username)}</span>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <h2 className="font-mono text-xs uppercase tracking-wider text-cyan-300">
                    Profile Photo
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    JPEG, PNG, WebP, or GIF (max 5 MB). Saves immediately when selected.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label
                    htmlFor="profilePhotoInput"
                    className={`cursor-pointer rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25 ${
                      uploadingPhoto ? "pointer-events-none opacity-60" : ""
                    }`}
                  >
                    {uploadingPhoto
                      ? "Uploading..."
                      : hasVisiblePhoto
                        ? "Change Photo"
                        : "Upload Photo"}
                  </label>
                  <input
                    ref={photoInputRef}
                    id="profilePhotoInput"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handlePhotoUpload}
                    disabled={uploadingPhoto || removingPhoto}
                    className="hidden"
                  />

                  {hasVisiblePhoto && (
                    <button
                      type="button"
                      onClick={handlePhotoRemove}
                      disabled={removingPhoto || uploadingPhoto}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20 disabled:opacity-60"
                    >
                      {removingPhoto ? "Removing..." : "Remove Photo"}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {photoStatus && (
              <div
                className={`rounded-xl border px-3.5 py-2 text-xs ${
                  photoStatus.type === "success"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-200"
                }`}
              >
                {photoStatus.text}
              </div>
            )}
          </div>

          {/* First Name & Last Name */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="firstName"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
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
                placeholder="e.g. Bireshwar"
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
              />
            </div>

            <div>
              <label
                htmlFor="lastName"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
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
                placeholder="e.g. Deb"
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
            >
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              value={form.description}
              onChange={handleChange}
              placeholder="Write a short bio about yourself, your skills, or what you build..."
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
            />
          </div>

          {/* DOB & Phone Number */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="dob"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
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
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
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
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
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
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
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

          {/* Resume Upload / Replace Section */}
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#050811]/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-mono text-xs uppercase tracking-wider text-cyan-300">
                  Resume
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Upload a PDF, DOC, or DOCX (max 5 MB), or paste your own link below.
                </p>
              </div>

              {(existingResumeUrl || resumeFile) && (
                <button
                  type="button"
                  onClick={handleRemoveResume}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
                >
                  Remove Resume
                </button>
              )}
            </div>

            {existingResumeUrl && !resumeFile && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-200">
                    {existingResumeFileName || form.resumeTitle || "Current Resume"}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    {existingResumeUrl}
                  </p>
                </div>
                <a
                  href={existingResumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/20"
                >
                  View ↗
                </a>
              </div>
            )}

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
                  {existingResumeUrl ? "Replace File" : "Upload File"}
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
            <Link
              href={
                username
                  ? `/components/explore/public-view/${encodeURIComponent(
                      username
                    )}/view`
                  : "/components/explore/showprofiles"
              }
              className="rounded-xl border border-slate-700/80 bg-[#050811] px-5 py-3 text-sm font-semibold text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-7 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function EditProfilePage() {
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
          <EditProfileContent />
        </Suspense>
      </main>
    </div>
  );
}