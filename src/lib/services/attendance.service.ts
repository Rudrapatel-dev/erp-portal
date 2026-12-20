import prisma from "@/lib/db/prisma";
import { AttendanceStatus, CorrectionStatus } from "@/types/prisma-enums";

const WORK_START_HOUR = parseInt(process.env.COMPANY_WORK_START_HOUR || "9", 10);
const WORK_START_MINUTE = parseInt(process.env.COMPANY_WORK_START_MINUTE || "0", 10);
const LATE_GRACE_MINUTES = parseInt(process.env.COMPANY_LATE_GRACE_MINUTES || "15", 10);

export function getTodayDateOnly(date: Date = new Date()): Date {
  const d = new Date(date);
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

export function calculateLateArrival(timestamp: Date): { isLate: boolean; lateMinutes: number } {
  // Calculate based on local time hours and minutes
  const hours = timestamp.getHours();
  const minutes = timestamp.getMinutes();
  const currentTotalMinutes = hours * 60 + minutes;
  const scheduledStartMinutes = WORK_START_HOUR * 60 + WORK_START_MINUTE;
  const thresholdMinutes = scheduledStartMinutes + LATE_GRACE_MINUTES;

  if (currentTotalMinutes > thresholdMinutes) {
    return {
      isLate: true,
      lateMinutes: currentTotalMinutes - scheduledStartMinutes,
    };
  }

  return { isLate: false, lateMinutes: 0 };
}

export async function getActiveAttendanceSession(userId: string) {
  const today = getTodayDateOnly();
  return prisma.attendance.findFirst({
    where: {
      userId,
      date: today,
      endTimestamp: null,
    },
  });
}

export async function getTodayAttendanceRecord(userId: string) {
  const today = getTodayDateOnly();
  return prisma.attendance.findUnique({
    where: {
      userId_date: {
        userId,
        date: today,
      },
    },
  });
}

export async function startAttendance(
  userId: string,
  location?: { latitude?: number | null; longitude?: number | null; accuracy?: number | null }
) {
  const today = getTodayDateOnly();
  const now = new Date();

  // Check if session already exists for today
  const existing = await prisma.attendance.findUnique({
    where: {
      userId_date: {
        userId,
        date: today,
      },
    },
  });

  if (existing) {
    if (existing.endTimestamp) {
      throw new Error("Attendance for today has already been completed.");
    }
    throw new Error("An active attendance session is already running.");
  }

  // Calculate late arrival on server
  const { isLate, lateMinutes } = calculateLateArrival(now);

  const record = await prisma.attendance.create({
    data: {
      userId,
      date: today,
      status: AttendanceStatus.INCOMPLETE,
      startTimestamp: now,
      startLatitude: location?.latitude ?? null,
      startLongitude: location?.longitude ?? null,
      startAccuracy: location?.accuracy ?? null,
      isLate,
      lateMinutes,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  return record;
}

export async function stopAttendance(
  userId: string,
  location?: { latitude?: number | null; longitude?: number | null; accuracy?: number | null }
) {
  const today = getTodayDateOnly();
  const now = new Date();

  const activeSession = await prisma.attendance.findFirst({
    where: {
      userId,
      date: today,
      endTimestamp: null,
    },
  });

  if (!activeSession) {
    throw new Error("No active attendance session found to stop.");
  }

  // Calculate server duration in minutes
  const durationMs = now.getTime() - activeSession.startTimestamp.getTime();
  const durationMinutes = Math.max(1, Math.round(durationMs / 60000));

  // Determine final status
  const finalStatus = activeSession.isLate ? AttendanceStatus.LATE : AttendanceStatus.PRESENT;

  const updated = await prisma.attendance.update({
    where: { id: activeSession.id },
    data: {
      endTimestamp: now,
      endLatitude: location?.latitude ?? null,
      endLongitude: location?.longitude ?? null,
      endAccuracy: location?.accuracy ?? null,
      durationMinutes,
      status: finalStatus,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  return updated;
}

export async function getAttendanceHistory(filters: {
  userId?: string;
  departmentId?: string;
  startDate?: string;
  endDate?: string;
  status?: AttendanceStatus;
  page?: number;
  limit?: number;
}) {
  const { userId, departmentId, startDate, endDate, status, page = 1, limit = 20 } = filters;
  const skip = (page - 1) * limit;

  const where: any = {};

  if (userId) where.userId = userId;
  if (status) where.status = status;

  if (departmentId) {
    where.user = { departmentId };
  }

  if (startDate || endDate) {
    where.date = {};
    if (startDate) where.date.gte = new Date(startDate);
    if (endDate) where.date.lte = new Date(endDate);
  }

  const [total, records] = await Promise.all([
    prisma.attendance.count({ where }),
    prisma.attendance.findMany({
      where,
      skip,
      take: limit,
      orderBy: { date: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            department: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    }),
  ]);

  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    records,
  };
}

export async function getCalendarAttendanceEvents(filters: {
  startDate: string;
  endDate: string;
  departmentId?: string;
  userId?: string;
}) {
  const where: any = {
    date: {
      gte: new Date(filters.startDate),
      lte: new Date(filters.endDate),
    },
  };

  if (filters.userId) {
    where.userId = filters.userId;
  } else if (filters.departmentId) {
    where.user = { departmentId: filters.departmentId };
  }

  const records = await prisma.attendance.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          department: {
            select: { name: true },
          },
        },
      },
    },
  });

  return records.map((record) => {
    let color = "#10b981"; // Emerald / Present
    if (record.status === AttendanceStatus.LATE) color = "#f59e0b"; // Amber / Late
    if (record.status === AttendanceStatus.INCOMPLETE) color = "#3b82f6"; // Blue / In progress
    if (record.status === AttendanceStatus.ABSENT) color = "#ef4444"; // Red / Absent

    const dateStr = record.date.toISOString().split("T")[0];

    return {
      id: record.id,
      title: `${record.user.name} - ${record.status}`,
      start: record.startTimestamp.toISOString(),
      end: record.endTimestamp ? record.endTimestamp.toISOString() : record.startTimestamp.toISOString(),
      backgroundColor: color,
      borderColor: color,
      extendedProps: {
        attendanceId: record.id,
        userName: record.user.name,
        userEmail: record.user.email,
        department: record.user.department?.name || "Unassigned",
        status: record.status,
        durationMinutes: record.durationMinutes,
        isLate: record.isLate,
        lateMinutes: record.lateMinutes,
        startTimestamp: record.startTimestamp,
        endTimestamp: record.endTimestamp,
      },
    };
  });
}
