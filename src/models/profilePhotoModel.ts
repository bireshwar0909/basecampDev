import mongoose, { Schema, Document, models, Types } from "mongoose";

export interface IProfilePhoto extends Document {
  userId: Types.ObjectId;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  data?: Buffer;
  createdAt: Date;
  updatedAt: Date;
}

const ProfilePhotoSchema = new Schema<IProfilePhoto>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // one active profile photo per user
      index: true,
    },
    fileName: {
      type: String,
      trim: true,
    },
    mimeType: {
      type: String,
      trim: true,
      default: "image/jpeg",
    },
    fileSize: {
      type: Number,
      min: 0,
    },
    data: {
      type: Buffer,
      select: false, // excluded from normal queries; selected only when serving the image
    },
  },
  { timestamps: true }
);

export const ProfilePhoto =
  models.ProfilePhoto ||
  mongoose.model<IProfilePhoto>("ProfilePhoto", ProfilePhotoSchema);