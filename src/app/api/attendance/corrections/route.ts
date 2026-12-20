import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { attendanceCorrectionSchema } from "@/lib/validations/attendance.schema";
import { Role, CorrectionStatus } from "@/types/prisma-enums";
import { logAudit } from "@/lib/services/audit.service";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validated = attendanceCorrectionSchema.parse(body);

    const correction = await prisma.attendanceCorrection.create({
      data: {
        userId: user.id,
        requestedDate: new Date(validated.requestedDate),
        requestedStartTime: new Date(validated.requestedStartTime),
        requestedEndTime: validated.requestedEndTime ? new Date(validated.requestedEndTime) : null,
        reason: validated.reason,
        status: CorrectionStatus.PENDING,
      },
    });

    await logAudit({
      userId: user.id,
      action: "ATTENDANCE_CORRECTION_REQUESTED",
      entity: "ATTENDANCE_CORRECTION",
      entityId: correction.id,
      details: { requestedDate: validated.requestedDate, reason: validated.reason },
    });

    return NextResponse.json({
      success: true,
      message: "Attendance correction request submitted for admin approval.",
      correction,
    });
  } catch (error: any) {
    if (error.name === "ZodError" || error.issues) {
      const message = error.issues?.[0]?.message || error.errors?.[0]?.message || error.message || "Invalid input";
      return NextResponse.json({ error: message }, { status: 400 });
    }
    console.error("Attendance correction request error:", error);
    return NextResponse.json({ error: error.message || "Failed to submit correction request." }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const where: any = {};
    if (user.role !== Role.ADMIN) {
      where.userId = user.id;
    }

    const corrections = await prisma.attendanceCorrection.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        reviewedBy: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ corrections });
  } catch (error) {
    console.error("Get corrections error:", error);
    return NextResponse.json({ error: "Failed to load corrections." }, { status: 500 });
  }
}
