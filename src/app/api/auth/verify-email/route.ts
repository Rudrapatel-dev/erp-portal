import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { UserStatus } from "@/types/prisma-enums";
import { logAudit } from "@/lib/services/audit.service";

export async function POST(req: Request) {
  try {
    const { token } = await req.json();

    if (!token) {
      return NextResponse.json({ error: "Verification token is required." }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { verificationToken: token },
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid or expired verification token." }, { status: 400 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: new Date(),
        status: UserStatus.ACTIVE,
        verificationToken: null,
      },
    });

    await logAudit({
      userId: user.id,
      action: "EMAIL_VERIFIED",
      entity: "USER",
      entityId: user.id,
    });

    return NextResponse.json({
      success: true,
      message: "Your email address has been verified successfully. You can now log in.",
    });
  } catch (error) {
    console.error("Email verification error:", error);
    return NextResponse.json({ error: "Failed to verify email." }, { status: 500 });
  }
}
