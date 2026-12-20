import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { Role, AttendanceStatus, CorrectionStatus } from "@/types/prisma-enums";
import { getTodayDateOnly } from "@/lib/services/attendance.service";
import { logAudit } from "@/lib/services/audit.service";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user || user.role !== Role.ADMIN) {
      return NextResponse.json(
        { error: "Only Admins can modify or correct staff attendance." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      attendanceId,
      userId,
      date,
      status = AttendanceStatus.PRESENT,
      startTimestamp,
      endTimestamp,
      note,
      correctionId,
    } = body;

    let targetUserId = userId;
    let workDate: Date;

    if (attendanceId) {
      const existing = await prisma.attendance.findUnique({ where: { id: attendanceId } });
      if (!existing) {
        return NextResponse.json({ error: "Attendance record not found." }, { status: 404 });
      }
      targetUserId = existing.userId;
      workDate = existing.date;
    } else {
      if (!targetUserId || !date) {
        return NextResponse.json({ error: "userId and date are required." }, { status: 400 });
      }
      workDate = getTodayDateOnly(new Date(date));
    }

    const start = startTimestamp ? new Date(startTimestamp) : new Date(workDate.getTime() + 9 * 3600 * 1000);
    const end = endTimestamp ? new Date(endTimestamp) : null;
    const durationMinutes = end ? Math.max(1, Math.round((end.getTime() - start.getTime()) / 60000)) : 0;

    const record = await prisma.$transaction(async (tx) => {
      const att = await tx.attendance.upsert({
        where: {
          userId_date: {
            userId: targetUserId,
            date: workDate,
          },
        },
        create: {
          userId: targetUserId,
          date: workDate,
          status,
          startTimestamp: start,
          endTimestamp: end,
          durationMinutes,
          isManualCorrection: true,
          correctionNote: note ? `Admin Adjusted: ${note}` : `Admin Manual Correction by ${user.name}`,
        },
        update: {
          status,
          startTimestamp: start,
          endTimestamp: end,
          durationMinutes,
          isManualCorrection: true,
          correctionNote: note ? `Admin Adjusted: ${note}` : `Admin Manual Correction by ${user.name}`,
        },
      });

      if (correctionId) {
        await tx.attendanceCorrection.update({
          where: { id: correctionId },
          data: {
            status: CorrectionStatus.APPROVED,
            reviewedById: user.id,
            reviewNote: note || "Directly adjusted and approved by Admin via Calendar",
          },
        });
      }

      return att;
    });

    await logAudit({
      userId: user.id,
      action: "ATTENDANCE_ADMIN_MODIFIED",
      entity: "ATTENDANCE",
      entityId: record.id,
      details: { targetUserId, status, note, correctionId },
    });

    return NextResponse.json({ success: true, record });
  } catch (error: any) {
    console.error("Admin attendance change error:", error);
    return NextResponse.json({ error: error.message || "Failed to update attendance." }, { status: 500 });
  }
}
