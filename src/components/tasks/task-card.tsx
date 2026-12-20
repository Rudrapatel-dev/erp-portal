import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, User, Clock, MessageSquare, AlertCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { TaskPriority, TaskStatus } from "@/types/prisma-enums";

interface TaskCardProps {
  task: {
    id: string;
    title: string;
    description: string;
    priority: TaskPriority;
    status: TaskStatus;
    dueDate?: string | null;
    department?: { name: string } | null;
    assignedTo?: { name: string } | null;
    estimatedDurationHours?: number | null;
    _count?: { comments: number };
  };
  onClick?: () => void;
}

const priorityStyles: Record<TaskPriority, { variant: "destructive" | "warning" | "info" | "secondary"; label: string }> = {
  URGENT: { variant: "destructive", label: "Urgent" },
  HIGH: { variant: "warning", label: "High" },
  MEDIUM: { variant: "info", label: "Medium" },
  LOW: { variant: "secondary", label: "Low" },
};

const statusStyles: Record<TaskStatus, { variant: "default" | "warning" | "info" | "success" | "secondary" | "purple"; label: string }> = {
  AVAILABLE: { variant: "info", label: "Available" },
  ASSIGNED: { variant: "secondary", label: "Assigned" },
  IN_PROGRESS: { variant: "warning", label: "In Progress" },
  SUBMITTED_FOR_REVIEW: { variant: "purple", label: "In Review" },
  COMPLETED: { variant: "success", label: "Completed" },
  CANCELLED: { variant: "secondary", label: "Cancelled" },
};

export function TaskCard({ task, onClick }: TaskCardProps) {
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "COMPLETED";

  return (
    <Card
      onClick={onClick}
      className="hover:border-blue-400 hover:shadow-md transition-all cursor-pointer border-slate-200"
    >
      <CardContent className="p-4 space-y-3">
        {/* Header Tags */}
        <div className="flex items-center justify-between gap-2">
          <Badge variant={priorityStyles[task.priority].variant} className="text-[10px] py-0 px-2 font-semibold">
            {priorityStyles[task.priority].label}
          </Badge>
          <Badge variant={statusStyles[task.status].variant} className="text-[10px] py-0 px-2 font-semibold">
            {statusStyles[task.status].label}
          </Badge>
        </div>

        {/* Title & Preview */}
        <div>
          <h4 className="text-sm font-bold text-slate-800 line-clamp-1 hover:text-blue-600 transition-colors">
            {task.title}
          </h4>
          <p className="text-xs text-slate-500 line-clamp-2 mt-1">
            {task.description}
          </p>
        </div>

        {/* Footer Meta */}
        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 truncate max-w-[140px]">
            <User className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
            <span className="truncate">{task.assignedTo ? task.assignedTo.name : "Unassigned"}</span>
          </div>

          <div className="flex items-center gap-2">
            {task.dueDate && (
              <span className={`flex items-center gap-1 font-medium ${isOverdue ? "text-rose-600" : "text-slate-500"}`}>
                {isOverdue && <AlertCircle className="h-3 w-3" />}
                {formatDate(task.dueDate)}
              </span>
            )}
            {task._count?.comments ? (
              <span className="flex items-center gap-1 text-slate-400">
                <MessageSquare className="h-3 w-3" />
                {task._count.comments}
              </span>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
