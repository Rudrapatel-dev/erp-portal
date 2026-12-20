import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { startAttendance } from "@/lib/services/attendance.service";
import { startAttendanceSchema } from "@/lib/validations/attendance.schema";
import { logAudit } from "@/lib/services/audit.service";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const validated = startAttendanceSchema.parse(body);

    const record = await startAttendance(user.id, {
      latitude: validated.latitude,
      longitude: validated.longitude,
      accuracy: validated.accuracy,
    });

    await logAudit({
      userId: user.id,
      action: "ATTENDANCE_STARTED",
      entity: "ATTENDANCE",
      entityId: record.id,
      details: {
        timestamp: record.startTimestamp,
        latitude: validated.latitude,
        longitude: validated.longitude,
        isLate: record.isLate,
        lateMinutes: record.lateMinutes,
      },
    });

    return NextResponse.json({
      success: true,
      message: record.isLate
        ? `Attendance started. Note: Marked late by ${record.lateMinutes} minutes.`
        : "Attendance started successfully.",
      record,
    });
  } catch (error: any) {
    console.error("Start attendance error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to start attendance." },
      { status: 400 }
    );
  }
}
