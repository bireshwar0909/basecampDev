"use client";

import React, { Suspense, useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";

interface CertificateFormData {
  title: string;
  issuer: string;
  issueDate: string;
  credentialId: string;
  credentialUrl: string;
  description: string;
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
  fileName?: string;
  mimeType?: string;
  fileSize?: number | null;
  hasFile?: boolean;
  fileUrl?: string;
}

const INITIAL_FORM: CertificateFormData = {
  title: "",
  issuer: "",
  issueDate: "",
  credentialId: "",
  credentialUrl: "",
  description: "",
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;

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
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function formatSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ensureUrl(url?: string): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function AddCertificatesContent() {
  const params = useParams<{ id?: string; username?: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const id = params?.id ?? "";
  const queryUsername = searchParams?.get("username")?.trim() ?? "";
  const paramUsername = params?.username?.trim() ?? "";
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState<CertificateFormData>(INITIAL_FORM);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [ownerUsername, setOwnerUsername] = useState<string>("");

  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const apiUrl = `/api/user/${encodeURIComponent(id)}/add-certificates`;
  const resolvedUsername = paramUsername || queryUsername || ownerUsername;
  const cancelHref = resolvedUsername
    ? `/components/explore/public-view/${encodeURIComponent(resolvedUsername)}/view`
    : "/components/explore/main";

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const loadCertificates = useCallback(async () => {
    if (!id) {
      setError("User ID is missing from the URL.");
      setLoadingList(false);
      return;
    }

    setLoadingList(true);
    try {
      const res = await axios.get(apiUrl, { withCredentials: true });
      setCertificates(
        Array.isArray(res.data?.certificates) ? res.data.certificates : []
      );
      const apiUsername =
        res.data?.user?.username || res.data?.username || "";
      if (typeof apiUsername === "string" && apiUsername.trim()) {
        setOwnerUsername(apiUsername.trim());
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          setError("Unauthorized. Please log in to add certificates.");
        } else if (err.response?.status === 403) {
          setError(
            err.response?.data?.error ||
              "Forbidden. You can only manage your own certificates."
          );
        }
      }
    } finally {
      setLoadingList(false);
    }
  }, [apiUrl, id]);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError(null);
    if (success) setSuccess(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setError(null);
    setSuccess(null);

    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
    }

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError("Certificate file must be 5 MB or smaller.");
      e.target.value = "";
      setSelectedFile(null);
      return;
    }

    const isImage = file.type.startsWith("image/");
    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    if (!isImage && !isPdf) {
      setError("Please upload a PDF or image file (PNG, JPG, JPEG, WEBP).");
      e.target.value = "";
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    if (isImage) {
      setImagePreviewUrl(URL.createObjectURL(file));
    }
  }

  function clearSelectedFile() {
    if (imagePreviewUrl) {
      URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
    }
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!id) {
      setError("User ID is missing from the URL.");
      return;
    }

    if (!form.title.trim() || !form.issuer.trim()) {
      setError("Certificate title and issuer are required.");
      return;
    }

    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append("title", form.title.trim());
      fd.append("issuer", form.issuer.trim());
      if (form.issueDate) fd.append("issueDate", form.issueDate);
      if (form.credentialId.trim()) {
        fd.append("credentialId", form.credentialId.trim());
      }
      if (form.credentialUrl.trim()) {
        fd.append("credentialUrl", form.credentialUrl.trim());
      }
      if (form.description.trim()) {
        fd.append("description", form.description.trim());
      }
      if (selectedFile) {
        fd.append("certificateFile", selectedFile);
      }

      const res = await axios.post(apiUrl, fd, { withCredentials: true });
      const created: CertificateItem | undefined = res.data?.certificate;

      if (created) {
        setCertificates((prev) => [created, ...prev]);
      }

      setForm(INITIAL_FORM);
      clearSelectedFile();
      setSuccess(res.data?.message || "Certificate added successfully.");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.error ||
            "Could not add certificate. Please try again."
        );
      } else {
        setError("An unexpected error occurred while adding the certificate.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-7 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-10">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs tracking-wider text-cyan-300">
              CERTIFICATES
            </span>
            <h1 className="mt-4 bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent">
              Add Certificate
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Upload a PDF or image certificate, or link an external credential URL.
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="title"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Certificate Title <span className="text-cyan-400">*</span>
              </label>
              <input
                id="title"
                name="title"
                type="text"
                required
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. AWS Certified Cloud Practitioner"
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
              />
            </div>

            <div>
              <label
                htmlFor="issuer"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Issuer <span className="text-cyan-400">*</span>
              </label>
              <input
                id="issuer"
                name="issuer"
                type="text"
                required
                value={form.issuer}
                onChange={handleChange}
                placeholder="e.g. Amazon Web Services"
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="issueDate"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Issue Date
              </label>
              <input
                id="issueDate"
                name="issueDate"
                type="date"
                value={form.issueDate}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 outline-none transition-colors [color-scheme:dark] focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
              />
            </div>

            <div>
              <label
                htmlFor="credentialId"
                className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
              >
                Credential ID
              </label>
              <input
                id="credentialId"
                name="credentialId"
                type="text"
                value={form.credentialId}
                onChange={handleChange}
                placeholder="e.g. ABC-123456"
                className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
              />
            </div>
          </div>

          {/* PDF or Image Upload */}
          <div>
            <label
              htmlFor="certificateFile"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
            >
              Certificate File (PDF or Image, max 5 MB)
            </label>
            <div className="rounded-2xl border border-dashed border-slate-700 bg-[#050811]/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  ref={fileInputRef}
                  id="certificateFile"
                  name="certificateFile"
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/jpg,image/webp"
                  onChange={handleFileChange}
                  className="text-xs text-slate-300 file:mr-4 file:rounded-lg file:border file:border-cyan-400/40 file:bg-cyan-500/15 file:px-3.5 file:py-2 file:font-semibold file:text-cyan-200 hover:file:bg-cyan-500/25"
                />
                {selectedFile && (
                  <button
                    type="button"
                    onClick={clearSelectedFile}
                    className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-rose-400/50 hover:text-rose-200"
                  >
                    Remove file
                  </button>
                )}
              </div>

              {selectedFile && (
                <div className="mt-3 flex items-center gap-4">
                  {imagePreviewUrl ? (
                    <img
                      src={imagePreviewUrl}
                      alt="Certificate preview"
                      className="h-16 w-24 rounded-lg border border-slate-700 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-24 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 font-mono text-xs font-bold text-cyan-300">
                      PDF
                    </div>
                  )}
                  <div className="min-w-0 text-xs">
                    <p className="truncate font-semibold text-slate-200">
                      {selectedFile.name}
                    </p>
                    <p className="text-slate-400">
                      {formatSize(selectedFile.size)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="credentialUrl"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
            >
              Credential URL (optional)
            </label>
            <input
              id="credentialUrl"
              name="credentialUrl"
              type="url"
              value={form.credentialUrl}
              onChange={handleChange}
              placeholder="https://www.credly.com/badges/..."
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
            />
          </div>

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
              placeholder="Briefly describe what you learned or achieved..."
              className="w-full rounded-xl border border-slate-700/80 bg-[#050811] px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/50"
            />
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
                    router.push("/components/explore/main");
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
              {submitting ? "Adding..." : "Add Certificate"}
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Your Certificates</h2>
          <span className="font-mono text-xs text-slate-400">
            {certificates.length} total
          </span>
        </div>

        {loadingList ? (
          <div className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />
        ) : certificates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-500">
            No certificates added yet. Use the form above to add your first one.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {certificates.map((cert, idx) => (
              <div
                key={cert._id || cert.id || idx}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur-xl"
              >
                <h3 className="text-base font-bold text-white">{cert.title}</h3>
                <p className="mt-1 text-sm font-medium text-cyan-300">
                  {cert.issuer}
                  {cert.issueDate && (
                    <span className="text-slate-400">
                      {" "}
                      · {formatDate(cert.issueDate)}
                    </span>
                  )}
                </p>
                {cert.credentialId && (
                  <p className="mt-1 font-mono text-[11px] text-slate-500">
                    ID: {cert.credentialId}
                  </p>
                )}
                {cert.description && (
                  <p className="mt-2.5 text-sm text-slate-400">
                    {cert.description}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold">
                  {cert.fileUrl && (
                    <a
                      href={cert.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-300 hover:underline"
                    >
                      View {cert.mimeType === "application/pdf" ? "PDF" : "Image"} ↗
                    </a>
                  )}
                  {cert.credentialUrl && (
                    <a
                      href={ensureUrl(cert.credentialUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-cyan-300 hover:underline"
                    >
                      Verify Credential ↗
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AddCertificatesPage() {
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
          <AddCertificatesContent />
        </Suspense>
      </main>
    </div>
  );
}