import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";
import { ProfilePhoto } from "@/models/profilePhotoModel";

type RouteContext = {
  params: Promise<{ id: string }>;
};

interface TokenPayload {
  id?: string;
  userId?: string;
  username?: string;
  email?: string;
}

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function toBuffer(raw: unknown): Buffer | null {
  if (!raw) return null;
  if (Buffer.isBuffer(raw)) return raw;
  if (raw instanceof Uint8Array) return Buffer.from(raw);

  const binaryLike = raw as { buffer?: Buffer | Uint8Array };
  if (binaryLike?.buffer) {
    return Buffer.isBuffer(binaryLike.buffer)
      ? binaryLike.buffer
      : Buffer.from(binaryLike.buffer);
  }

  return null;
}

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

  return { ok: true as const, userId: targetId };
}

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    await connect();
    const photo = await ProfilePhoto.findOne({ userId: id })
      .select("+data fileName mimeType updatedAt")
      .lean();

    const buffer = toBuffer(photo?.data);
    if (!buffer || buffer.byteLength === 0) {
      return NextResponse.json(
        { error: "Profile photo not found." },
        { status: 404 }
      );
    }

    const safeName = (photo?.fileName || "profile-photo").replace(
      /["\r\n]/g,
      "_"
    );
    const forceDownload = req.nextUrl.searchParams.get("download") === "1";

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": photo?.mimeType || "image/jpeg",
        "Content-Length": String(buffer.byteLength),
        "Content-Disposition": `${forceDownload ? "attachment" : "inline"}; filename="${safeName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=60, must-revalidate",
      },
    });
  } catch (error) {
    console.error("GET profile photo error:", error);
    return NextResponse.json(
      { error: "Failed to load profile photo." },
      { status: 500 }
    );
  }
}

async function upsertProfilePhoto(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await authorizeOwner(req, id);
    if (!auth.ok) return auth.response;

    const contentType = req.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json(
        { error: "Expected multipart/form-data with a photo file." },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("photo") ?? formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "Please select an image file to upload." },
        { status: 400 }
      );
    }

    if (file.size > MAX_PHOTO_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Profile photo must be 5 MB or smaller." },
        { status: 400 }
      );
    }

    const normalizedType =
      file.type === "image/jpg" ? "image/jpeg" : file.type.toLowerCase();

    if (!ALLOWED_IMAGE_TYPES.has(normalizedType)) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, WebP, or GIF images are allowed." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const userObjectId = new mongoose.Types.ObjectId(id);

    const saved = await ProfilePhoto.findOneAndUpdate(
      { userId: userObjectId },
      {
        $set: {
          userId: userObjectId,
          fileName: file.name,
          mimeType: normalizedType,
          fileSize: file.size,
          data: bytes,
        },
      },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    )
      .select("_id userId fileName mimeType fileSize updatedAt")
      .lean();

    return NextResponse.json(
      {
        success: true,
        message: "Profile photo updated successfully.",
        photoUrl: `/api/user/${encodeURIComponent(id)}/profile-photo?v=${Date.now()}`,
        photo: saved,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Upload profile photo error:", error);
    return NextResponse.json(
      { error: "Failed to upload profile photo." },
      { status: 500 }
    );
  }
}

export const POST = upsertProfilePhoto;
export const PUT = upsertProfilePhoto;
export const PATCH = upsertProfilePhoto;

export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await authorizeOwner(req, id);
    if (!auth.ok) return auth.response;

    await ProfilePhoto.findOneAndDelete({ userId: id });

    return NextResponse.json(
      { success: true, message: "Profile photo removed." },
      { status: 200 }
    );
  } catch (error) {
    console.error("DELETE profile photo error:", error);
    return NextResponse.json(
      { error: "Failed to remove profile photo." },
      { status: 500 }
    );
  }
}