import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";
import { Feedback } from "@/models/feedbackModel";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const MAX_MESSAGE_LENGTH = 1000;
const MAX_NAME_LENGTH = 80;

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid user ID." },
        { status: 400 }
      );
    }

    await connect();

    const feedbacks = await Feedback.find({ targetUserId: id })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      { success: true, count: feedbacks.length, feedbacks },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/user/[id]/feedback error:", error);
    return NextResponse.json(
      { error: "Failed to fetch feedback." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid user ID." },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const rawMessage =
      typeof body.message === "string" ? body.message.trim() : "";
    if (!rawMessage) {
      return NextResponse.json(
        { error: "Feedback message is required." },
        { status: 400 }
      );
    }
    if (rawMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Feedback must be ${MAX_MESSAGE_LENGTH} characters or fewer.` },
        { status: 400 }
      );
    }

    const rawName =
      typeof body.senderName === "string"
        ? body.senderName.trim()
        : typeof body.name === "string"
          ? body.name.trim()
          : "";

    const hasName = rawName.length > 0;
    const isAnonymous =
      typeof body.isAnonymous === "boolean" ? body.isAnonymous && !hasName : !hasName;
    const senderName = isAnonymous
      ? "Anonymous"
      : rawName.slice(0, MAX_NAME_LENGTH);

    let rating: number | undefined;
    if (body.rating !== undefined && body.rating !== null && body.rating !== "") {
      const parsedRating = Number(body.rating);
      if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
        return NextResponse.json(
          { error: "Rating must be an integer between 1 and 5." },
          { status: 400 }
        );
      }
      rating = parsedRating;
    }

    await connect();

    const targetExists = await User.exists({ _id: id });
    if (!targetExists) {
      return NextResponse.json(
        { error: "Target user not found." },
        { status: 404 }
      );
    }

    const feedback = await Feedback.create({
      targetUserId: id,
      senderName,
      isAnonymous,
      message: rawMessage,
      ...(rating !== undefined ? { rating } : {}),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Feedback submitted successfully.",
        feedback,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/user/[id]/feedback error:", error);
    return NextResponse.json(
      { error: "Failed to submit feedback." },
      { status: 500 }
    );
  }
}