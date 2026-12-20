"use client";

import React, { useState, useEffect } from "react";
import { TaskKanban } from "@/components/tasks/task-kanban";
import { TaskCard } from "@/components/tasks/task-card";
import { TaskCreateDialog } from "@/components/tasks/task-create-dialog";
import { TaskDetailDialog } from "@/components/tasks/task-detail-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  LayoutList,
  Kanban,
  Search,
  Filter,
  Plus,
  CheckSquare,
  Clock,
  Sparkles,
} from "lucide-react";
import { TaskPriority, TaskStatus, Role } from "@/types/prisma-enums";
import Link from "next/link";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/context/auth-context";

export default function TasksPage() {
  const { user: authUser } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const currentUser = authUser;

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const url = new URL("/api/tasks", window.location.origin);
      if (search) url.searchParams.set("search", search);
      if (statusFilter) url.searchParams.set("status", statusFilter);
      if (priorityFilter) url.searchParams.set("priority", priorityFilter);

      const tasksRes = await apiClient(url.pathname + url.search);
      const tasksData = await tasksRes.json();

      if (tasksData.tasks) setTasks(tasksData.tasks);
    } catch (err) {
      console.error("Failed to load tasks:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [search, statusFilter, priorityFilter]);

  const canCreate =
    currentUser && (currentUser.role === Role.ADMIN || currentUser.role === Role.COORDINATOR);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Task Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track sprints, workflow progression, reviews, and deliverables across departments.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/self-assign"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
            Self-Assign Pool
          </Link>

          {canCreate && (
            <Button
              onClick={() => setCreateDialogOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1.5 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Create Task
            </Button>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative min-w-[200px]">
            <Search className="h-4 w-4 absolute left-3 top-3 text-slate-400" />
            <Input
              placeholder="Search task title or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-lg border border-slate-300 px-3 bg-white"
          >
            <option value="">All Statuses</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="SUBMITTED_FOR_REVIEW">Under Review</option>
            <option value="COMPLETED">Completed</option>
            <option value="AVAILABLE">Available</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-10 rounded-lg border border-slate-300 px-3 bg-white"
          >
            <option value="">All Priorities</option>
            <option value={TaskPriority.URGENT}>Urgent</option>
            <option value={TaskPriority.HIGH}>High</option>
            <option value={TaskPriority.MEDIUM}>Medium</option>
            <option value={TaskPriority.LOW}>Low</option>
          </select>
        </div>

        {/* View Switcher Toggle */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
          <button
            onClick={() => setViewMode("kanban")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold text-xs transition-colors ${
              viewMode === "kanban"
                ? "bg-white text-blue-600 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Kanban className="h-3.5 w-3.5" />
            Kanban
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold text-xs transition-colors ${
              viewMode === "list"
                ? "bg-white text-blue-600 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <LayoutList className="h-3.5 w-3.5" />
            List
          </button>
        </div>
      </div>

      {/* Task Content: Kanban or List */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-sm">Loading task workspace...</div>
      ) : viewMode === "kanban" ? (
        <TaskKanban tasks={tasks} onSelectTask={(task) => setSelectedTaskId(task.id)} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tasks.length === 0 ? (
            <div className="col-span-full text-center py-12 text-slate-400 bg-white rounded-xl border border-slate-200">
              No tasks found matching the criteria.
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onClick={() => setSelectedTaskId(task.id)}
              />
            ))
          )}
        </div>
      )}

      {/* Dialogs */}
      {canCreate && (
        <TaskCreateDialog
          isOpen={createDialogOpen}
          onClose={() => setCreateDialogOpen(false)}
          onTaskCreated={fetchTasks}
        />
      )}

      {currentUser && (
        <TaskDetailDialog
          taskId={selectedTaskId}
          currentUser={currentUser}
          onClose={() => setSelectedTaskId(null)}
          onTaskUpdated={fetchTasks}
        />
      )}
    </div>
  );
}
