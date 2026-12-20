import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { reviewCorrectionSchema } from "@/lib/validations/attendance.schema";
import { Role, CorrectionStatus, AttendanceStatus } from "@/types/prisma-enums";
import { logAudit } from "@/lib/services/audit.service";
import { getTodayDateOnly } from "@/lib/services/attendance.service";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser(req);
    if (!user || user.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Only Admins can review attendance corrections." }, { status: 403 });
    }

    const body = await req.json();
    const validated = reviewCorrectionSchema.parse(body);

    const correction = await prisma.attendanceCorrection.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!correction) {
      return NextResponse.json({ error: "Correction request not found." }, { status: 404 });
    }

    if (correction.status !== CorrectionStatus.PENDING) {
      return NextResponse.json({ error: "This correction has already been reviewed." }, { status: 400 });
    }

    const newStatus = validated.status === "APPROVED" ? CorrectionStatus.APPROVED : CorrectionStatus.REJECTED;

    const result = await prisma.$transaction(async (tx) => {
      const updatedCorrection = await tx.attendanceCorrection.update({
        where: { id },
        data: {
          status: newStatus,
          reviewedById: user.id,
          reviewNote: validated.reviewNote || null,
        },
      });

      if (newStatus === CorrectionStatus.APPROVED) {
        const workDate = getTodayDateOnly(correction.requestedDate);
        const startTime = new Date(correction.requestedStartTime);
        const endTime = correction.requestedEndTime ? new Date(correction.requestedEndTime) : new Date(startTime.getTime() + 8 * 60 * 60 * 1000);
        const durationMinutes = Math.max(1, Math.round((endTime.getTime() - startTime.getTime()) / 60000));

        await tx.attendance.upsert({
          where: {
            userId_date: {
              userId: correction.userId,
              date: workDate,
            },
          },
          create: {
            userId: correction.userId,
            date: workDate,
            status: AttendanceStatus.PRESENT,
            startTimestamp: startTime,
            endTimestamp: endTime,
            durationMinutes,
            isManualCorrection: true,
            correctionNote: `Admin Approved: ${correction.reason}`,
          },
          update: {
            status: AttendanceStatus.PRESENT,
            startTimestamp: startTime,
            endTimestamp: endTime,
            durationMinutes,
            isManualCorrection: true,
            correctionNote: `Admin Approved: ${correction.reason}`,
          },
        });
      }

      return updatedCorrection;
    });

    await logAudit({
      userId: user.id,
      action: `ATTENDANCE_CORRECTION_${newStatus}`,
      entity: "ATTENDANCE_CORRECTION",
      entityId: correction.id,
      details: { reviewedBy: user.email, note: validated.reviewNote },
    });

    return NextResponse.json({
      success: true,
      message: `Correction ${newStatus.toLowerCase()} successfully.`,
      correction: result,
    });
  } catch (error: any) {
    console.error("Review correction error:", error);
    return NextResponse.json({ error: error.message || "Failed to process correction." }, { status: 500 });
  }
}
