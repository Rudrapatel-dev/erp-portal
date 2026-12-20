import prisma from "@/lib/db/prisma";
import { TaskPriority, TaskStatus, Role } from "@/types/prisma-enums";

export interface CreateTaskInput {
  title: string;
  description: string;
  priority?: TaskPriority;
  departmentId?: string | null;
  assignedToId?: string | null;
  isSelfAssignPool?: boolean;
  allowedRoles?: string;
  startDate?: string | null;
  dueDate?: string | null;
  estimatedDurationHours?: number | null;
}

export async function createTask(data: CreateTaskInput, createdById: string) {
  const initialStatus = data.assignedToId
    ? TaskStatus.ASSIGNED
    : data.isSelfAssignPool
    ? TaskStatus.AVAILABLE
    : TaskStatus.AVAILABLE;

  const task = await prisma.task.create({
    data: {
      title: data.title,
      description: data.description,
      priority: data.priority || TaskPriority.MEDIUM,
      status: initialStatus,
      createdById,
      assignedToId: data.assignedToId || null,
      departmentId: data.departmentId || null,
      isSelfAssignPool: !!data.isSelfAssignPool,
      allowedRoles: data.allowedRoles || "EMPLOYEE,INTERN",
      startDate: data.startDate ? new Date(data.startDate) : null,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      estimatedDurationHours: data.estimatedDurationHours || null,
      activities: {
        create: {
          userId: createdById,
          action: "CREATED",
          details: `Task created with priority ${data.priority || TaskPriority.MEDIUM}`,
        },
      },
    },
    include: {
      createdBy: { select: { id: true, name: true } },
      assignedTo: { select: { id: true, name: true } },
      department: true,
    },
  });

  return task;
}

export async function claimTaskAtomically(taskId: string, userId: string, userRole: Role, userName: string) {
  return prisma.$transaction(async (tx) => {
    // 1. Fetch current task state inside transaction
    const task = await tx.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new Error("Task not found");
    }

    if (!task.isSelfAssignPool) {
      throw new Error("This task is not in the self-assignment pool.");
    }

    if (task.status !== TaskStatus.AVAILABLE) {
      throw new Error("This task has already been claimed or assigned.");
    }

    // 2. Validate role permission
    const allowed = task.allowedRoles.split(",").map((r) => r.trim());
    if (!allowed.includes(userRole) && userRole !== Role.ADMIN) {
      throw new Error("Your role is not authorized to claim this task.");
    }

    // 3. Atomically assign and claim
    const updated = await tx.task.update({
      where: { id: taskId },
      data: {
        status: TaskStatus.ASSIGNED,
        assignedToId: userId,
        claimedById: userId,
        claimedAt: new Date(),
      },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        claimedBy: { select: { id: true, name: true } },
        department: true,
      },
    });

    // 4. Record task activity
    await tx.taskActivity.create({
      data: {
        taskId,
        userId,
        action: "CLAIMED",
        details: `Task claimed by ${userName} (${userRole})`,
      },
    });

    return updated;
  });
}

export async function releaseClaimedTask(taskId: string, userId: string, userName: string, userRole: Role) {
  return prisma.$transaction(async (tx) => {
    const task = await tx.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new Error("Task not found");
    }

    // Only claimant or Admin can release
    if (task.claimedById !== userId && userRole !== Role.ADMIN) {
      throw new Error("You can only release tasks that you have claimed.");
    }

    if (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.SUBMITTED_FOR_REVIEW) {
      throw new Error("Cannot release a task that has been submitted or completed.");
    }

    const released = await tx.task.update({
      where: { id: taskId },
      data: {
        status: TaskStatus.AVAILABLE,
        assignedToId: null,
        claimedById: null,
        claimedAt: null,
      },
    });

    await tx.taskActivity.create({
      data: {
        taskId,
        userId,
        action: "RELEASED",
        details: `Task released back to self-assignment pool by ${userName}`,
      },
    });

    return released;
  });
}

export async function updateTaskStatus(
  taskId: string,
  userId: string,
  userRole: Role,
  newStatus: TaskStatus,
  options?: {
    submissionNotes?: string;
    reviewNotes?: string;
    actualDurationHours?: number | null;
    userName?: string;
  }
) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
  });

  if (!task) {
    throw new Error("Task not found");
  }

  // Authorization check
  const isAssignee = task.assignedToId === userId;
  const isElevated = userRole === Role.ADMIN || userRole === Role.COORDINATOR;

  if (!isAssignee && !isElevated) {
    throw new Error("Not authorized to update this task.");
  }

  // Reviewing completed/submitted tasks requires Admin or Coordinator,
  // except for self-assigned tasks where the claimant/assignee can mark it completed directly throughout the portal.
  const isClaimant = task.claimedById === userId || (task.isSelfAssignPool && isAssignee);
  if (newStatus === TaskStatus.COMPLETED && !isElevated && !isClaimant) {
    throw new Error("Only Coordinators or Admins can mark regular assigned tasks as Completed.");
  }
  if (newStatus === TaskStatus.CANCELLED && !isElevated) {
    throw new Error("Only Coordinators or Admins can cancel tasks.");
  }

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: {
      status: newStatus,
      submissionNotes: options?.submissionNotes !== undefined ? options.submissionNotes : task.submissionNotes,
      reviewNotes: options?.reviewNotes !== undefined ? options.reviewNotes : task.reviewNotes,
      actualDurationHours:
        options?.actualDurationHours !== undefined ? options.actualDurationHours : task.actualDurationHours,
      activities: {
        create: {
          userId,
          action: "STATUS_CHANGE",
          details: `Status changed from ${task.status} to ${newStatus}${
            options?.submissionNotes ? ` - Note: ${options.submissionNotes}` : ""
          }`,
        },
      },
    },
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true } },
      department: true,
      activities: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });

  return updated;
}

export async function getTasks(filters: {
  userId?: string;
  userRole?: Role;
  departmentId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  isSelfAssignOnly?: boolean;
  assignedToOnlyId?: string;
  search?: string;
}) {
  const where: any = {};

  if (filters.isSelfAssignOnly) {
    where.isSelfAssignPool = true;
    where.status = TaskStatus.AVAILABLE;
  } else if (filters.assignedToOnlyId) {
    where.assignedToId = filters.assignedToOnlyId;
  }

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.priority) {
    where.priority = filters.priority;
  }

  if (filters.departmentId) {
    where.departmentId = filters.departmentId;
  }

  if (filters.search) {
    where.OR = [
      { title: { contains: filters.search, mode: "insensitive" } },
      { description: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  return prisma.task.findMany({
    where,
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    include: {
      createdBy: { select: { id: true, name: true } },
      assignedTo: { select: { id: true, name: true, email: true, role: true } },
      claimedBy: { select: { id: true, name: true } },
      department: true,
      _count: { select: { comments: true } },
    },
  });
}
