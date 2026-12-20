import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { registerSchema } from "@/lib/validations/auth.schema";
import { hashPassword } from "@/lib/auth/password";
import { sendVerificationEmail } from "@/lib/email/mailer";
import { logAudit } from "@/lib/services/audit.service";
import crypto from "crypto";
import { Role, UserStatus } from "@/types/prisma-enums";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validated = registerSchema.parse(body);

    // Enforce role safety: Public registration CANNOT be Admin or Coordinator
    if (validated.role !== Role.EMPLOYEE && validated.role !== Role.INTERN) {
      return NextResponse.json(
        { error: "Public registration can only be Employee or Intern." },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validated.email.toLowerCase() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(validated.password);
    const verificationToken = crypto.randomBytes(32).toString("hex");

    const user = await prisma.user.create({
      data: {
        name: validated.name,
        email: validated.email.toLowerCase(),
        passwordHash,
        role: validated.role,
        status: UserStatus.PENDING_VERIFICATION,
        verificationToken,
        phone: validated.phone || null,
        designation: validated.designation || null,
      },
    });

    // Send verification email
    await sendVerificationEmail(user.email, user.name, verificationToken);

    await logAudit({
      userId: user.id,
      action: "USER_REGISTERED",
      entity: "USER",
      entityId: user.id,
      details: { email: user.email, role: user.role },
    });

    return NextResponse.json({
      success: true,
      message: "Registration successful. Please check your email to verify your account.",
      email: user.email,
    });
  } catch (error: any) {
    if (error.name === "ZodError" || error.issues) {
      const message = error.issues?.[0]?.message || error.errors?.[0]?.message || error.message || "Invalid input data";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    console.error("Register API error:", error);
    return NextResponse.json({ error: error.message || "Failed to create account. Please try again." }, { status: 500 });
  }
}
