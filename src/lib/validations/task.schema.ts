import { z } from "zod";
import { TaskPriority, TaskStatus } from "@/types/prisma-enums";

export const createTaskSchema = z.object({
  title: z.string().min(1, "Title must be at least 1 character").max(200),
  description: z.string().min(1, "Description must be at least 1 character"),
  priority: z.nativeEnum(TaskPriority).default(TaskPriority.MEDIUM),
  departmentId: z.string().optional().nullable(),
  assignedToId: z.string().optional().nullable(),
  isSelfAssignPool: z.boolean().default(false),
  allowedRoles: z.string().default("EMPLOYEE,INTERN"),
  startDate: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
  estimatedDurationHours: z.number().positive().optional().nullable(),
});

export const updateTaskStatusSchema = z.object({
  status: z.nativeEnum(TaskStatus),
  submissionNotes: z.string().optional(),
  reviewNotes: z.string().optional(),
  actualDurationHours: z.number().positive().optional().nullable(),
});

export const taskCommentSchema = z.object({
  comment: z.string().min(1, "Comment cannot be empty").max(2000),
});
