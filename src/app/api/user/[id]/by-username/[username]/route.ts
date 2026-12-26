import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";

type RouteContext = {
  params: Promise<{ username: string }>;
};

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const { username } = await context.params;
    const normalized = decodeURIComponent(username).trim();

    if (!normalized) {
      return NextResponse.json(
        { error: "Username is required." },
        { status: 400 }
      );
    }

    await connect();

    const user = await User.findOne({ username: normalized })
      .select("_id username isVerified")
      .lean();

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const id = String(user._id);
    return NextResponse.json(
      { success: true, id, _id: id, username: user.username },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/user/by-username/[username] error:", error);
    return NextResponse.json(
      { error: "Failed to resolve user ID." },
      { status: 500 }
    );
  }
}