import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { releaseClaimedTask } from "@/lib/services/task.service";
import { logAudit } from "@/lib/services/audit.service";
import { Role } from "@/types/prisma-enums";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { taskId } = await req.json();
    if (!taskId) {
      return NextResponse.json({ error: "Task ID is required." }, { status: 400 });
    }

    const releasedTask = await releaseClaimedTask(taskId, user.id, user.name, user.role as Role);

    await logAudit({
      userId: user.id,
      action: "TASK_RELEASED",
      entity: "TASK",
      entityId: taskId,
      details: { title: releasedTask.title, releasedBy: user.email },
    });

    return NextResponse.json({
      success: true,
      message: `Task "${releasedTask.title}" has been released back to the self-assignment pool.`,
      task: releasedTask,
    });
  } catch (error: any) {
    console.error("Release task error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to release task." },
      { status: 400 }
    );
  }
}
