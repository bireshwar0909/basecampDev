import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connect } from "@/dbConfig/dbConfig";
import { Certificate } from "@/models/certificateModel";

type RouteContext = {
  params: Promise<{ id: string; certId: string }>;
};

function toBuffer(fileData: unknown): Buffer | null {
  if (!fileData) return null;
  if (Buffer.isBuffer(fileData)) return fileData;
  if (fileData instanceof Uint8Array) return Buffer.from(fileData);
  if (typeof fileData === "object") {
    const maybeBinary = fileData as {
      buffer?: unknown;
      value?: () => unknown;
    };
    if (Buffer.isBuffer(maybeBinary.buffer)) return maybeBinary.buffer;
    if (maybeBinary.buffer instanceof Uint8Array) {
      return Buffer.from(maybeBinary.buffer);
    }
    if (typeof maybeBinary.value === "function") {
      const val = maybeBinary.value();
      if (Buffer.isBuffer(val)) return val;
      if (val instanceof Uint8Array) return Buffer.from(val);
    }
  }
  return null;
}

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id, certId } = await context.params;
    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(certId)
    ) {
      return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
    }

    await connect();
    const cert = await Certificate.findById(certId)
      .select("+fileData fileName mimeType userId")
      .lean();

    if (!cert) {
      console.warn("[cert/file] 404 doc not found:", certId);
      return NextResponse.json(
        { error: "Certificate not found." },
        { status: 404 }
      );
    }

    if (String(cert.userId) !== id) {
      console.warn("[cert/file] 404 userId mismatch:", {
        certId,
        docUserId: String(cert.userId),
        paramId: id,
      });
      return NextResponse.json(
        { error: "Certificate file not found." },
        { status: 404 }
      );
    }

    const buffer = toBuffer(cert.fileData);

    if (!buffer || buffer.byteLength === 0) {
      console.warn("[cert/file] 404 fileData empty on doc:", certId);
      return NextResponse.json(
        { error: "Certificate file is empty." },
        { status: 404 }
      );
    }

    const safeName = (cert.fileName || "certificate").replace(/["\r\n]/g, "_");
    const forceDownload = req.nextUrl.searchParams.get("download") === "1";

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": cert.mimeType || "application/octet-stream",
        "Content-Length": String(buffer.byteLength),
        "Content-Disposition": `${forceDownload ? "attachment" : "inline"}; filename="${safeName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET certificate file error:", error);
    return NextResponse.json(
      { error: "Failed to load certificate file." },
      { status: 500 }
    );
  }
}