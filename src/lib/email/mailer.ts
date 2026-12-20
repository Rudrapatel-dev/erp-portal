import nodemailer from "nodemailer";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail({ to, subject, html, text }: SendEmailParams): Promise<{ success: boolean; previewUrl?: string }> {
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpPort = parseInt(process.env.SMTP_PORT || "587", 10);
  const smtpFrom = process.env.SMTP_FROM || `"ERP Portal" <no-reply@enterprise-erp.com>`;

  // Option A: Real SMTP
  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: smtpFrom,
        to,
        subject,
        html,
        text: text || html.replace(/<[^>]*>/g, ""),
      });

      return { success: true };
    } catch (error) {
      console.error("[Email] Failed to send via SMTP:", error);
    }
  }

  // Option B: Resend
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: smtpFrom,
          to,
          subject,
          html,
        }),
      });

      if (res.ok) {
        return { success: true };
      }
    } catch (error) {
      console.error("[Email] Failed to send via Resend:", error);
    }
  }

  // Fallback: Local Development & Sandbox Logger
  console.log("==================== [ERP EMAIL DISPATCH] ====================");
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Content:\n${text || html.replace(/<[^>]*>/g, " ").trim()}`);
  console.log("==============================================================");

  return { success: true };
}

export async function sendVerificationEmail(to: string, name: string, token: string) {
  const verifyUrl = `${APP_URL}/verify-email?token=${token}`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0f172a;">Welcome to Enterprise ERP Portal</h2>
      <p>Hello ${name},</p>
      <p>Thank you for registering. Please click the button below to verify your email address and activate your account:</p>
      <div style="margin: 28px 0;">
        <a href="${verifyUrl}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
          Verify Email Address
        </a>
      </div>
      <p style="color: #64748b; font-size: 14px;">Or copy and paste this link in your browser:</p>
      <p style="color: #2563eb; font-size: 14px; word-break: break-all;">${verifyUrl}</p>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 32px;">This link will expire in 24 hours. If you did not create an account, you can safely ignore this email.</p>
    </div>
  `;

  return sendEmail({
    to,
    subject: "Verify your email - Enterprise ERP Portal",
    html,
  });
}

export async function sendPasswordResetEmail(to: string, name: string, token: string) {
  const resetUrl = `${APP_URL}/reset-password?token=${token}`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0f172a;">Password Reset Request</h2>
      <p>Hello ${name},</p>
      <p>We received a request to reset your password for the Enterprise ERP Portal. Click the button below to choose a new password:</p>
      <div style="margin: 28px 0;">
        <a href="${resetUrl}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
          Reset Password
        </a>
      </div>
      <p style="color: #64748b; font-size: 14px;">Or copy and paste this link in your browser:</p>
      <p style="color: #2563eb; font-size: 14px; word-break: break-all;">${resetUrl}</p>
      <p style="color: #94a3b8; font-size: 12px; margin-top: 32px;">This link will expire in 1 hour. If you did not request this, please contact your ERP administrator immediately.</p>
    </div>
  `;

  return sendEmail({
    to,
    subject: "Reset your password - Enterprise ERP Portal",
    html,
  });
}
