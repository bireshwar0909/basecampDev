import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";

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

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await authorizeOwner(req, id);
    if (!auth.ok) return auth.response;

    const user = await User.findById(id).select(PROFILE_FIELDS).lean();
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, user }, { status: 200 });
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

    const body = await req.json();
    const updates: Record<string, unknown> = {};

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

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid profile fields provided to update." },
        { status: 400 }
      );
    }

    const updatedUser = await User.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .select(PROFILE_FIELDS)
      .lean();

    return NextResponse.json(
      {
        success: true,
        message: "Profile updated successfully.",
        user: updatedUser,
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