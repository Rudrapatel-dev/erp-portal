import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { createTask, getTasks } from "@/lib/services/task.service";
import { createTaskSchema } from "@/lib/validations/task.schema";
import { Role, TaskStatus, TaskPriority } from "@/types/prisma-enums";
import { logAudit } from "@/lib/services/audit.service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = (searchParams.get("status") as TaskStatus) || undefined;
    const priority = (searchParams.get("priority") as TaskPriority) || undefined;
    const search = searchParams.get("search") || undefined;
    const myTasksOnly = searchParams.get("myTasks") === "true";
    const deptFilter = searchParams.get("departmentId") || undefined;

    let assignedToOnlyId: string | undefined = undefined;
    let targetDeptId: string | undefined = deptFilter;

    if (myTasksOnly) {
      assignedToOnlyId = user.id;
    } else if (user.role === Role.EMPLOYEE || user.role === Role.INTERN) {
      assignedToOnlyId = user.id;
    } else if (user.role === Role.COORDINATOR) {
      targetDeptId = user.departmentId || undefined;
    }

    const tasks = await getTasks({
      userId: user.id,
      userRole: user.role as Role,
      assignedToOnlyId,
      departmentId: targetDeptId,
      status,
      priority,
      search,
    });

    return NextResponse.json({ tasks });
  } catch (error) {
    console.error("Get tasks error:", error);
    return NextResponse.json({ error: "Failed to load tasks." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user || (user.role !== Role.ADMIN && user.role !== Role.COORDINATOR)) {
      return NextResponse.json({ error: "Only Admins and Coordinators can create tasks." }, { status: 403 });
    }

    const body = await req.json();
    const validated = createTaskSchema.parse(body);

    const task = await createTask(
      {
        title: validated.title,
        description: validated.description,
        priority: validated.priority,
        departmentId: validated.departmentId || user.departmentId,
        assignedToId: validated.assignedToId,
        isSelfAssignPool: validated.isSelfAssignPool,
        allowedRoles: validated.allowedRoles,
        startDate: validated.startDate,
        dueDate: validated.dueDate,
        estimatedDurationHours: validated.estimatedDurationHours,
      },
      user.id
    );

    await logAudit({
      userId: user.id,
      action: "TASK_CREATED",
      entity: "TASK",
      entityId: task.id,
      details: {
        title: task.title,
        priority: task.priority,
        isSelfAssignPool: task.isSelfAssignPool,
      },
    });

    return NextResponse.json({ success: true, task }, { status: 201 });
  } catch (error: any) {
    if (error.name === "ZodError" || error.issues) {
      const message = error.issues?.[0]?.message || error.errors?.[0]?.message || error.message || "Invalid input";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    console.error("Create task error:", error);
    return NextResponse.json({ error: error.message || "Failed to create task." }, { status: 500 });
  }
}
