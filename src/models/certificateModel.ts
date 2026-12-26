import mongoose, { Schema, Document, models, Types } from "mongoose";

export interface ICertificate extends Document {
  userId: Types.ObjectId;
  title: string;
  issuer: string;
  issueDate?: Date;
  credentialId?: string;
  credentialUrl?: string;
  description?: string;

  // Uploaded PDF or image file stored in MongoDB
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  fileData?: Buffer;

  createdAt: Date;
  updatedAt: Date;
}

const CertificateSchema = new Schema<ICertificate>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    issuer: { type: String, required: true, trim: true },
    issueDate: { type: Date },
    credentialId: { type: String, trim: true },
    credentialUrl: { type: String, trim: true },
    description: { type: String, trim: true },

    fileName: { type: String, trim: true },
    mimeType: { type: String, trim: true },
    fileSize: { type: Number },
    fileData: { type: Buffer, select: false }, // excluded from list queries by default
  },
  { timestamps: true }
);

export const Certificate =
  models.Certificate ||
  mongoose.model<ICertificate>("Certificate", CertificateSchema);