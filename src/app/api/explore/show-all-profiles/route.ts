import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";

const PUBLIC_USER_FIELDS =
  "_id username isVerified firstName lastName dob githubLink linkedinLink createdAt";

export async function GET(req: NextRequest) {
  try {
    await connect();

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const verifiedOnly = searchParams.get("verifiedOnly") === "true";

    const filter: Record<string, unknown> = {};

    if (verifiedOnly) {
      filter.isVerified = true;
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { username: regex },
        { firstName: regex },
        { lastName: regex },
      ];
    }

    const users = await User.find(filter)
      .select(PUBLIC_USER_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        count: users.length,
        users,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/explore/show-all-profiles error:", error);
    return NextResponse.json(
      { error: "Failed to fetch users." },
      { status: 500 }
    );
  }
}