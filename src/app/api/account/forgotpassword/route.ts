import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";
import { NextRequest, NextResponse } from "next/server";
import { sendEmail } from "@/helpers/mailer";

connect();

export async function POST(request: NextRequest) {
  try {
    const reqBody = await request.json();
    const email = reqBody?.email?.trim().toLowerCase();

    if (!email) {
      return NextResponse.json(
        { error: "Email is required." },
        { status: 400 }
      );
    }

    const user = await User.findOne({ email }).select("-password");
    if (!user) {
      return NextResponse.json(
        { error: "User not found." },
        { status: 404 }
      );
    }

    await sendEmail({ email: user.email, emailType: "RESET", userId: user._id });

    return NextResponse.json({
      success: true,
      message: "Reset password link shared. Please check your mail.",
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to send reset link." },
      { status: 500 }
    );
  }
}