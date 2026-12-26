import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";
import { Resume } from "@/models/resumeModel";

type RouteContext = {
  params: Promise<{ username: string }>;
};

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "session";

const ALLOWED_RESUME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

interface AuthPayload {
  userId?: string;
  id?: string;
  username?: string;
  email?: string;
}

async function authorizeByUsername(req: NextRequest, targetUsername: string) {
  const normalizedTarget = decodeURIComponent(targetUsername).trim();
  if (!normalizedTarget) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Username is required." },
        { status: 400 }
      ),
    };
  }

  const token =
    req.cookies.get(SESSION_COOKIE_NAME)?.value ||
    req.cookies.get("token")?.value;

  if (!token) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Unauthorized. Please log in first." },
        { status: 401 }
      ),
    };
  }

  const secret = process.env.TOKEN_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Server auth configuration error." },
        { status: 500 }
      ),
    };
  }

  let payload: AuthPayload;
  try {
    payload = jwt.verify(token, secret) as AuthPayload;
  } catch {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Invalid or expired session. Please log in again." },
        { status: 401 }
      ),
    };
  }

  await connect();

  const user = await User.findOne({ username: normalizedTarget }).select(
    "_id username email isVerified firstName lastName description dob phoneNumber githubLink linkedinLink"
  );

  if (!user) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "User not found." }, { status: 404 }),
    };
  }

  const sessionUserId = payload.id || payload.userId;
  const isOwnerById =
    sessionUserId && String(user._id) === String(sessionUserId);
  const isOwnerByUsername =
    payload.username &&
    payload.username.toLowerCase() === user.username.toLowerCase();

  if (!isOwnerById && !isOwnerByUsername) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Forbidden. You can only edit your own profile." },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, user };
}

