import mongoose, { Schema, Document, models, Types } from "mongoose";

export interface IExperience extends Document {
  userId: Types.ObjectId;
  role: string;
  company: string;
  duration?: string;
  location?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ExperienceSchema = new Schema<IExperience>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      required: [true, "Role is required"],
      trim: true,
    },
    company: {
      type: String,
      required: [true, "Company is required"],
      trim: true,
    },
    duration: {
      type: String,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

export const Experience =
  models.Experience || mongoose.model<IExperience>("Experience", ExperienceSchema);