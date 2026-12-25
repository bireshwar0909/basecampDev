import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import path from "path";
import { mkdir, writeFile } from "fs/promises";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";
import { Resume } from "@/models/resumeModel";

type RouteContext = {
  params: Promise<{ id: string }>;
};

interface TokenPayload {
  id?: string;
  userId?: string;
  username?: string;
  email?: string;
}

const PROFILE_FIELDS =
  "username email isVerified firstName lastName dob phoneNumber githubLink linkedinLink";

const ALLOWED_RESUME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

async function authorizeOwner(req: NextRequest, targetId: string) {
  if (!mongoose.Types.ObjectId.isValid(targetId)) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Invalid user ID." }, { status: 400 }),
    };
  }

  const token = req.cookies.get("token")?.value;
  if (!token) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    };
  }

  const secret = process.env.TOKEN_SECRET;
  if (!secret) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "TOKEN_SECRET is not configured." },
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
        { error: "Please verify your email before editing your profile." },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, userId: targetId };
}

function buildUserResponse(
  user: Record<string, unknown>,
  resume: {
    fileUrl?: string;
    title?: string;
    fileName?: string;
    updatedAt?: Date;
  } | null
) {
  return {
    ...user,
    resumeUrl: resume?.fileUrl || "",
    resumeTitle: resume?.title || "",
    resumeFileName: resume?.fileName || "",
    resumeUpdatedAt: resume?.updatedAt || null,
  };
}

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await authorizeOwner(req, id);
    if (!auth.ok) return auth.response;

    const [user, resume] = await Promise.all([
      User.findById(id).select(PROFILE_FIELDS).lean(),
      Resume.findOne({ userId: id })
        .select("title fileUrl fileName updatedAt")
        .lean(),
    ]);

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json(
      {
        success: true,
        user: buildUserResponse(user as Record<string, unknown>, resume),
        resume: resume || null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET edit-profile error:", error);
    return NextResponse.json(
      { error: "Failed to load profile." },
      { status: 500 }
    );
  }
}

