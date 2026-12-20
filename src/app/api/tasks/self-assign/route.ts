import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { TaskStatus } from "@/types/prisma-enums";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const priority = searchParams.get("priority") || undefined;
    const departmentId = searchParams.get("departmentId") || undefined;

    const where: any = {
      isSelfAssignPool: true,
      status: TaskStatus.AVAILABLE,
    };

    if (priority) where.priority = priority;
    if (departmentId) where.departmentId = departmentId;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const availableTasks = await prisma.task.findMany({
      where,
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      include: {
        createdBy: { select: { id: true, name: true } },
        department: true,
      },
    });

    const filteredAvailableTasks = availableTasks.filter((task) => {
      const allowedRoles = task.allowedRoles.split(",").map((r) => r.trim());
      return allowedRoles.includes(user.role) || user.role === "ADMIN";
    });

    const myClaimedTasks = await prisma.task.findMany({
      where: {
        claimedById: user.id,
      },
      orderBy: { claimedAt: "desc" },
      include: {
        department: true,
        createdBy: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({
      availableTasks: filteredAvailableTasks,
      myClaimedTasks,
    });
  } catch (error) {
    console.error("Self assign tasks error:", error);
    return NextResponse.json({ error: "Failed to load self-assign pool." }, { status: 500 });
  }
}
