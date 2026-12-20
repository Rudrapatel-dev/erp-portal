import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { taskCommentSchema } from "@/lib/validations/task.schema";

export const dynamic = "force-dynamic";

export async function POST(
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
    const validated = taskCommentSchema.parse(body);

    const comment = await prisma.taskComment.create({
      data: {
        taskId: id,
        userId: user.id,
        comment: validated.comment,
      },
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
    });

    await prisma.taskActivity.create({
      data: {
        taskId: id,
        userId: user.id,
        action: "COMMENTED",
        details: `${user.name} commented on the task`,
      },
    });

    return NextResponse.json({ success: true, comment }, { status: 201 });
  } catch (error: any) {
    console.error("Add task comment error:", error);
    return NextResponse.json({ error: error.message || "Failed to add comment." }, { status: 400 });
  }
}
