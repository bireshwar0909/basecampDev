import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connect } from "@/dbConfig/dbConfig";
import { Resume } from "@/models/resumeModel";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    await connect();
    const resume = await Resume.findOne({ userId: id })
      .select("+data fileUrl fileName mimeType")
      .lean();

    if (!resume) {
      return NextResponse.json(
        { error: "Resume not found for this user." },
        { status: 404 }
      );
    }

    // If the user saved an external link (e.g. Google Drive), redirect to it
    if (resume.fileUrl && /^https?:\/\//i.test(resume.fileUrl) && !resume.data) {
      return NextResponse.redirect(resume.fileUrl);
    }

    if (!resume.data) {
      return NextResponse.json(
        { error: "Resume file data is missing. Please re-upload your resume." },
        { status: 404 }
      );
    }

    // Handle MongoDB/Mongoose Buffer safely
    const fileBuffer = Buffer.isBuffer(resume.data)
      ? resume.data
      : Buffer.from(
          (resume.data as { buffer?: Uint8Array }).buffer ||
            (resume.data as unknown as Uint8Array)
        );

    const contentType = resume.mimeType || "application/octet-stream";
    const downloadName = (resume.fileName || "resume").replace(
      /["\r\n]/g,
      "_"
    );
    const forceDownload = req.nextUrl.searchParams.get("download") === "1";

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `${forceDownload ? "attachment" : "inline"}; filename="${downloadName}"`,
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch (err) {
    console.error("GET /api/user/[id]/resume error:", err);
    return NextResponse.json(
      { error: "Failed to load resume." },
      { status: 500 }
    );
  }
}