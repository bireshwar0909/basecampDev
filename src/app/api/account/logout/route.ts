import { NextResponse } from "next/server";

const TOKEN_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "token";

function clearAuthCookie(res: NextResponse, name: string) {
  res.cookies.set({
    name,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });
}

export async function POST() {
  try {
    const response = NextResponse.json(
      { message: "Logged out successfully." },
      { status: 200 }
    );

    // Clear the JWT cookie your auth helper reads, plus legacy "session" if ever used
    clearAuthCookie(response, TOKEN_COOKIE_NAME);
    if (TOKEN_COOKIE_NAME !== "session") {
      clearAuthCookie(response, "session");
    }

    return response;
  } catch (error) {
    console.error("Logout error:", error);
    return NextResponse.json(
      { error: "Failed to log out." },
      { status: 500 }
    );
  }
}