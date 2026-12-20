"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { Role } from "@/types/prisma-enums";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { BarChart3, Users, CheckCircle2, Clock, TrendingUp, Building } from "lucide-react";
import { apiClient } from "@/lib/api-client";

interface DepartmentData {
  id: string;
  name: string;
  code: string;
  users: { id: string }[];
  tasks: { id: string; status: string }[];
}

export default function ReportsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [departments, setDepartments] = useState<DepartmentData[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && user && user.role !== Role.ADMIN && user.role !== Role.COORDINATOR) {
      router.push("/dashboard");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [repRes, deptRes] = await Promise.all([
          apiClient("/api/reports"),
          apiClient<{ departments: DepartmentData[] }>("/api/departments"),
        ]);

        if (repRes.ok && repRes.data?.metrics) {
          setMetrics(repRes.data.metrics);
        }
        if (deptRes.ok && deptRes.data?.departments) {
          setDepartments(deptRes.data.departments);
        }
      } catch (err) {
        console.error("Failed to load reports data:", err);
      } finally {
        setLoading(false);
      }
    };

    if (user && (user.role === Role.ADMIN || user.role === Role.COORDINATOR)) {
      fetchData();
    }
  }, [user]);

  if (!user || (user.role !== Role.ADMIN && user.role !== Role.COORDINATOR)) return null;

  const totalUsers = metrics?.totalUsers || metrics?.teamUsers || 0;
  const totalTasks = metrics?.totalTasks || 0;
  const completedTasks = metrics?.completedTasks || 0;
  const lateAttendances = metrics?.totalLateAttendances ?? metrics?.todayLate ?? 0;
  const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-blue-600" />
          <h1 className="text-xl font-bold text-slate-900">Reports & Analytics</h1>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Operational metrics, department task throughput, and employee compliance insights.
        </p>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Workforce"
          value={totalUsers}
          subtitle="Enrolled staff & interns"
          icon={<Users className="h-5 w-5" />}
          color="blue"
        />
        <StatCard
          title="Task Completion Rate"
          value={`${taskCompletionRate}%`}
          subtitle={`${completedTasks} of ${totalTasks} completed`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          color="emerald"
        />
        <StatCard
          title="Late Incidents"
          value={lateAttendances}
          subtitle="Flagged by server rule"
          icon={<Clock className="h-5 w-5" />}
          color="amber"
        />
        <StatCard
          title="Department Efficiency"
          value="High"
          subtitle={`${departments.length} registered departments`}
          icon={<TrendingUp className="h-5 w-5" />}
          color="indigo"
        />
      </div>

      {/* Department Breakdown Cards */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="p-6 border-b border-slate-100">
          <CardTitle className="text-base text-slate-800">Department Performance Summary</CardTitle>
          <CardDescription className="text-xs">
            Headcount allocation and task execution volume per functional unit
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading department performance metrics...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {departments.map((dept) => {
                const deptCompleted = (dept.tasks || []).filter((t) => t.status === "COMPLETED").length;
                const deptTotal = (dept.tasks || []).length;
                const deptRate = deptTotal > 0 ? Math.round((deptCompleted / deptTotal) * 100) : 0;

                return (
                  <div key={dept.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                        <Building className="h-4 w-4 text-blue-600" />
                        {dept.name}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                        {dept.code}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Staff Count</span>
                        <span className="font-bold text-slate-800">{(dept.users || []).length} members</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Total Tasks</span>
                        <span className="font-bold text-slate-800">{deptTotal} tasks</span>
                      </div>
                    </div>

                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                        <span>Completion Rate</span>
                        <span>{deptRate}%</span>
                      </div>
                      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-blue-600 h-full rounded-full transition-all"
                          style={{ width: `${deptRate}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
