import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";
import { Experience } from "@/models/experienceModel";

type RouteContext = {
  params: Promise<{ id: string }>;
};

interface TokenPayload {
  id?: string;
  userId?: string;
  username?: string;
  email?: string;
}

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
        { error: "Please verify your email before adding experience." },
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

    const experiences = await Experience.find({ userId: id })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, experiences }, { status: 200 });
  } catch (error) {
    console.error("GET add-experience error:", error);
    return NextResponse.json(
      { error: "Failed to fetch experiences." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await authorizeOwner(req, id);
    if (!auth.ok) return auth.response;

    const body = await req.json();
    const role = typeof body.role === "string" ? body.role.trim() : "";
    const company = typeof body.company === "string" ? body.company.trim() : "";

    if (!role || !company) {
      return NextResponse.json(
        { error: "Role and company are required." },
        { status: 400 }
      );
    }

    const experience = await Experience.create({
      userId: id,
      role,
      company,
      duration:
        typeof body.duration === "string" && body.duration.trim()
          ? body.duration.trim()
          : undefined,
      location:
        typeof body.location === "string" && body.location.trim()
          ? body.location.trim()
          : undefined,
      description:
        typeof body.description === "string" && body.description.trim()
          ? body.description.trim()
          : undefined,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Experience added successfully.",
        experience,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST add-experience error:", error);
    return NextResponse.json(
      { error: "Failed to add experience." },
      { status: 500 }
    );
  }
}