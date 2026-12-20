"use client";

import React from "react";
import { AttendanceCalendar } from "@/components/attendance/attendance-calendar";

export default function CalendarPage() {
  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Attendance Calendar</h1>
        <p className="text-xs text-slate-500 mt-1">
          Interactive schedule inspection powered by FullCalendar. View check-in records, working duration, and late arrivals.
        </p>
      </div>

      <AttendanceCalendar />
    </div>
  );
}
