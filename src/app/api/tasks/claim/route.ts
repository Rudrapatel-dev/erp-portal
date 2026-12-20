import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { claimTaskAtomically } from "@/lib/services/task.service";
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

    const claimedTask = await claimTaskAtomically(taskId, user.id, user.role as Role, user.name);

    await logAudit({
      userId: user.id,
      action: "TASK_CLAIMED",
      entity: "TASK",
      entityId: taskId,
      details: { title: claimedTask.title, claimedBy: user.email },
    });

    return NextResponse.json({
      success: true,
      message: `You have successfully claimed "${claimedTask.title}".`,
      task: claimedTask,
    });
  } catch (error: any) {
    console.error("Claim task error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to claim task. It may have already been claimed." },
      { status: 409 }
    );
  }
}
