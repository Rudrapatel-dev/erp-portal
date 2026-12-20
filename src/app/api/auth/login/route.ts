import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { loginSchema } from "@/lib/validations/auth.schema";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionToken } from "@/lib/auth/jwt";
import { logAudit } from "@/lib/services/audit.service";
import { UserStatus } from "@/types/prisma-enums";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validated = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: validated.email.toLowerCase() },
      include: { department: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const isMatch = await verifyPassword(validated.password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    // Check account status
    if (user.status === UserStatus.PENDING_VERIFICATION) {
      return NextResponse.json(
        {
          error: "Your email address has not been verified yet. Please check your inbox or request a new verification email.",
          requiresVerification: true,
          email: user.email,
        },
        { status: 403 }
      );
    }

    if (user.status === UserStatus.INACTIVE) {
      return NextResponse.json(
        { error: "Your account has been deactivated. Please contact your system administrator." },
        { status: 403 }
      );
    }

    // Create session token
    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role as any,
      name: user.name,
      departmentId: user.departmentId,
    });

    await logAudit({
      userId: user.id,
      action: "USER_LOGIN",
      entity: "USER",
      entityId: user.id,
      details: { email: user.email, role: user.role },
    });

    // Return token and user in payload for per-tab sessionStorage
    return NextResponse.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department?.name || null,
      },
    });
  } catch (error: any) {
    if (error.name === "ZodError" || error.issues) {
      const message = error.issues?.[0]?.message || error.errors?.[0]?.message || error.message || "Invalid input data";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    console.error("Login API error:", error);
    return NextResponse.json({ error: error.message || "Authentication failed. Please try again." }, { status: 500 });
  }
}
