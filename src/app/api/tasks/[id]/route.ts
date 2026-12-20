import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { Role } from "@/types/prisma-enums";
import { logAudit } from "@/lib/services/audit.service";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        assignedTo: { select: { id: true, name: true, email: true, role: true } },
        claimedBy: { select: { id: true, name: true } },
        department: true,
        comments: {
          orderBy: { createdAt: "desc" },
          include: { user: { select: { id: true, name: true, role: true } } },
        },
        activities: {
          orderBy: { createdAt: "desc" },
          include: { user: { select: { id: true, name: true } } },
        },
      },
    });

    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    return NextResponse.json({ task });
  } catch (error) {
    console.error("Get single task error:", error);
    return NextResponse.json({ error: "Failed to load task details." }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser(req);
    if (!user || (user.role !== Role.ADMIN && user.role !== Role.COORDINATOR)) {
      return NextResponse.json({ error: "Only Admins and Coordinators can edit tasks." }, { status: 403 });
    }

    const body = await req.json();

    const task = await prisma.task.update({
      where: { id },
      data: {
        title: body.title,
        description: body.description,
        priority: body.priority,
        departmentId: body.departmentId,
        assignedToId: body.assignedToId,
        isSelfAssignPool: body.isSelfAssignPool,
        allowedRoles: body.allowedRoles,
        startDate: body.startDate ? new Date(body.startDate) : undefined,
        dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
        estimatedDurationHours: body.estimatedDurationHours,
      },
    });

    await logAudit({
      userId: user.id,
      action: "TASK_UPDATED",
      entity: "TASK",
      entityId: task.id,
      details: { title: task.title },
    });

    return NextResponse.json({ success: true, task });
  } catch (error) {
    console.error("Update task error:", error);
    return NextResponse.json({ error: "Failed to update task." }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser(req);
    if (!user || (user.role !== Role.ADMIN && user.role !== Role.COORDINATOR)) {
      return NextResponse.json({ error: "Only Admins and Coordinators can delete tasks." }, { status: 403 });
    }

    await prisma.task.delete({
      where: { id },
    });

    await logAudit({
      userId: user.id,
      action: "TASK_DELETED",
      entity: "TASK",
      entityId: id,
    });

    return NextResponse.json({ success: true, message: "Task deleted successfully." });
  } catch (error) {
    console.error("Delete task error:", error);
    return NextResponse.json({ error: "Failed to delete task." }, { status: 500 });
  }
}
