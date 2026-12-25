import mongoose, { Schema, Document, models, Types } from "mongoose";

export interface IFeedback extends Document {
  targetUserId: Types.ObjectId;
  senderName: string;
  isAnonymous: boolean;
  message: string;
  rating?: number; // optional 1-5 rating
  createdAt: Date;
  updatedAt: Date;
}

const FeedbackSchema = new Schema<IFeedback>(
  {
    targetUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    senderName: {
      type: String,
      trim: true,
      default: "Anonymous",
    },
    isAnonymous: {
      type: Boolean,
      default: true,
    },
    message: {
      type: String,
      required: [true, "Feedback message is required"],
      trim: true,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
  },
  { timestamps: true }
);

export const Feedback =
  models.Feedback || mongoose.model<IFeedback>("Feedback", FeedbackSchema);