"use client";

import React, { useState, useEffect, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDuration, formatDate } from "@/lib/utils";
import {
  Filter,
  Calendar as CalendarIcon,
  User,
  Clock,
  X,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  FileText,
  Edit,
  Sparkles,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/context/auth-context";
import { Role, CalendarDayType, AttendanceStatus } from "@/types/prisma-enums";

interface CalendarEventDetail {
  attendanceId: string;
  userId?: string;
  userName: string;
  userEmail: string;
  department: string;
  status: string;
  durationMinutes: number;
  isLate: boolean;
  lateMinutes: number;
  startTimestamp: string;
  endTimestamp?: string | null;
  dateStr?: string;
}

interface CalendarDayItem {
  id: string;
  date: string;
  type: CalendarDayType;
  title: string;
  description?: string | null;
  createdBy?: { id: string; name: string } | null;
}

interface CorrectionItem {
  id: string;
  userId: string;
  requestedDate: string;
  requestedStartTime: string;
  requestedEndTime?: string | null;
  reason: string;
  status: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export function AttendanceCalendar() {
  const { user } = useAuth();
  const isAdmin = user?.role === Role.ADMIN;
  const isCoordinator = user?.role === Role.COORDINATOR;
  const canManageDays = isAdmin || isCoordinator;

  const [events, setEvents] = useState<any[]>([]);
  const [calendarDays, setCalendarDays] = useState<CalendarDayItem[]>([]);
  const [corrections, setCorrections] = useState<CorrectionItem[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const calendarRef = useRef<FullCalendar | null>(null);

  // Modals state
  const [selectedEvent, setSelectedEvent] = useState<CalendarEventDetail | null>(null);
  const [calendarDayModalOpen, setCalendarDayModalOpen] = useState<boolean>(false);
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<CalendarDayItem | null>(null);
  const [correctionsModalOpen, setCorrectionsModalOpen] = useState<boolean>(false);

  // Form states for Calendar Day (Holiday, Half Day, etc.)
  const [dayDate, setDayDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [dayType, setDayType] = useState<CalendarDayType>(CalendarDayType.HOLIDAY);
  const [dayTitle, setDayTitle] = useState<string>("");
  const [dayDescription, setDayDescription] = useState<string>("");
  const [dayActionLoading, setDayActionLoading] = useState<boolean>(false);
  const [dayError, setDayError] = useState<string | null>(null);

  // Form states for Admin Attendance Modification
  const [adminEditMode, setAdminEditMode] = useState<boolean>(false);
  const [adminStatus, setAdminStatus] = useState<AttendanceStatus>(AttendanceStatus.PRESENT);
  const [adminStartTime, setAdminStartTime] = useState<string>("09:00");
  const [adminEndTime, setAdminEndTime] = useState<string>("18:00");
  const [adminNote, setAdminNote] = useState<string>("");
  const [adminActionLoading, setAdminActionLoading] = useState<boolean>(false);
  const [adminActionError, setAdminActionError] = useState<string | null>(null);

  // Fetch departments
  useEffect(() => {
    apiClient("/api/departments")
      .then((res) => res.json())
      .then((data) => {
        if (data.departments) setDepartments(data.departments);
      })
      .catch(console.error);
  }, []);

  // Fetch calendar days (holidays, half days, etc.)
  const loadCalendarDays = async () => {
    try {
      const res = await apiClient<{ calendarDays: CalendarDayItem[] }>("/api/calendar/days");
      if (res.ok && res.data?.calendarDays) {
        setCalendarDays(res.data.calendarDays);
      }
    } catch (err) {
      console.error("Failed to load calendar days:", err);
    }
  };

  // Fetch pending corrections for Admin
  const loadCorrections = async () => {
    if (!isAdmin) return;
    try {
      const res = await apiClient<{ corrections: CorrectionItem[] }>("/api/attendance/corrections");
      if (res.ok && res.data?.corrections) {
        setCorrections(res.data.corrections.filter((c) => c.status === "PENDING"));
      }
    } catch (err) {
      console.error("Failed to load corrections:", err);
    }
  };

  // Fetch attendance events
  const loadEvents = async () => {
    setLoading(true);
    try {
      const url = new URL("/api/attendance/calendar", window.location.origin);
      if (selectedDept) url.searchParams.set("departmentId", selectedDept);

      const res = await apiClient(url.pathname + url.search);
      const data = await res.json();
      if (data.events) {
        setEvents(data.events);
      }
    } catch (err) {
      console.error("Failed to load calendar events:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
    loadCalendarDays();
    if (isAdmin) {
      loadCorrections();
    }
  }, [selectedDept, isAdmin]);

  // Combine attendance events and special calendar schedule days
  const allCalendarEvents = React.useMemo(() => {
    const specialDayEvents = calendarDays.map((cd) => {
      let color = "#ef4444"; // Holiday: Red
      let icon = "🌴";
      let label = "Holiday";

      if (cd.type === CalendarDayType.HALF_DAY) {
        color = "#f59e0b"; // Half Day: Amber
        icon = "⏳";
        label = "Half Day";
      } else if (cd.type === CalendarDayType.EXTRA_WORK_DAY) {
        color = "#3b82f6"; // Extra Work Day: Blue
        icon = "💼";
        label = "Extra Work Day";
      } else if (cd.type === CalendarDayType.WORKING_OFF_DAY) {
        color = "#64748b"; // Working Off Day: Slate
        icon = "☕";
        label = "Working Off Day";
      }

      const dateStr = typeof cd.date === "string" ? cd.date.split("T")[0] : new Date(cd.date).toISOString().split("T")[0];

      return {
        id: `day-${cd.id}`,
        title: `${icon} ${label}: ${cd.title}`,
        start: dateStr,
        allDay: true,
        backgroundColor: color,
        borderColor: color,
        textColor: "#ffffff",
        extendedProps: {
          isSpecialDay: true,
          calendarDay: cd,
        },
      };
    });

    return [...events, ...specialDayEvents];
  }, [events, calendarDays]);

  const handleEventClick = (info: any) => {
    if (info.event.extendedProps?.isSpecialDay) {
      const cd: CalendarDayItem = info.event.extendedProps.calendarDay;
      setSelectedCalendarDay(cd);
      setDayDate(typeof cd.date === "string" ? cd.date.split("T")[0] : new Date(cd.date).toISOString().split("T")[0]);
      setDayType(cd.type);
      setDayTitle(cd.title);
      setDayDescription(cd.description || "");
      setDayError(null);
      setCalendarDayModalOpen(true);
      return;
    }

    if (info.event.extendedProps) {
      const props = info.event.extendedProps as CalendarEventDetail;
      setSelectedEvent(props);
      setAdminEditMode(false);
      setAdminStatus((props.status as AttendanceStatus) || AttendanceStatus.PRESENT);
      if (props.startTimestamp) {
        const d = new Date(props.startTimestamp);
        setAdminStartTime(d.toTimeString().slice(0, 5));
      }
      if (props.endTimestamp) {
        const d = new Date(props.endTimestamp);
        setAdminEndTime(d.toTimeString().slice(0, 5));
      } else {
        setAdminEndTime("18:00");
      }
      setAdminNote("");
      setAdminActionError(null);
    }
  };

  // Save / Update Calendar Day (Admin & Coordinator)
  const handleSaveCalendarDay = async (e: React.FormEvent) => {
    e.preventDefault();
    setDayActionLoading(true);
    setDayError(null);

    try {
      const res = await apiClient("/api/calendar/days", {
        method: "POST",
        body: JSON.stringify({
          date: dayDate,
          type: dayType,
          title: dayTitle,
          description: dayDescription,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save calendar day.");

      await loadCalendarDays();
      setCalendarDayModalOpen(false);
      setSelectedCalendarDay(null);
    } catch (err: any) {
      setDayError(err.message);
    } finally {
      setDayActionLoading(false);
    }
  };

  // Delete Calendar Day (Admin & Coordinator)
  const handleDeleteCalendarDay = async (id: string) => {
    if (!confirm("Are you sure you want to remove this calendar day?")) return;
    setDayActionLoading(true);
    try {
      const res = await apiClient(`/api/calendar/days?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete.");
      }
      await loadCalendarDays();
      setCalendarDayModalOpen(false);
      setSelectedCalendarDay(null);
    } catch (err: any) {
      setDayError(err.message);
    } finally {
      setDayActionLoading(false);
    }
  };

  // Admin Change Attendance directly
  const handleAdminSaveAttendance = async () => {
    if (!selectedEvent) return;
    setAdminActionLoading(true);
    setAdminActionError(null);

    try {
      const workDate = selectedEvent.startTimestamp
        ? new Date(selectedEvent.startTimestamp).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0];

      const startTimestamp = new Date(`${workDate}T${adminStartTime}:00Z`).toISOString();
      const endTimestamp = adminEndTime ? new Date(`${workDate}T${adminEndTime}:00Z`).toISOString() : null;

      const res = await apiClient("/api/attendance/admin-change", {
        method: "POST",
        body: JSON.stringify({
          attendanceId: selectedEvent.attendanceId,
          status: adminStatus,
          startTimestamp,
          endTimestamp,
          note: adminNote,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update attendance.");

      await loadEvents();
      setSelectedEvent(null);
      setAdminEditMode(false);
    } catch (err: any) {
      setAdminActionError(err.message);
    } finally {
      setAdminActionLoading(false);
    }
  };

  // Admin Approve / Reject Correction Request
  const handleReviewCorrection = async (id: string, status: "APPROVED" | "REJECTED") => {
    try {
      const res = await apiClient(`/api/attendance/corrections/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await Promise.all([loadEvents(), loadCorrections()]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Controls & Legend Bar */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Filter className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-700">Filter Department:</span>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="text-xs h-9 rounded-md border border-slate-300 px-3 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Admin Attendance Correction Requests Pill */}
            {isAdmin && corrections.length > 0 && (
              <Button
                size="sm"
                onClick={() => setCorrectionsModalOpen(true)}
                className="bg-amber-500 hover:bg-amber-600 text-white text-xs gap-1.5 shadow-sm font-semibold"
              >
                <AlertCircle className="h-3.5 w-3.5" />
                Correction Requests ({corrections.length})
              </Button>
            )}

            {/* Admin / Coordinator Add Schedule Day Button */}
            {canManageDays && (
              <Button
                size="sm"
                onClick={() => {
                  setSelectedCalendarDay(null);
                  setDayDate(new Date().toISOString().split("T")[0]);
                  setDayType(CalendarDayType.HOLIDAY);
                  setDayTitle("");
                  setDayDescription("");
                  setDayError(null);
                  setCalendarDayModalOpen(true);
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5 shadow-sm font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                Set Schedule Day (Holiday/Half-Day/Off)
              </Button>
            )}
          </div>
        </CardContent>

        {/* Schedule & Attendance Visual Indicator Legend */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs font-medium text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-slate-400 font-bold uppercase text-[10px]">Attendance:</span>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block" />
              <span>Present</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500 inline-block" />
              <span>Late</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500 inline-block" />
              <span>In Progress</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500 inline-block" />
              <span>Absent</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="text-slate-400 font-bold uppercase text-[10px]">Special Schedule:</span>
            <div className="flex items-center gap-1">
              <span>🌴</span>
              <span className="font-semibold text-rose-700">Holiday</span>
            </div>
            <div className="flex items-center gap-1">
              <span>⏳</span>
              <span className="font-semibold text-amber-700">Half Day</span>
            </div>
            <div className="flex items-center gap-1">
              <span>💼</span>
              <span className="font-semibold text-blue-700">Extra Work Day</span>
            </div>
            <div className="flex items-center gap-1">
              <span>☕</span>
              <span className="font-semibold text-slate-700">Working Off Day</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Main FullCalendar Component */}
      <Card className="border-slate-200 shadow-sm p-6 bg-white overflow-x-auto">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek,timeGridDay",
          }}
          events={allCalendarEvents}
          eventClick={handleEventClick}
          height="auto"
          dayMaxEvents={4}
          editable={false}
          selectable={false}
        />
      </Card>

      {/* 1. Special Calendar Day Modal (Holiday / Half Day / Extra Work / Working Off Day) */}
      {calendarDayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-blue-600" />
                {selectedCalendarDay ? "Edit Special Schedule Day" : "Set Special Schedule Day"}
              </h3>
              <button
                onClick={() => setCalendarDayModalOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCalendarDay} className="p-6 space-y-4 text-xs">
              {dayError && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700">
                  <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0" />
                  <span>{dayError}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date</label>
                <Input
                  type="date"
                  value={dayDate}
                  onChange={(e) => setDayDate(e.target.value)}
                  required
                  disabled={!canManageDays}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Day Classification</label>
                <select
                  value={dayType}
                  onChange={(e) => setDayType(e.target.value as CalendarDayType)}
                  className="w-full h-9 rounded-md border border-slate-300 px-3 py-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                  disabled={!canManageDays}
                >
                  <option value={CalendarDayType.HOLIDAY}>🌴 Holiday (Company Holiday / Public Holiday)</option>
                  <option value={CalendarDayType.HALF_DAY}>⏳ Half Day (Reduced Work Hours)</option>
                  <option value={CalendarDayType.EXTRA_WORK_DAY}>💼 Extra Work Day (Compensatory / Weekend Sprint)</option>
                  <option value={CalendarDayType.WORKING_OFF_DAY}>☕ Working Off Day (Scheduled Non-Working Day)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Title / Occasion</label>
                <Input
                  type="text"
                  placeholder="e.g. National Day, Half Day Before Festival, Special Saturday"
                  value={dayTitle}
                  onChange={(e) => setDayTitle(e.target.value)}
                  required
                  disabled={!canManageDays}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Description (Optional)</label>
                <Textarea
                  rows={2}
                  placeholder="Operational details or guidelines for staff..."
                  value={dayDescription}
                  onChange={(e) => setDayDescription(e.target.value)}
                  disabled={!canManageDays}
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                {selectedCalendarDay && canManageDays && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteCalendarDay(selectedCalendarDay.id)}
                    disabled={dayActionLoading}
                    className="gap-1 bg-rose-600 hover:bg-rose-700 text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                )}
                <div className="flex gap-2 ml-auto">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCalendarDayModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  {canManageDays && (
                    <Button
                      type="submit"
                      size="sm"
                      disabled={dayActionLoading}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                    >
                      {dayActionLoading ? "Saving..." : "Save Day"}
                    </Button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Admin Review Pending Correction Requests Modal */}
      {correctionsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90vh] rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-amber-600" />
                Staff Attendance Correction Requests ({corrections.length})
              </h3>
              <button
                onClick={() => setCorrectionsModalOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {corrections.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs">
                  No pending correction requests at this time.
                </div>
              ) : (
                corrections.map((corr) => (
                  <div
                    key={corr.id}
                    className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-800 text-sm">{corr.user.name}</span>
                        <span className="text-slate-400 text-[11px] block">{corr.user.email}</span>
                      </div>
                      <Badge variant="warning">Pending Review</Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 bg-white p-3 rounded-lg border border-slate-200">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Requested Date</span>
                        <span className="font-semibold text-slate-700">{formatDate(corr.requestedDate)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Requested Hours</span>
                        <span className="font-semibold text-slate-700">
                          {new Date(corr.requestedStartTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          {" - "}
                          {corr.requestedEndTime
                            ? new Date(corr.requestedEndTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                            : "End of Day"}
                        </span>
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px]">Reason</span>
                      <p className="text-slate-700 italic mt-0.5">&ldquo;{corr.reason}&rdquo;</p>
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleReviewCorrection(corr.id, "REJECTED")}
                        className="text-xs bg-rose-600 hover:bg-rose-700 text-white"
                      >
                        Reject Request
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleReviewCorrection(corr.id, "APPROVED")}
                        className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve & Apply
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end p-4 bg-slate-50 border-t border-slate-100">
              <Button size="sm" variant="outline" onClick={() => setCorrectionsModalOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Detail & Admin Attendance Change Dialog on Attendance Event Click */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-blue-600" />
                Attendance Session Details
              </h3>
              <button
                onClick={() => setSelectedEvent(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-400" />
                  <span className="font-semibold text-slate-800">{selectedEvent.userName}</span>
                </div>
                <Badge
                  variant={
                    selectedEvent.status === "PRESENT"
                      ? "success"
                      : selectedEvent.status === "LATE"
                      ? "warning"
                      : selectedEvent.status === "ABSENT"
                      ? "destructive"
                      : "info"
                  }
                >
                  {selectedEvent.status}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">Department:</span>
                  <p className="font-medium text-slate-800 mt-0.5">{selectedEvent.department}</p>
                </div>
                <div>
                  <span className="text-slate-500">Email:</span>
                  <p className="font-medium text-slate-800 mt-0.5 truncate">{selectedEvent.userEmail}</p>
                </div>
              </div>

              {!adminEditMode ? (
                <>
                  <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div>
                      <span className="text-slate-500">Clock In:</span>
                      <p className="font-bold text-slate-800 mt-0.5">
                        {new Date(selectedEvent.startTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Clock Out:</span>
                      <p className="font-bold text-slate-800 mt-0.5">
                        {selectedEvent.endTimestamp
                          ? new Date(selectedEvent.endTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                          : "In Progress"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-500">Total Duration:</span>
                    <span className="font-bold text-blue-600">
                      {formatDuration(selectedEvent.durationMinutes)}
                    </span>
                  </div>

                  {selectedEvent.isLate && (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 font-medium">
                      Late arrival recorded: {selectedEvent.lateMinutes} minutes past work schedule.
                    </div>
                  )}

                  {/* Admin Change Attendance Action Button */}
                  {isAdmin && (
                    <div className="pt-2">
                      <Button
                        size="sm"
                        onClick={() => setAdminEditMode(true)}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5 shadow-sm font-semibold"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Admin: Change / Correct This Attendance
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                /* Admin Edit Form */
                <div className="space-y-3 bg-blue-50/60 p-4 rounded-xl border border-blue-200 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>Admin Attendance Correction</span>
                    <Badge variant="default">Admin Only</Badge>
                  </div>

                  {adminActionError && (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-rose-700">
                      {adminActionError}
                    </div>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Status Override</label>
                    <select
                      value={adminStatus}
                      onChange={(e) => setAdminStatus(e.target.value as AttendanceStatus)}
                      className="w-full h-8 rounded border border-slate-300 px-2 py-0.5 bg-white text-xs"
                    >
                      <option value={AttendanceStatus.PRESENT}>PRESENT</option>
                      <option value={AttendanceStatus.LATE}>LATE</option>
                      <option value={AttendanceStatus.HALF_DAY}>HALF_DAY</option>
                      <option value={AttendanceStatus.ABSENT}>ABSENT</option>
                      <option value={AttendanceStatus.INCOMPLETE}>INCOMPLETE</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Clock In Time</label>
                      <Input
                        type="time"
                        value={adminStartTime}
                        onChange={(e) => setAdminStartTime(e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Clock Out Time</label>
                      <Input
                        type="time"
                        value={adminEndTime}
                        onChange={(e) => setAdminEndTime(e.target.value)}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Correction Note / Reason</label>
                    <Input
                      type="text"
                      placeholder="e.g. Approved manual correction / biometric error"
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setAdminEditMode(false)}
                      disabled={adminActionLoading}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleAdminSaveAttendance}
                      disabled={adminActionLoading}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                    >
                      {adminActionLoading ? "Saving Changes..." : "Save Correction"}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end p-4 bg-slate-50 border-t border-slate-100">
              <Button size="sm" variant="outline" onClick={() => setSelectedEvent(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
