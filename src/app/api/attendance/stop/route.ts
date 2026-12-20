import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { stopAttendance } from "@/lib/services/attendance.service";
import { stopAttendanceSchema } from "@/lib/validations/attendance.schema";
import { logAudit } from "@/lib/services/audit.service";
import { formatDuration } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const validated = stopAttendanceSchema.parse(body);

    const record = await stopAttendance(user.id, {
      latitude: validated.latitude,
      longitude: validated.longitude,
      accuracy: validated.accuracy,
    });

    await logAudit({
      userId: user.id,
      action: "ATTENDANCE_STOPPED",
      entity: "ATTENDANCE",
      entityId: record.id,
      details: {
        timestamp: record.endTimestamp,
        durationMinutes: record.durationMinutes,
        status: record.status,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Attendance stopped. Total session: ${formatDuration(record.durationMinutes)}.`,
      record,
    });
  } catch (error: any) {
    console.error("Stop attendance error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to stop attendance." },
      { status: 400 }
    );
  }
}
