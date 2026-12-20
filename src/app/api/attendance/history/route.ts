import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getAttendanceHistory } from "@/lib/services/attendance.service";
import { Role, AttendanceStatus } from "@/types/prisma-enums";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "15", 10);
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const status = (searchParams.get("status") as AttendanceStatus) || undefined;
    const targetUserId = searchParams.get("userId") || undefined;
    const targetDeptId = searchParams.get("departmentId") || undefined;

    let filterUserId: string | undefined = undefined;
    let filterDeptId: string | undefined = undefined;

    if (user.role === Role.ADMIN) {
      filterUserId = targetUserId;
      filterDeptId = targetDeptId;
    } else if (user.role === Role.COORDINATOR) {
      filterDeptId = user.departmentId || undefined;
      filterUserId = targetUserId;
    } else {
      filterUserId = user.id;
    }

    const history = await getAttendanceHistory({
      userId: filterUserId,
      departmentId: filterDeptId,
      startDate,
      endDate,
      status,
      page,
      limit,
    });

    return NextResponse.json(history);
  } catch (error) {
    console.error("Attendance history error:", error);
    return NextResponse.json({ error: "Failed to fetch attendance history." }, { status: 500 });
  }
}