function parseOptionalDate(value: unknown): Date | null | undefined | "invalid" {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? "invalid" : parsed;
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const { username } = await context.params;
    const auth = await authorizeByUsername(req, username);
    if (!auth.ok) return auth.response;

    const userId = String(auth.user._id);
    const contentType = req.headers.get("content-type") || "";
    const updateFields: Record<string, unknown> = {};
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
      const description = getString("description");
      const phoneNumber = getString("phoneNumber");
      const githubLink = getString("githubLink");
      const linkedinLink = getString("linkedinLink");
      const resumeTitle = getString("resumeTitle");
      const resumeUrlField = getString("resumeUrl");
      const resumeFile = formData.get("resume");

      const dob = parseOptionalDate(getString("dob"));
      if (dob === "invalid") {
        return NextResponse.json(
          { error: "Please provide a valid date of birth." },
          { status: 400 }
        );
      }

      if (firstName !== undefined) updateFields.firstName = firstName.trim();
      if (lastName !== undefined) updateFields.lastName = lastName.trim();
      if (description !== undefined)
        updateFields.description = description.trim();
      if (dob !== undefined) updateFields.dob = dob;
      if (phoneNumber !== undefined)
        updateFields.phoneNumber = phoneNumber.trim();
      if (githubLink !== undefined) updateFields.githubLink = githubLink.trim();
      if (linkedinLink !== undefined)
        updateFields.linkedinLink = linkedinLink.trim();

      if (resumeFile instanceof File && resumeFile.size > 0) {
        if (resumeFile.size > MAX_RESUME_SIZE_BYTES) {
          return NextResponse.json(
            { error: "Resume file must be 5 MB or smaller." },
            { status: 400 }
          );
        }

        if (resumeFile.type && !ALLOWED_RESUME_TYPES.has(resumeFile.type)) {
          return NextResponse.json(
            { error: "Only PDF, DOC, or DOCX resume files are allowed." },
            { status: 400 }
          );
        }

        const bytes = await resumeFile.arrayBuffer();
        const fileBuffer = Buffer.from(bytes);

        resumeDoc = await Resume.findOneAndUpdate(
          { userId },
          {
            $set: {
              title: resumeTitle?.trim() || "My Resume",
              fileUrl: `/api/user/${userId}/resume`,
              fileName: resumeFile.name,
              mimeType: resumeFile.type || "application/pdf",
              fileSize: resumeFile.size,
              data: fileBuffer,
            },
          },
          { upsert: true, new: true, runValidators: true }
        )
          .select("title fileUrl fileName mimeType fileSize updatedAt")
          .lean();
        resumeUpdated = true;
      } else if (resumeUrlField !== undefined) {
        const trimmedUrl = resumeUrlField.trim();
        if (!trimmedUrl) {
          await Resume.findOneAndDelete({ userId });
          resumeDoc = null;
          resumeUpdated = true;
        } else {
          const updateOp: Record<string, unknown> = {
            $set: {
              title: resumeTitle?.trim() || "My Resume",
              fileUrl: trimmedUrl,
            },
          };
          if (/^https?:\/\//i.test(trimmedUrl)) {
            updateOp.$unset = { data: "" };
          }

          resumeDoc = await Resume.findOneAndUpdate({ userId }, updateOp, {
            upsert: true,
            new: true,
            runValidators: true,
          })
            .select("title fileUrl fileName mimeType fileSize updatedAt")
            .lean();
          resumeUpdated = true;
        }
      }
    } else {
      const body = await req.json();

      const firstName =
        typeof body.firstName === "string" ? body.firstName.trim() : undefined;
      const lastName =
        typeof body.lastName === "string" ? body.lastName.trim() : undefined;
      const description =
        typeof body.description === "string"
          ? body.description.trim()
          : undefined;
      const phoneNumber =
        typeof body.phoneNumber === "string"
          ? body.phoneNumber.trim()
          : undefined;
      const githubLink =
        typeof body.githubLink === "string"
          ? body.githubLink.trim()
          : undefined;
      const linkedinLink =
        typeof body.linkedinLink === "string"
          ? body.linkedinLink.trim()
          : undefined;

      const dob = parseOptionalDate(body.dob);
      if (dob === "invalid") {
        return NextResponse.json(
          { error: "Please provide a valid date of birth." },
          { status: 400 }
        );
      }

      if (firstName !== undefined) updateFields.firstName = firstName;
      if (lastName !== undefined) updateFields.lastName = lastName;
      if (description !== undefined) updateFields.description = description;
      if (dob !== undefined) updateFields.dob = dob;
      if (phoneNumber !== undefined) updateFields.phoneNumber = phoneNumber;
      if (githubLink !== undefined) updateFields.githubLink = githubLink;
      if (linkedinLink !== undefined) updateFields.linkedinLink = linkedinLink;

      if (body.resumeUrl !== undefined) {
        const trimmedUrl =
          typeof body.resumeUrl === "string" ? body.resumeUrl.trim() : "";

        if (!trimmedUrl) {
          await Resume.findOneAndDelete({ userId });
          resumeDoc = null;
          resumeUpdated = true;
        } else {
          const updateOp: Record<string, unknown> = {
            $set: {
              title:
                typeof body.resumeTitle === "string" &&
                body.resumeTitle.trim()
                  ? body.resumeTitle.trim()
                  : "My Resume",
              fileUrl: trimmedUrl,
              ...(typeof body.resumeFileName === "string" &&
              body.resumeFileName.trim()
                ? { fileName: body.resumeFileName.trim() }
                : {}),
            },
          };
          if (/^https?:\/\//i.test(trimmedUrl)) {
            updateOp.$unset = { data: "" };
          }

          resumeDoc = await Resume.findOneAndUpdate({ userId }, updateOp, {
            upsert: true,
            new: true,
            runValidators: true,
          })
            .select("title fileUrl fileName mimeType fileSize updatedAt")
            .lean();
          resumeUpdated = true;
        }
      }
    }

    if (Object.keys(updateFields).length === 0 && !resumeUpdated) {
      return NextResponse.json(
        { error: "No valid profile fields or resume provided to update." },
        { status: 400 }
      );
    }

    const updatedUser =
      Object.keys(updateFields).length > 0
        ? await User.findByIdAndUpdate(
            auth.user._id,
            { $set: updateFields },
            { new: true, runValidators: true }
          )
            .select(
              "_id username email isVerified firstName lastName description dob phoneNumber githubLink linkedinLink updatedAt"
            )
            .lean()
        : await User.findById(auth.user._id)
            .select(
              "_id username email isVerified firstName lastName description dob phoneNumber githubLink linkedinLink updatedAt"
            )
            .lean();

    if (!updatedUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (!resumeUpdated) {
      resumeDoc = await Resume.findOne({ userId })
        .select("title fileUrl fileName mimeType fileSize updatedAt")
        .lean();
    }

    return NextResponse.json(
      {
        success: true,
        message: "Profile details saved successfully.",
        user: {
          id: String(updatedUser._id),
          username: updatedUser.username,
          email: updatedUser.email,
          isVerified: Boolean(updatedUser.isVerified),
          firstName: updatedUser.firstName ?? "",
          lastName: updatedUser.lastName ?? "",
          description: updatedUser.description ?? "",
          dob: updatedUser.dob ?? null,
          phoneNumber: updatedUser.phoneNumber ?? "",
          githubLink: updatedUser.githubLink ?? "",
          linkedinLink: updatedUser.linkedinLink ?? "",
          resumeUrl: resumeDoc?.fileUrl ?? "",
          resumeTitle: resumeDoc?.title ?? "",
          resumeFileName: resumeDoc?.fileName ?? "",
          updatedAt: updatedUser.updatedAt,
        },
        resume: resumeDoc || null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "PATCH /api/explore/public-view/[username]/form error:",
      error
    );
    return NextResponse.json(
      { error: "Failed to save profile details." },
      { status: 500 }
    );
  }
}