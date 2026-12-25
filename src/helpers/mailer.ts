import nodemailer from "nodemailer";
import {User} from "@/models/userModel";
import bcryptjs from "bcryptjs";

export const sendEmail = async ({ email, emailType, userId }: any) => {
  try {
    // Create a hashed token
    const hashedToken = await bcryptjs.hash(userId.toString(), 10);

    if (emailType === "VERIFY") {
      await User.findByIdAndUpdate(userId, {
        verifyToken: hashedToken,
        verifyTokenExpiry: Date.now() + 3600000,
      });
    } else if (emailType === "RESET") {
      await User.findByIdAndUpdate(userId, {
        forgotPasswordToken: hashedToken,
        forgotPasswordTokenExpiry: Date.now() + 3600000,
      });
    }

    const transport = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const isVerify = emailType === "VERIFY";
    const routePath = isVerify
      ? "components/account/email-success"
      : "components/account/resetpassword";

    const baseUrl = (process.env.DOMAIN || "").trim().replace(/\/+$/, "");
    const encodedToken = encodeURIComponent(hashedToken);
    const actionUrl = `${baseUrl}/${routePath}?token=${encodedToken}`;

    const subject = isVerify
      ? "Verify your email address"
      : "Reset your password";
    const actionText = isVerify ? "verify your email" : "reset your password";

    const mailOptions = {
      from: `"basecampDev" <${process.env.EMAIL_USER}>`,
      to: email,
      subject,
      text: `Please ${actionText} by opening this link in your browser:\n\n${actionUrl}\n\nThis link will expire in 1 hour.`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #18181b; max-width: 520px; margin: 0 auto;">
          <h2 style="margin-bottom: 12px;">${subject}</h2>
          <p>Click the button below to ${actionText}:</p>
          <p style="margin: 24px 0;">
            <a href="${actionUrl}" style="background-color: #18181b; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 6px; display: inline-block;">
              ${isVerify ? "Verify Email" : "Reset Password"}
            </a>
          </p>
          <p style="font-size: 13px; color: #52525b;">
            Or copy and paste this link into your browser:<br />
            <a href="${actionUrl}" style="color: #2563eb; word-break: break-all;">${actionUrl}</a>
          </p>
          <p style="font-size: 12px; color: #71717a; margin-top: 24px;">
            This link will expire in 1 hour. If you did not request this, you can safely ignore this email.
          </p>
        </div>
      `,
    };

    const mailresponse = await transport.sendMail(mailOptions);
    return mailresponse;
  } catch (error: any) {
    throw new Error(error.message);
  }
};