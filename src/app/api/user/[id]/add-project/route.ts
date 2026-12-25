import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";
import { Project } from "@/models/projectModel";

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

  const token = req.cookies.get("token")?.value;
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
        { error: "Please verify your email before adding projects." },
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

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await authorizeOwner(req, id);
    if (!auth.ok) return auth.response;

    const projects = await Project.find({ userId: id })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, projects }, { status: 200 });
  } catch (error) {
    console.error("GET add-project error:", error);
    return NextResponse.json(
      { error: "Failed to fetch projects." },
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
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";

    if (!title || !description) {
      return NextResponse.json(
        { error: "Project title and description are required." },
        { status: 400 }
      );
    }

    const techStack = Array.isArray(body.techStack)
      ? body.techStack
          .filter((item: unknown): item is string => typeof item === "string")
          .map((item:any) => item.trim())
          .filter(Boolean)
      : typeof body.techStack === "string"
        ? body.techStack
            .split(",")
            .map((item:any) => item.trim())
            .filter(Boolean)
        : [];

    const startDate = parseOptionalDate(body.startDate);
    const endDate = parseOptionalDate(body.endDate);

    if (startDate === "invalid" || endDate === "invalid") {
      return NextResponse.json(
        { error: "Invalid startDate or endDate." },
        { status: 400 }
      );
    }

    const project = await Project.create({
      userId: id,
      title,
      description,
      techStack,
      repoUrl:
        typeof body.repoUrl === "string" && body.repoUrl.trim()
          ? body.repoUrl.trim()
          : undefined,
      liveUrl:
        typeof body.liveUrl === "string" && body.liveUrl.trim()
          ? body.liveUrl.trim()
          : undefined,
      startDate,
      endDate,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Project added successfully.",
        project,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST add-project error:", error);
    return NextResponse.json(
      { error: "Failed to add project." },
      { status: 500 }
    );
  }
}