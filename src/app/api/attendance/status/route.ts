import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getTodayAttendanceRecord } from "@/lib/services/attendance.service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const todayRecord = await getTodayAttendanceRecord(user.id);

    return NextResponse.json({
      record: todayRecord,
      isActive: !!todayRecord && !todayRecord.endTimestamp,
    });
  } catch (error) {
    console.error("Attendance status error:", error);
    return NextResponse.json({ error: "Failed to get attendance status." }, { status: 500 });
  }
}
