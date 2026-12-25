import { connect } from "@/dbConfig/dbConfig";
import { NextRequest, NextResponse } from "next/server";
import { User } from "@/models/userModel";

export async function POST(request: NextRequest) {
  try {
    await connect();

    const reqBody = await request.json();
    const { token } = reqBody;

    if (typeof token !== "string" || !token.trim()) {
      return NextResponse.json(
        { error: "Missing verification token." },
        { status: 400 }
      );
    }

    // Decode in case the email client/browser double-encoded the bcrypt hash ($ -> %24, / -> %2F)
    let normalizedToken = token.trim();
    try {
      while (/%[0-9A-Fa-f]{2}/.test(normalizedToken)) {
        const decoded = decodeURIComponent(normalizedToken);
        if (decoded === normalizedToken) break;
        normalizedToken = decoded;
      }
    } catch {
      // Keep as-is if decoding fails
    }

    const user = await User.findOne({
      verifyToken: normalizedToken,
      verifyTokenExpiry: { $gt: Date.now() },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid or expired token." },
        { status: 400 }
      );
    }

    // Change to user.isVerfied if your userModel.ts has that typo
    user.isVerified = true;
    user.verifyToken = undefined;
    user.verifyTokenExpiry = undefined;
    await user.save();

    return NextResponse.json({
      message: "Email verified successfully",
      success: true,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to verify email.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}