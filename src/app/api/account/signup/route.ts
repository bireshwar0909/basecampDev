import { connect } from "@/dbConfig/dbConfig";
import { User } from "@/models/userModel";
import { NextRequest, NextResponse } from "next/server";
import bcryptjs from "bcryptjs";
import { sendEmail } from "@/helpers/mailer";

export async function POST(request: NextRequest) {
  try {
    await connect();

    const reqBody = await request.json();
    const username =
      typeof reqBody.username === "string" ? reqBody.username.trim() : "";
    const email =
      typeof reqBody.email === "string" ? reqBody.email.trim().toLowerCase() : "";
    const password =
      typeof reqBody.password === "string" ? reqBody.password : "";
    const confirmPassword = reqBody.confirmPassword;

    if (!username || !email || !password) {
      return NextResponse.json(
        { error: "Username, email, and password are required." },
        { status: 400 }
      );
    }

    if (typeof confirmPassword === "string" && password !== confirmPassword) {
      return NextResponse.json(
        { error: "Passwords do not match." },
        { status: 400 }
      );
    }

    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    }).lean();

    if (existingUser) {
      return NextResponse.json(
        { error: "User with that email or username already exists." },
        { status: 400 }
      );
    }

    const salt = await bcryptjs.genSalt(10);
    const hashedPassword = await bcryptjs.hash(password, salt);

    const savedUser = await User.create({
      username,
      email,
      password: hashedPassword,
      isVerified: false,
    });

    let emailSent = true;
    try {
      await sendEmail({
        email: savedUser.email,
        emailType: "VERIFY",
        userId: savedUser._id,
      });
    } catch (mailError) {
      emailSent = false;
      console.error("Verification email failed after signup:", mailError);
    }

    return NextResponse.json(
      {
        message: emailSent
          ? "User created successfully. Verification email sent."
          : "User created, but verification email could not be sent. Use resend verification.",
        success: true,
        emailSent,
        user: {
          id: savedUser._id.toString(),
          username: savedUser.username,
          email: savedUser.email,
          isVerified: savedUser.isVerified,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "User with that email or username already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: error?.message || "Failed to create user." },
      { status: 500 }
    );
  }
}