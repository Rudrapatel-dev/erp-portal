"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { AttendanceTracker } from "@/components/attendance/attendance-tracker";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  UserCheck,
  UserX,
  Percent,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Calendar,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { Role } from "@/types/prisma-enums";
import { apiClient } from "@/lib/api-client";
import { formatDate } from "@/lib/utils";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const res = await apiClient("/api/reports");
        if (res.ok && res.data) {
          setData(res.data);
        }
      } catch (err) {
        console.error("Dashboard metrics fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  if (authLoading || !user) {
    return (
      <div className="py-20 flex justify-center items-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  const metrics = data?.metrics || {};

  // 1. ADMIN DASHBOARD VIEW
  if (user.role === Role.ADMIN) {
    const totalUsers = metrics.totalUsers || 0;
    const activeUsers = metrics.activeUsers || 0;
    const todayPresent = metrics.todayPresent || 0;
    const todayLate = metrics.todayLate || 0;
    const absentCount = metrics.todayAbsent || 0;
    const attendanceRate = metrics.attendancePercentage || 0;
    const totalTasks = metrics.totalTasks || 0;
    const pendingTasks = metrics.pendingTasks || 0;
    const completedTasks = metrics.completedTasks || 0;
    const overdueTasks = metrics.overdueTasks || 0;
    const poolTasksCount = metrics.poolTasksCount || 0;

    return (
      <div className="space-y-6">
        {/* Welcome Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">Admin Control Center</h1>
              <Badge variant="default">System Administrator</Badge>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Real-time enterprise metrics, staff attendance oversight, and system-wide task execution.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/users"
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors"
            >
              Manage Users
            </Link>
            <Link
              href="/self-assign"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
            >
              Task Pool ({poolTasksCount})
            </Link>
          </div>
        </div>

        {/* Live Attendance Tracker */}
        <AttendanceTracker />

        {/* Global Admin Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Users"
            value={totalUsers}
            subtitle={`${activeUsers} currently active`}
            icon={<Users className="h-5 w-5" />}
            color="blue"
          />
          <StatCard
            title="Present Today"
            value={todayPresent}
            subtitle={`${todayLate} marked late`}
            icon={<UserCheck className="h-5 w-5" />}
            color="emerald"
          />
          <StatCard
            title="Absent Today"
            value={absentCount}
            subtitle={`${attendanceRate}% attendance rate`}
            icon={<UserX className="h-5 w-5" />}
            color="rose"
          />
          <StatCard
            title="Attendance Rate"
            value={`${attendanceRate}%`}
            subtitle="Of active workforce"
            icon={<Percent className="h-5 w-5" />}
            color="indigo"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="Total Active Tasks"
            value={totalTasks}
            subtitle={`${pendingTasks} in progress`}
            icon={<Clock className="h-5 w-5" />}
            color="amber"
          />
          <StatCard
            title="Completed Tasks"
            value={completedTasks}
            subtitle="Verified deliverables"
            icon={<CheckCircle2 className="h-5 w-5" />}
            color="emerald"
          />
          <StatCard
            title="Overdue Tasks"
            value={overdueTasks}
            subtitle="Requires immediate attention"
            icon={<AlertTriangle className="h-5 w-5" />}
            color="rose"
          />
        </div>
      </div>
    );
  }

  // 2. COORDINATOR DASHBOARD VIEW
  if (user.role === Role.COORDINATOR) {
    const teamUsers = metrics.teamUsers || 0;
    const todayPresent = metrics.todayPresent || 0;
    const totalTasks = metrics.totalTasks || 0;
    const pendingTasks = metrics.pendingTasks || 0;
    const overdueTasks = metrics.overdueTasks || 0;
    const poolTasksCount = metrics.poolTasksCount || 0;
    const teamMembers: any[] = data?.teamMembers || [];

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">Coordinator Dashboard</h1>
              <Badge variant="warning">Department Lead</Badge>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Overseeing {user.department?.name || "Department"} team progress and attendance.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/self-assign"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
            >
              Self-Assign Pool ({poolTasksCount})
            </Link>
          </div>
        </div>

        <AttendanceTracker />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Team Members"
            value={teamUsers}
            subtitle={user.department?.name || "Assigned Team"}
            icon={<Users className="h-5 w-5" />}
            color="blue"
          />
          <StatCard
            title="Team Present Today"
            value={`${todayPresent} / ${teamUsers}`}
            subtitle="Check-in verified"
            icon={<UserCheck className="h-5 w-5" />}
            color="emerald"
          />
          <StatCard
            title="Team Tasks In Progress"
            value={pendingTasks}
            subtitle={`${totalTasks} total tasks`}
            icon={<Clock className="h-5 w-5" />}
            color="amber"
          />
          <StatCard
            title="Overdue Tasks"
            value={overdueTasks}
            subtitle="Requires review"
            icon={<AlertTriangle className="h-5 w-5" />}
            color="rose"
          />
        </div>

        {/* Team Members List */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="p-6 border-b border-slate-100">
            <CardTitle className="text-base text-slate-800">Team Attendance Roster</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100 text-xs">
              {teamMembers.length === 0 ? (
                <div className="p-6 text-center text-slate-400">No team members registered yet.</div>
              ) : (
                teamMembers.map((member: any) => {
                  const att = member.attendances?.[0];
                  return (
                    <div key={member.id} className="p-4 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-800">{member.name}</p>
                        <p className="text-[11px] text-slate-400">{member.designation || member.role}</p>
                      </div>
                      <Badge variant={att ? (att.isLate ? "warning" : "success") : "secondary"}>
                        {att ? (att.isLate ? "Present (Late)" : "Present") : "Not Checked In"}
                      </Badge>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // 3. EMPLOYEE & INTERN PERSONAL DASHBOARD
  const assignedTasks = metrics.assignedTasks || 0;
  const pendingTasks = metrics.pendingTasks || 0;
  const completedTasks = metrics.completedTasks || 0;
  const overdueTasks = metrics.overdueTasks || 0;
  const tasksDueToday = metrics.tasksDueToday || 0;
  const totalHours = metrics.totalWorkingHours || "0.0";
  const poolTasksCount = metrics.poolTasksCount || 0;
  const recentTasks: any[] = data?.recentTasks || [];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">Welcome, {user.name}</h1>
            <Badge variant={user.role === Role.INTERN ? "purple" : "info"}>{user.role}</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Department: {user.department?.name || "General Staff"} &bull; Designation: {user.designation || "Team Member"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/self-assign"
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Claim Available Tasks ({poolTasksCount})
          </Link>
        </div>
      </div>

      {/* Live GPS Attendance Tracker */}
      <AttendanceTracker />

      {/* Personal KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Working Hours"
          value={`${totalHours} hrs`}
          subtitle="Cumulative verified time"
          icon={<Clock className="h-5 w-5" />}
          color="blue"
        />
        <StatCard
          title="Active Tasks"
          value={pendingTasks}
          subtitle={`${assignedTasks} assigned overall`}
          icon={<Clock className="h-5 w-5" />}
          color="amber"
        />
        <StatCard
          title="Tasks Due Today"
          value={tasksDueToday}
          subtitle="Needs submission today"
          icon={<Calendar className="h-5 w-5" />}
          color="indigo"
        />
        <StatCard
          title="Completed Deliverables"
          value={completedTasks}
          subtitle={`${overdueTasks} overdue`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          color="emerald"
        />
      </div>

      {/* My Current Assigned Tasks */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="p-6 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-slate-800">My Assigned Tasks</CardTitle>
            <CardDescription className="text-xs">Your immediate queue of pending responsibilities</CardDescription>
          </div>
          <Link href="/tasks" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
            View All Tasks <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100 text-xs">
            {recentTasks.length === 0 ? (
              <div className="text-center py-10 text-slate-400">
                You have no active tasks. Browse the{" "}
                <Link href="/self-assign" className="text-blue-600 underline font-semibold">
                  Self-Assign pool
                </Link>{" "}
                to pick up work.
              </div>
            ) : (
              recentTasks.map((t: any) => (
                <div key={t.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div>
                    <h5 className="font-bold text-slate-800 text-sm">{t.title}</h5>
                    <p className="text-[11px] text-slate-400 mt-0.5">Due: {formatDate(t.dueDate)}</p>
                  </div>
                  <Badge variant={t.status === "COMPLETED" ? "success" : "warning"}>
                    {t.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
