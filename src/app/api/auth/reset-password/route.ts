import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { resetPasswordSchema } from "@/lib/validations/auth.schema";
import { hashPassword } from "@/lib/auth/password";
import { logAudit } from "@/lib/services/audit.service";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validated = resetPasswordSchema.parse(body);

    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: validated.token,
        resetPasswordExpires: { gt: new Date() },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid or expired password reset token." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(validated.password);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    await logAudit({
      userId: user.id,
      action: "PASSWORD_RESET_COMPLETED",
      entity: "USER",
      entityId: user.id,
    });

    return NextResponse.json({
      success: true,
      message: "Your password has been reset successfully. You can now log in.",
    });
  } catch (error: any) {
    if (error.name === "ZodError" || error.issues) {
      const message = error.issues?.[0]?.message || error.errors?.[0]?.message || error.message || "Invalid input";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    console.error("Reset password error:", error);
    return NextResponse.json({ error: error.message || "Failed to reset password." }, { status: 500 });
  }
}
