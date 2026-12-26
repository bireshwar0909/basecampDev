import mongoose, { Schema, Document, models, Types } from "mongoose";

export interface IResume extends Document {
  userId: Types.ObjectId;
  title?: string;
  fileUrl: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  data?: Buffer;
  createdAt: Date;
  updatedAt: Date;
}

const ResumeSchema = new Schema<IResume>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      default: "My Resume",
    },
    fileUrl: {
      type: String,
      required: [true, "Resume URL is required"],
      trim: true,
    },
    fileName: {
      type: String,
      trim: true,
    },
    mimeType: {
      type: String,
      trim: true,
      default: "application/pdf",
    },
    fileSize: {
      type: Number,
      min: 0,
    },
    data: {
      type: Buffer,
      select: false, // keeps normal profile queries light; only selected in the resume download/view route
    },
  },
  { timestamps: true }
);

export const Resume =
  models.Resume || mongoose.model<IResume>("Resume", ResumeSchema);