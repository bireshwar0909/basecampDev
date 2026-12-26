import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";
import { Certificate } from "@/models/certificateModel";

type RouteContext = {
  params: Promise<{ id: string }>;
};

interface TokenPayload {
  id?: string;
  userId?: string;
  username?: string;
  email?: string;
}

const ALLOWED_CERT_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

const MAX_CERT_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

async function authorizeOwner(req: NextRequest, targetId: string) {
  if (!mongoose.Types.ObjectId.isValid(targetId)) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Invalid user ID." }, { status: 400 }),
    };
  }

  const token =
    req.cookies.get("token")?.value || req.cookies.get("session")?.value;
  if (!token) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }

  const secret = process.env.TOKEN_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "JWT/token secret is not configured." },
        { status: 500 }
      ),
    };
  }

  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, secret) as TokenPayload;
  } catch {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Invalid or expired token." },
        { status: 401 }
      ),
    };
  }

  const sessionUserId = payload.id ?? payload.userId;
  if (!sessionUserId || sessionUserId !== targetId) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Forbidden." }, { status: 403 }),
    };
  }

  await connect();

  const existingUser = await User.findById(targetId)
    .select("_id isVerified")
    .lean();

  if (!existingUser) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "User not found." }, { status: 404 }),
    };
  }

  if (!existingUser.isVerified) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Please verify your email before adding certificates." },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, userId: targetId };
}

function parseOptionalDate(value: unknown): Date | undefined | "invalid" {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? "invalid" : parsed;
}

function serializeCertificate(userId: string, cert: Record<string, unknown>) {
  const id = String(cert._id ?? cert.id ?? "");
  const hasFile = Boolean(cert.fileName || cert.mimeType);
  return {
    _id: id,
    id,
    userId: String(cert.userId ?? userId),
    title: cert.title,
    issuer: cert.issuer,
    issueDate: cert.issueDate ?? null,
    credentialId: cert.credentialId ?? "",
    credentialUrl: cert.credentialUrl ?? "",
    description: cert.description ?? "",
    fileName: cert.fileName ?? "",
    mimeType: cert.mimeType ?? "",
    fileSize: cert.fileSize ?? null,
    hasFile,
    fileUrl: hasFile
      ? `/api/user/${encodeURIComponent(userId)}/certificates/${encodeURIComponent(id)}/file`
      : "",
    createdAt: cert.createdAt,
    updatedAt: cert.updatedAt,
  };
}

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await authorizeOwner(req, id);
    if (!auth.ok) return auth.response;

    const rows = await Certificate.find({ userId: id })
      .select("-fileData")
      .sort({ createdAt: -1 })
      .lean();

    const certificates = rows.map((row) =>
      serializeCertificate(id, row as Record<string, unknown>)
    );

    return NextResponse.json({ success: true, certificates }, { status: 200 });
  } catch (error) {
    console.error("GET add-certificates error:", error);
    return NextResponse.json(
      { error: "Failed to fetch certificates." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await authorizeOwner(req, id);
    if (!auth.ok) return auth.response;

    const contentType = req.headers.get("content-type") || "";

    let title = "";
    let issuer = "";
    let rawIssueDate: unknown = undefined;
    let credentialId: string | undefined;
    let credentialUrl: string | undefined;
    let description: string | undefined;
    let fileName: string | undefined;
    let mimeType: string | undefined;
    let fileSize: number | undefined;
    let fileData: Buffer | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();

      const getStr = (key: string) => {
        const val = formData.get(key);
        return typeof val === "string" ? val.trim() : "";
      };

      title = getStr("title");
      issuer = getStr("issuer");
      rawIssueDate = formData.get("issueDate");
      credentialId = getStr("credentialId") || undefined;
      credentialUrl = getStr("credentialUrl") || undefined;
      description = getStr("description") || undefined;

      const file = formData.get("certificateFile");
      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_CERT_FILE_BYTES) {
          return NextResponse.json(
            { error: "Certificate file must be 5 MB or smaller." },
            { status: 400 }
          );
        }

        const detectedMime = file.type || "";
        const lowerName = file.name.toLowerCase();
        const isAllowedByMime = ALLOWED_CERT_MIME_TYPES.has(detectedMime);
        const isAllowedByExt =
          lowerName.endsWith(".pdf") ||
          lowerName.endsWith(".png") ||
          lowerName.endsWith(".jpg") ||
          lowerName.endsWith(".jpeg") ||
          lowerName.endsWith(".webp");

        if (!isAllowedByMime && !isAllowedByExt) {
          return NextResponse.json(
            { error: "Only PDF, PNG, JPG, JPEG, or WEBP files are allowed." },
            { status: 400 }
          );
        }

        const arrayBuffer = await file.arrayBuffer();
        fileData = Buffer.from(arrayBuffer);
        fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        fileSize = file.size;
        mimeType =
          detectedMime ||
          (lowerName.endsWith(".pdf") ? "application/pdf" : "image/jpeg");
      }
    } else {
      const body = await req.json();
      title = typeof body.title === "string" ? body.title.trim() : "";
      issuer = typeof body.issuer === "string" ? body.issuer.trim() : "";
      rawIssueDate = body.issueDate;
      credentialId =
        typeof body.credentialId === "string" && body.credentialId.trim()
          ? body.credentialId.trim()
          : undefined;
      credentialUrl =
        typeof body.credentialUrl === "string" && body.credentialUrl.trim()
          ? body.credentialUrl.trim()
          : undefined;
      description =
        typeof body.description === "string" && body.description.trim()
          ? body.description.trim()
          : undefined;
    }

    if (!title || !issuer) {
      return NextResponse.json(
        { error: "Certificate title and issuer are required." },
        { status: 400 }
      );
    }

    const issueDate = parseOptionalDate(rawIssueDate);
    if (issueDate === "invalid") {
      return NextResponse.json(
        { error: "Invalid issueDate." },
        { status: 400 }
      );
    }

    const created = await Certificate.create({
      userId: id,
      title,
      issuer,
      issueDate,
      credentialId,
      credentialUrl,
      description,
      fileName,
      mimeType,
      fileSize,
      fileData,
    });

    const certificate = serializeCertificate(
      id,
      created.toObject() as Record<string, unknown>
    );

    return NextResponse.json(
      {
        success: true,
        message: "Certificate added successfully.",
        certificate,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST add-certificates error:", error);
    return NextResponse.json(
      { error: "Failed to add certificate." },
      { status: 500 }
    );
  }
}