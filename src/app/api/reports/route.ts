import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import prisma from "@/lib/db/prisma";
import { Role, TaskStatus, AttendanceStatus } from "@/types/prisma-enums";
import { getTodayDateOnly } from "@/lib/services/attendance.service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const today = getTodayDateOnly();
    const now = new Date();

    if (user.role === Role.ADMIN) {
      const [
        totalUsers,
        activeUsers,
        todayPresent,
        todayLate,
        totalLateAttendances,
        totalTasks,
        pendingTasks,
        completedTasks,
        overdueTasks,
        poolTasksCount,
      ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { status: "ACTIVE" } }),
        prisma.attendance.count({
          where: {
            date: today,
            status: { in: [AttendanceStatus.PRESENT, AttendanceStatus.INCOMPLETE] },
          },
        }),
        prisma.attendance.count({ where: { date: today, isLate: true } }),
        prisma.attendance.count({ where: { isLate: true } }),
        prisma.task.count(),
        prisma.task.count({ where: { status: { in: [TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS] } } }),
        prisma.task.count({ where: { status: TaskStatus.COMPLETED } }),
        prisma.task.count({ where: { dueDate: { lt: now }, status: { not: TaskStatus.COMPLETED } } }),
        prisma.task.count({ where: { isSelfAssignPool: true, status: TaskStatus.AVAILABLE } }),
      ]);

      const attendancePercentage = activeUsers > 0 ? Math.round((todayPresent / activeUsers) * 100) : 0;

      return NextResponse.json({
        role: Role.ADMIN,
        metrics: {
          totalUsers,
          activeUsers,
          todayPresent,
          todayLate,
          totalLateAttendances,
          todayAbsent: Math.max(0, activeUsers - todayPresent),
          attendancePercentage,
          totalTasks,
          pendingTasks,
          completedTasks,
          overdueTasks,
          poolTasksCount,
        },
      });
    }

    if (user.role === Role.COORDINATOR) {
      const deptId = user.departmentId || undefined;

      const [
        teamUsers,
        todayPresent,
        totalTasks,
        pendingTasks,
        completedTasks,
        overdueTasks,
        teamMembers,
        recentTasks,
        poolTasksCount,
      ] = await Promise.all([
        prisma.user.count({ where: { departmentId: deptId, status: "ACTIVE" } }),
        prisma.attendance.count({
          where: {
            date: today,
            user: { departmentId: deptId },
            status: { in: [AttendanceStatus.PRESENT, AttendanceStatus.INCOMPLETE] },
          },
        }),
        prisma.task.count({ where: { departmentId: deptId } }),
        prisma.task.count({ where: { departmentId: deptId, status: { in: [TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS] } } }),
        prisma.task.count({ where: { departmentId: deptId, status: TaskStatus.COMPLETED } }),
        prisma.task.count({ where: { departmentId: deptId, dueDate: { lt: now }, status: { not: TaskStatus.COMPLETED } } }),
        prisma.user.findMany({
          where: { departmentId: deptId, status: "ACTIVE" },
          take: 8,
          select: {
            id: true,
            name: true,
            role: true,
            designation: true,
            attendances: {
              where: { date: today },
              take: 1,
              select: { status: true, isLate: true },
            },
          },
        }),
        prisma.task.findMany({
          where: { departmentId: deptId },
          take: 6,
          orderBy: { updatedAt: "desc" },
          include: { assignedTo: { select: { name: true } } },
        }),
        prisma.task.count({ where: { isSelfAssignPool: true, status: TaskStatus.AVAILABLE } }),
      ]);

      return NextResponse.json({
        role: Role.COORDINATOR,
        metrics: {
          teamUsers,
          todayPresent,
          totalTasks,
          pendingTasks,
          completedTasks,
          overdueTasks,
          poolTasksCount,
        },
        teamMembers,
        recentTasks,
      });
    }

    // Employee & Intern personal metrics
    const [
      assignedTasks,
      pendingTasks,
      completedTasks,
      overdueTasks,
      tasksDueToday,
      totalHoursMinutes,
      recentTasks,
      recentActivity,
      poolTasksCount,
    ] = await Promise.all([
      prisma.task.count({ where: { assignedToId: user.id } }),
      prisma.task.count({ where: { assignedToId: user.id, status: { in: [TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS] } } }),
      prisma.task.count({ where: { assignedToId: user.id, status: TaskStatus.COMPLETED } }),
      prisma.task.count({ where: { assignedToId: user.id, dueDate: { lt: now }, status: { not: TaskStatus.COMPLETED } } }),
      prisma.task.count({
        where: {
          assignedToId: user.id,
          dueDate: {
            gte: today,
            lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
          },
          status: { not: TaskStatus.COMPLETED },
        },
      }),
      prisma.attendance.aggregate({
        where: { userId: user.id },
        _sum: { durationMinutes: true },
      }),
      prisma.task.findMany({
        where: { assignedToId: user.id },
        take: 5,
        orderBy: { createdAt: "desc" },
      }),
      prisma.taskActivity.findMany({
        where: { userId: user.id },
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { task: { select: { title: true } } },
      }),
      prisma.task.count({ where: { isSelfAssignPool: true, status: TaskStatus.AVAILABLE } }),
    ]);

    const totalWorkingMinutes = totalHoursMinutes._sum.durationMinutes || 0;
    const totalWorkingHours = (totalWorkingMinutes / 60).toFixed(1);

    return NextResponse.json({
      role: user.role,
      metrics: {
        assignedTasks,
        pendingTasks,
        completedTasks,
        overdueTasks,
        tasksDueToday,
        totalWorkingHours,
        totalWorkingMinutes,
        poolTasksCount,
      },
      recentTasks,
      recentActivity,
    });
  } catch (error) {
    console.error("Dashboard reports error:", error);
    return NextResponse.json({ error: "Failed to generate dashboard reports." }, { status: 500 });
  }
}
