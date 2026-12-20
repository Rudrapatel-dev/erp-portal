import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { createUserSchema } from "@/lib/validations/user.schema";
import { hashPassword } from "@/lib/auth/password";
import { Role, UserStatus } from "@/types/prisma-enums";
import { logAudit } from "@/lib/services/audit.service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const roleFilter = (searchParams.get("role") as Role) || undefined;
    const deptFilter = searchParams.get("departmentId") || undefined;
    const statusFilter = (searchParams.get("status") as UserStatus) || undefined;

    const where: any = {};

    if (user.role === Role.COORDINATOR) {
      where.departmentId = user.departmentId;
    } else if (user.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (roleFilter) where.role = roleFilter;
    if (deptFilter && user.role === Role.ADMIN) where.departmentId = deptFilter;
    if (statusFilter) where.status = statusFilter;

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { designation: { contains: search } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        departmentId: true,
        department: { select: { id: true, name: true, code: true } },
        designation: true,
        phone: true,
        createdAt: true,
        _count: {
          select: {
            assignedTasks: true,
            attendances: true,
          },
        },
      },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("Get users error:", error);
    return NextResponse.json({ error: "Failed to load users." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user || user.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Only Admins can create user accounts." }, { status: 403 });
    }

    const body = await req.json();
    const validated = createUserSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: validated.email.toLowerCase() },
    });

    if (existing) {
      return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
    }

    const passwordHash = await hashPassword(validated.password);

    const newUser = await prisma.user.create({
      data: {
        name: validated.name,
        email: validated.email.toLowerCase(),
        passwordHash,
        role: validated.role,
        departmentId: validated.departmentId || null,
        designation: validated.designation || null,
        phone: validated.phone || null,
        status: validated.status || UserStatus.ACTIVE,
        emailVerified: new Date(),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        departmentId: true,
        designation: true,
      },
    });

    await logAudit({
      userId: user.id,
      action: "ADMIN_USER_CREATED",
      entity: "USER",
      entityId: newUser.id,
      details: { email: newUser.email, role: newUser.role },
    });

    return NextResponse.json({ success: true, user: newUser }, { status: 201 });
  } catch (error: any) {
    if (error.name === "ZodError" || error.issues) {
      const message = error.issues?.[0]?.message || error.errors?.[0]?.message || error.message || "Invalid input";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    console.error("Create user error:", error);
    return NextResponse.json({ error: error.message || "Failed to create user." }, { status: 500 });
  }
}
