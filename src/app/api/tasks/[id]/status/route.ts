import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { updateTaskStatus } from "@/lib/services/task.service";
import { updateTaskStatusSchema } from "@/lib/validations/task.schema";
import { logAudit } from "@/lib/services/audit.service";
import { Role } from "@/types/prisma-enums";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validated = updateTaskStatusSchema.parse(body);

    const task = await updateTaskStatus(
      id,
      user.id,
      user.role as Role,
      validated.status,
      {
        submissionNotes: validated.submissionNotes,
        reviewNotes: validated.reviewNotes,
        actualDurationHours: validated.actualDurationHours,
        userName: user.name,
      }
    );

    await logAudit({
      userId: user.id,
      action: "TASK_STATUS_CHANGED",
      entity: "TASK",
      entityId: id,
      details: { newStatus: validated.status },
    });

    return NextResponse.json({ success: true, task });
  } catch (error: any) {
    console.error("Update task status error:", error);
    return NextResponse.json({ error: error.message || "Failed to update task status." }, { status: 400 });
  }
}
