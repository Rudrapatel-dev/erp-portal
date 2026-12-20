"use client";

import React from "react";
import { TaskCard } from "./task-card";
import { TaskStatus } from "@/types/prisma-enums";

interface KanbanProps {
  tasks: any[];
  onSelectTask: (task: any) => void;
}

const columns: { status: TaskStatus; label: string; headerColor: string }[] = [
  { status: TaskStatus.ASSIGNED, label: "To Do / Assigned", headerColor: "border-slate-300" },
  { status: TaskStatus.IN_PROGRESS, label: "In Progress", headerColor: "border-amber-400" },
  { status: TaskStatus.SUBMITTED_FOR_REVIEW, label: "Under Review", headerColor: "border-purple-400" },
  { status: TaskStatus.COMPLETED, label: "Completed", headerColor: "border-emerald-400" },
];

export function TaskKanban({ tasks, onSelectTask }: KanbanProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-start">
      {columns.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.status);

        return (
          <div
            key={col.status}
            className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3 min-h-[500px]"
          >
            {/* Column Header */}
            <div className={`flex items-center justify-between pb-2 border-b-2 ${col.headerColor}`}>
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                {col.label}
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border text-slate-600 shadow-xs">
                {columnTasks.length}
              </span>
            </div>

            {/* Column Task Cards */}
            <div className="space-y-3">
              {columnTasks.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-400 border border-dashed rounded-lg border-slate-200">
                  No tasks in this stage
                </div>
              ) : (
                columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onClick={() => onSelectTask(task)}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
