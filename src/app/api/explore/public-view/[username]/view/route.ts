import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";
import { Project } from "@/models/projectModel";
import { Certificate } from "@/models/certificateModel";
import { Feedback } from "@/models/feedbackModel";
import { Resume } from "@/models/resumeModel";

type RouteContext = {
  params: Promise<{ username: string }>;
};

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "session";

const PUBLIC_USER_FIELDS =
  "_id username isVerified firstName lastName description dob githubLink linkedinLink createdAt";

interface AuthPayload {
  userId?: string;
  id?: string;
  username?: string;
}

async function checkIsOwner(
  req: NextRequest,
  targetUserId: string,
  targetUsername: string
): Promise<boolean> {
  const token =
    req.cookies.get(SESSION_COOKIE_NAME)?.value ||
    req.cookies.get("token")?.value;

  const secret = process.env.JWT_SECRET || process.env.TOKEN_SECRET;
  if (!token || !secret) return false;

  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(secret)
    );
    const data = payload as AuthPayload;
    const sessionUserId = data.userId ?? data.id;

    const matchById =
      Boolean(sessionUserId) && String(sessionUserId) === targetUserId;
    const matchByUsername =
      Boolean(data.username) &&
      data.username!.toLowerCase() === targetUsername.toLowerCase();

    return matchById || matchByUsername;
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { username } = await context.params;
    const normalizedUsername = decodeURIComponent(username).trim();

    if (!normalizedUsername) {
      return NextResponse.json(
        { error: "Username is required." },
        { status: 400 }
      );
    }

    await connect();

    // 1. Fetch public user details
    const user = await User.findOne({ username: normalizedUsername })
      .select(PUBLIC_USER_FIELDS)
      .lean();

    if (!user) {
      return NextResponse.json(
        { error: `No profile found for @${normalizedUsername}.` },
        { status: 404 }
      );
    }

    const userId = user._id;

    // 2. Fetch related collections in parallel
    const [projects, certificates, feedbacks, resume, isOwner] =
      await Promise.all([
        Project.find({ userId }).sort({ createdAt: -1 }).lean(),
        Certificate.find({ userId }).sort({ createdAt: -1 }).lean(),
        Feedback.find({ targetUserId: userId }).sort({ createdAt: -1 }).lean(),
        Resume.findOne({ userId })
          .select("title fileUrl fileName updatedAt")
          .lean(),
        checkIsOwner(req, String(userId), user.username),
      ]);

    return NextResponse.json(
      {
        success: true,
        isOwner,
        user: {
          ...user,
          _id: String(user._id),
          id: String(user._id),
          description: user.description ?? "",
          resumeUrl: resume?.fileUrl ?? "",
          resumeTitle: resume?.title ?? "",
          resumeFileName: resume?.fileName ?? "",
          resumeUpdatedAt: resume?.updatedAt ?? null,
        },
        projects,
        certificates,
        experiences: [], // Swap in Experience.find({ userId }) once you wire the Experience model
        feedbacks,
        resume: resume || null,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/explore/public-view/[username]/view error:", error);
    return NextResponse.json(
      { error: "Failed to load public profile." },
      { status: 500 }
    );
  }
}