async function updateProfile(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await authorizeOwner(req, id);
    if (!auth.ok) return auth.response;

    const contentType = req.headers.get("content-type") || "";
    const updates: Record<string, unknown> = {};
    let resumeUpdated = false;
    let resumeDoc = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();

      const getString = (key: string) => {
        const val = formData.get(key);
        return typeof val === "string" ? val : undefined;
      };

      const firstName = getString("firstName");
      const lastName = getString("lastName");
      const phoneNumber = getString("phoneNumber");
      const githubLink = getString("githubLink");
      const linkedinLink = getString("linkedinLink");
      const dob = getString("dob");
      const resumeTitle = getString("resumeTitle");
      const resumeUrlField = getString("resumeUrl");
      const resumeFile = formData.get("resume");

      if (firstName !== undefined) updates.firstName = firstName.trim();
      if (lastName !== undefined) updates.lastName = lastName.trim();
      if (phoneNumber !== undefined) updates.phoneNumber = phoneNumber.trim();
      if (githubLink !== undefined) updates.githubLink = githubLink.trim();
      if (linkedinLink !== undefined) updates.linkedinLink = linkedinLink.trim();

      if (dob !== undefined) {
        if (dob === "") {
          updates.dob = null;
        } else {
          const parsedDob = new Date(dob);
          if (Number.isNaN(parsedDob.getTime())) {
            return NextResponse.json(
              { error: "Invalid date of birth." },
              { status: 400 }
            );
          }
          updates.dob = parsedDob;
        }
      }

      if (resumeFile instanceof File && resumeFile.size > 0) {
        if (resumeFile.size > MAX_RESUME_SIZE_BYTES) {
          return NextResponse.json(
            { error: "Resume file must be 5 MB or smaller." },
            { status: 400 }
          );
        }

        if (
          resumeFile.type &&
          !ALLOWED_RESUME_TYPES.has(resumeFile.type)
        ) {
          return NextResponse.json(
            { error: "Only PDF, DOC, or DOCX resume files are allowed." },
            { status: 400 }
          );
        }

        const safeName = resumeFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const fileName = `${id}-${Date.now()}-${safeName}`;
        const uploadDir = path.join(process.cwd(), "public", "uploads", "resumes");
        await mkdir(uploadDir, { recursive: true });

        const bytes = await resumeFile.arrayBuffer();
        await writeFile(path.join(uploadDir, fileName), Buffer.from(bytes));

        const publicFileUrl = `/uploads/resumes/${fileName}`;

        resumeDoc = await Resume.findOneAndUpdate(
          { userId: id },
          {
            $set: {
              title: resumeTitle?.trim() || "My Resume",
              fileUrl: publicFileUrl,
              fileName: resumeFile.name,
              mimeType: resumeFile.type || "application/pdf",
              fileSize: resumeFile.size,
            },
          },
          { upsert: true, new: true, runValidators: true }
        ).lean();
        resumeUpdated = true;
      } else if (resumeUrlField !== undefined) {
        const trimmedUrl = resumeUrlField.trim();
        if (!trimmedUrl) {
          await Resume.findOneAndDelete({ userId: id });
          resumeDoc = null;
          resumeUpdated = true;
        } else {
          resumeDoc = await Resume.findOneAndUpdate(
            { userId: id },
            {
              $set: {
                title: resumeTitle?.trim() || "My Resume",
                fileUrl: trimmedUrl,
              },
            },
            { upsert: true, new: true, runValidators: true }
          ).lean();
          resumeUpdated = true;
        }
      }
    } else {
      const body = await req.json();

      if (typeof body.firstName === "string") {
        updates.firstName = body.firstName.trim();
      }
      if (typeof body.lastName === "string") {
        updates.lastName = body.lastName.trim();
      }
      if (typeof body.phoneNumber === "string") {
        updates.phoneNumber = body.phoneNumber.trim();
      }
      if (typeof body.githubLink === "string") {
        updates.githubLink = body.githubLink.trim();
      }
      if (typeof body.linkedinLink === "string") {
        updates.linkedinLink = body.linkedinLink.trim();
      }

      if (body.dob !== undefined) {
        if (body.dob === null || body.dob === "") {
          updates.dob = null;
        } else {
          const parsedDob = new Date(body.dob);
          if (Number.isNaN(parsedDob.getTime())) {
            return NextResponse.json(
              { error: "Invalid date of birth." },
              { status: 400 }
            );
          }
          updates.dob = parsedDob;
        }
      }

      if (body.resumeUrl !== undefined) {
        const trimmedUrl =
          typeof body.resumeUrl === "string" ? body.resumeUrl.trim() : "";

        if (!trimmedUrl) {
          await Resume.findOneAndDelete({ userId: id });
          resumeDoc = null;
          resumeUpdated = true;
        } else {
          resumeDoc = await Resume.findOneAndUpdate(
            { userId: id },
            {
              $set: {
                title:
                  typeof body.resumeTitle === "string" && body.resumeTitle.trim()
                    ? body.resumeTitle.trim()
                    : "My Resume",
                fileUrl: trimmedUrl,
                fileName:
                  typeof body.resumeFileName === "string" &&
                  body.resumeFileName.trim()
                    ? body.resumeFileName.trim()
                    : undefined,
              },
            },
            { upsert: true, new: true, runValidators: true }
          ).lean();
          resumeUpdated = true;
        }
      }
    }

    if (Object.keys(updates).length === 0 && !resumeUpdated) {
      return NextResponse.json(
        { error: "No valid profile fields or resume provided to update." },
        { status: 400 }
      );
    }

    const updatedUser =
      Object.keys(updates).length > 0
        ? await User.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
          )
            .select(PROFILE_FIELDS)
            .lean()
        : await User.findById(id).select(PROFILE_FIELDS).lean();

    if (!resumeUpdated) {
      resumeDoc = await Resume.findOne({ userId: id })
        .select("title fileUrl fileName updatedAt")
        .lean();
    }

    return NextResponse.json(
      {
        success: true,
        message: "Profile updated successfully.",
        user: buildUserResponse(
          updatedUser as Record<string, unknown>,
          resumeDoc
        ),
        resume: resumeDoc || null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json(
      { error: "Failed to update profile." },
      { status: 500 }
    );
  }
}

export const PATCH = updateProfile;
export const PUT = updateProfile;