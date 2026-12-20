import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getCalendarAttendanceEvents } from "@/lib/services/attendance.service";
import { Role } from "@/types/prisma-enums";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const start = searchParams.get("start") || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const end = searchParams.get("end") || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const filterUserId = searchParams.get("userId") || undefined;
    const filterDeptId = searchParams.get("departmentId") || undefined;

    let targetUserId: string | undefined = undefined;
    let targetDeptId: string | undefined = undefined;

    if (user.role === Role.ADMIN) {
      targetUserId = filterUserId;
      targetDeptId = filterDeptId;
    } else if (user.role === Role.COORDINATOR) {
      targetDeptId = user.departmentId || undefined;
      targetUserId = filterUserId;
    } else {
      targetUserId = user.id;
    }

    const events = await getCalendarAttendanceEvents({
      startDate: start,
      endDate: end,
      userId: targetUserId,
      departmentId: targetDeptId,
    });

    return NextResponse.json({ events });
  } catch (error) {
    console.error("Attendance calendar error:", error);
    return NextResponse.json({ error: "Failed to load calendar events." }, { status: 500 });
  }
}
