import mongoose, { Schema, Document, models } from "mongoose";

export interface IUser extends Document {
  username: string;
  email: string;
  password: string; // hashed
  isVerified: boolean;
  verifyToken?: string;
  verifyTokenExpiry?: Date;
  forgotPasswordToken?: string;
  forgotPasswordTokenExpiry?: Date;

  // Profile details (completed/edited after verification & login)
  firstName?: string;
  lastName?: string;
  description?: string;
  dob?: Date;
  phoneNumber?: string;
  githubLink?: string;
  linkedinLink?: string;

  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      select: false, // avoids accidentally returning password in queries
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verifyToken: { type: String },
    verifyTokenExpiry: { type: Date },
    forgotPasswordToken: { type: String },
    forgotPasswordTokenExpiry: { type: Date },

    firstName: { type: String, trim: true, default: "" },
    lastName: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    dob: { type: Date },
    phoneNumber: { type: String, trim: true, default: "" },
    githubLink: { type: String, trim: true, default: "" },
    linkedinLink: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

export const User = models.User || mongoose.model<IUser>("User", UserSchema);