import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { Role } from "@/types/prisma-enums";
import { hashPassword } from "@/lib/auth/password";
import { logAudit } from "@/lib/services/audit.service";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const currentUser = await getCurrentUser(req);
    if (!currentUser || (currentUser.role !== Role.ADMIN && currentUser.role !== Role.COORDINATOR)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        departmentId: true,
        designation: true,
        phone: true,
        emailVerified: true,
        createdAt: true,
        department: true,
        attendances: {
          take: 10,
          orderBy: { date: "desc" },
        },
        assignedTasks: {
          take: 10,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            status: true,
            priority: true,
            dueDate: true,
          },
        },
      },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const totalAttendances = await prisma.attendance.count({ where: { userId: id } });
    const lateDays = await prisma.attendance.count({ where: { userId: id, isLate: true } });

    const totalTasks = await prisma.task.count({ where: { assignedToId: id } });
    const completedTasks = await prisma.task.count({ where: { assignedToId: id, status: "COMPLETED" } });

    return NextResponse.json({
      user: targetUser,
      summary: {
        totalAttendances,
        lateDays,
        totalTasks,
        completedTasks,
      },
    });
  } catch (error) {
    console.error("Get user details error:", error);
    return NextResponse.json({ error: "Failed to load user details." }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const currentUser = await getCurrentUser(req);
    if (!currentUser || currentUser.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Only Admins can edit user profiles and roles." }, { status: 403 });
    }

    const body = await req.json();

    const dataToUpdate: any = {};
    if (body.name !== undefined) dataToUpdate.name = body.name;
    if (body.role !== undefined) dataToUpdate.role = body.role;
    if (body.departmentId !== undefined) dataToUpdate.departmentId = body.departmentId || null;
    if (body.designation !== undefined) dataToUpdate.designation = body.designation;
    if (body.phone !== undefined) dataToUpdate.phone = body.phone;
    if (body.status !== undefined) dataToUpdate.status = body.status;

    if (body.newPassword) {
      dataToUpdate.passwordHash = await hashPassword(body.newPassword);
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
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
      userId: currentUser.id,
      action: "ADMIN_USER_UPDATED",
      entity: "USER",
      entityId: updatedUser.id,
      details: { updatedFields: Object.keys(dataToUpdate) },
    });

    return NextResponse.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error("Update user error:", error);
    return NextResponse.json({ error: "Failed to update user." }, { status: 500 });
  }
}
