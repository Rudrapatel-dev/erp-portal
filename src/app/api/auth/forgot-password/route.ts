import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { forgotPasswordSchema } from "@/lib/validations/auth.schema";
import { sendPasswordResetEmail } from "@/lib/email/mailer";
import crypto from "crypto";
import { logAudit } from "@/lib/services/audit.service";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validated = forgotPasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: validated.email.toLowerCase() },
    });

    // Always respond with success to prevent user enumeration attacks
    if (!user) {
      return NextResponse.json({
        success: true,
        message: "If an account with this email exists, a password reset link has been sent.",
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: resetToken,
        resetPasswordExpires: expires,
      },
    });

    await sendPasswordResetEmail(user.email, user.name, resetToken);

    await logAudit({
      userId: user.id,
      action: "PASSWORD_RESET_REQUESTED",
      entity: "USER",
      entityId: user.id,
    });

    return NextResponse.json({
      success: true,
      message: "If an account with this email exists, a password reset link has been sent.",
    });
  } catch (error: any) {
    if (error.name === "ZodError" || error.issues) {
      const message = error.issues?.[0]?.message || error.errors?.[0]?.message || error.message || "Invalid email";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    console.error("Forgot password error:", error);
    return NextResponse.json({ error: error.message || "Something went wrong." }, { status: 500 });
  }
}
