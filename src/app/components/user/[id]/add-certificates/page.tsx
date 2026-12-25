"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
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
}

const INITIAL_FORM: CertificateFormData = {
  title: "",
  issuer: "",
  issueDate: "",
  credentialId: "",
  credentialUrl: "",
  description: "",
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

function AddCertificatesContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id ?? "";

  const [form, setForm] = useState<CertificateFormData>(INITIAL_FORM);
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const apiUrl = `/api/user/${encodeURIComponent(id)}/add-certificates`;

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
      const payload = {
        title: form.title.trim(),
        issuer: form.issuer.trim(),
        issueDate: form.issueDate || undefined,
        credentialId: form.credentialId.trim() || undefined,
        credentialUrl: form.credentialUrl.trim() || undefined,
        description: form.description.trim() || undefined,
      };

      const res = await axios.post(apiUrl, payload, { withCredentials: true });
      const created: CertificateItem | undefined = res.data?.certificate;

      if (created) {
        setCertificates((prev) => [created, ...prev]);
      }

      setForm(INITIAL_FORM);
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
      {/* Add Certificate Form Card */}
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
              Showcase verified credentials, courses, and certifications on your portfolio.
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
          {/* Title & Issuer */}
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

          {/* Issue Date & Credential ID */}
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

          {/* Credential URL */}
          <div>
            <label
              htmlFor="credentialUrl"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-slate-300"
            >
              Credential URL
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
            <Link
              href="/components/explore/showprofiles"
              className="rounded-xl border border-slate-700/80 bg-[#050811] px-5 py-3 text-sm font-semibold text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
            >
              Cancel
            </Link>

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

      {/* Existing Certificates Preview */}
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
                {cert.credentialUrl && (
                  <a
                    href={ensureUrl(cert.credentialUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block text-xs font-semibold text-cyan-300 hover:underline"
                  >
                    Verify Credential ↗
                  </a>
                )}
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
          <AddCertificatesContent />
        </Suspense>
      </main>
    </div>
  );
}