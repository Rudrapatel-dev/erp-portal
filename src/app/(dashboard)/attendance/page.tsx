"use client";

import React, { useState, useEffect } from "react";
import { AttendanceTracker } from "@/components/attendance/attendance-tracker";
import { AttendanceCorrectionModal } from "@/components/attendance/attendance-correction-modal";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Clock, Calendar, Filter, MapPin, CheckCircle, XCircle, AlertCircle, FileText } from "lucide-react";
import { formatDate, formatDuration } from "@/lib/utils";
import { AttendanceStatus } from "@/types/prisma-enums";
import { apiClient } from "@/lib/api-client";

export default function AttendancePage() {
  const [history, setHistory] = useState<any[]>([]);
  const [corrections, setCorrections] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [correctionModalOpen, setCorrectionModalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"history" | "corrections">("history");
  const [userRole, setUserRole] = useState<string>("EMPLOYEE");

  const loadData = async () => {
    setLoading(true);
    try {
      const histUrl = new URL("/api/attendance/history", window.location.origin);
      if (statusFilter) histUrl.searchParams.set("status", statusFilter);
      if (startDate) histUrl.searchParams.set("startDate", startDate);
      if (endDate) histUrl.searchParams.set("endDate", endDate);

      const [histRes, corrRes, meRes] = await Promise.all([
        apiClient(histUrl.pathname + histUrl.search),
        apiClient("/api/attendance/corrections"),
        apiClient("/api/auth/me"),
      ]);

      const histData = await histRes.json();
      const corrData = await corrRes.json();
      const meData = await meRes.json();

      if (histData.records) setHistory(histData.records);
      if (corrData.corrections) setCorrections(corrData.corrections);
      if (meData.user) setUserRole(meData.user.role);
    } catch (err) {
      console.error("Failed to load attendance data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, startDate, endDate]);

  const handleReviewCorrection = async (id: string, status: "APPROVED" | "REJECTED") => {
    try {
      const res = await apiClient(`/api/attendance/corrections/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const statusBadgeVariant: Record<AttendanceStatus, "success" | "warning" | "destructive" | "info" | "secondary"> = {
    PRESENT: "success",
    LATE: "warning",
    INCOMPLETE: "info",
    HALF_DAY: "warning",
    ABSENT: "destructive",
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Attendance Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Browser geolocation check-in, duration calculations, and attendance logs.
          </p>
        </div>
        <Button
          onClick={() => setCorrectionModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5 shadow-sm"
        >
          <FileText className="h-4 w-4" />
          Request Manual Correction
        </Button>
      </div>

      {/* Real-time GPS Tracker Widget */}
      <AttendanceTracker
        onRequestCorrection={() => setCorrectionModalOpen(true)}
        onSessionChange={loadData}
      />

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-6 text-sm font-semibold text-slate-500">
        <button
          onClick={() => setActiveTab("history")}
          className={`pb-3 transition-colors ${
            activeTab === "history"
              ? "border-b-2 border-blue-600 text-blue-600"
              : "hover:text-slate-800"
          }`}
        >
          Attendance Log ({history.length})
        </button>
        <button
          onClick={() => setActiveTab("corrections")}
          className={`pb-3 transition-colors ${
            activeTab === "corrections"
              ? "border-b-2 border-blue-600 text-blue-600"
              : "hover:text-slate-800"
          }`}
        >
          Correction Requests ({corrections.length})
        </button>
      </div>

      {activeTab === "history" ? (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-xs">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <span className="font-semibold text-slate-700">Filters:</span>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-lg border border-slate-300 px-3 bg-white"
            >
              <option value="">All Statuses</option>
              <option value="PRESENT">Present</option>
              <option value="LATE">Late</option>
              <option value="INCOMPLETE">In Progress</option>
              <option value="ABSENT">Absent</option>
            </select>

            <div className="flex items-center gap-2">
              <span className="text-slate-500">From:</span>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 w-36 text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500">To:</span>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 w-36 text-xs"
              />
            </div>

            {(statusFilter || startDate || endDate) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStatusFilter("");
                  setStartDate("");
                  setEndDate("");
                }}
                className="text-xs text-rose-600 hover:text-rose-700"
              >
                Reset
              </Button>
            )}
          </div>

          {/* Table */}
          <Card className="border-slate-200 overflow-hidden shadow-sm">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-6">Date</th>
                      <th className="py-3.5 px-6">User</th>
                      <th className="py-3.5 px-6">Clock In</th>
                      <th className="py-3.5 px-6">Clock Out</th>
                      <th className="py-3.5 px-6">Duration</th>
                      <th className="py-3.5 px-6">Status</th>
                      <th className="py-3.5 px-6">Location Check</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="text-center py-12 text-slate-400">
                          Loading attendance records...
                        </td>
                      </tr>
                    ) : history.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-12 text-slate-400">
                          No attendance records found.
                        </td>
                      </tr>
                    ) : (
                      history.map((record) => (
                        <tr key={record.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-6 font-bold text-slate-800">
                            {formatDate(record.date)}
                          </td>
                          <td className="py-3.5 px-6">
                            <div>
                              <p className="font-semibold text-slate-800">{record.user.name}</p>
                              <p className="text-[10px] text-slate-400">{record.user.department?.name || record.user.role}</p>
                            </div>
                          </td>
                          <td className="py-3.5 px-6 text-slate-700">
                            {new Date(record.startTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            {record.isLate && (
                              <span className="text-[10px] text-amber-600 block font-semibold">
                                Late (+{record.lateMinutes}m)
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 text-slate-700">
                            {record.endTimestamp
                              ? new Date(record.endTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                              : "Active"}
                          </td>
                          <td className="py-3.5 px-6 font-bold text-blue-600">
                            {formatDuration(record.durationMinutes)}
                          </td>
                          <td className="py-3.5 px-6">
                            <Badge variant={statusBadgeVariant[record.status as AttendanceStatus] || "secondary"}>
                              {record.status}
                            </Badge>
                            {record.isManualCorrection && (
                              <span className="block text-[10px] text-purple-600 font-semibold mt-0.5">
                                Admin Approved
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-6">
                            {record.startLatitude && record.startLongitude ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                <MapPin className="h-3 w-3" /> GPS Verified
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">Manual Entry</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        /* Correction Requests Tab */
        <Card className="border-slate-200 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-6">User</th>
                    <th className="py-3.5 px-6">Requested Date</th>
                    <th className="py-3.5 px-6">Requested Hours</th>
                    <th className="py-3.5 px-6">Reason</th>
                    <th className="py-3.5 px-6">Status</th>
                    {userRole === "ADMIN" && <th className="py-3.5 px-6 text-right">Admin Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {corrections.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400">
                        No manual correction requests on file.
                      </td>
                    </tr>
                  ) : (
                    corrections.map((corr) => (
                      <tr key={corr.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-6 font-semibold text-slate-800">
                          {corr.user.name} ({corr.user.role})
                        </td>
                        <td className="py-3.5 px-6 font-medium text-slate-700">
                          {formatDate(corr.requestedDate)}
                        </td>
                        <td className="py-3.5 px-6 text-slate-600">
                          {new Date(corr.requestedStartTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          {" - "}
                          {corr.requestedEndTime
                            ? new Date(corr.requestedEndTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                            : "Standard Shift"}
                        </td>
                        <td className="py-3.5 px-6 max-w-xs text-slate-600 truncate">
                          {corr.reason}
                        </td>
                        <td className="py-3.5 px-6">
                          <Badge
                            variant={
                              corr.status === "APPROVED"
                                ? "success"
                                : corr.status === "REJECTED"
                                ? "destructive"
                                : "warning"
                            }
                          >
                            {corr.status}
                          </Badge>
                        </td>
                        {userRole === "ADMIN" && (
                          <td className="py-3.5 px-6 text-right">
                            {corr.status === "PENDING" ? (
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => handleReviewCorrection(corr.id, "APPROVED")}
                                  className="h-7 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                                >
                                  <CheckCircle className="h-3 w-3" /> Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleReviewCorrection(corr.id, "REJECTED")}
                                  className="h-7 text-[11px] gap-1"
                                >
                                  <XCircle className="h-3 w-3" /> Reject
                                </Button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400">Processed</span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Request Correction Modal */}
      <AttendanceCorrectionModal
        isOpen={correctionModalOpen}
        onClose={() => setCorrectionModalOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
}
