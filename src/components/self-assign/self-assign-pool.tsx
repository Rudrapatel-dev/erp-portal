"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Sparkles,
  Search,
  Filter,
  CheckCircle,
  RotateCcw,
  Clock,
  Calendar,
  Building,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import { TaskPriority, Role } from "@/types/prisma-enums";
import { apiClient } from "@/lib/api-client";

interface SelfAssignPoolProps {
  currentUser: {
    id: string;
    role: Role;
    name: string;
  };
}

export function SelfAssignPool({ currentUser }: SelfAssignPoolProps) {
  const [availableTasks, setAvailableTasks] = useState<any[]>([]);
  const [myClaimedTasks, setMyClaimedTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>("");
  const [priorityFilter, setPriorityFilter] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"available" | "claimed">("available");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const fetchPool = async () => {
    setLoading(true);
    try {
      const url = new URL("/api/tasks/self-assign", window.location.origin);
      if (search) url.searchParams.set("search", search);
      if (priorityFilter) url.searchParams.set("priority", priorityFilter);

      const res = await apiClient(url.pathname + url.search);
      const data = await res.json();
      if (res.ok) {
        setAvailableTasks(data.availableTasks || []);
        setMyClaimedTasks(data.myClaimedTasks || []);
      }
    } catch (err) {
      console.error("Failed to load pool:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPool();
  }, [search, priorityFilter]);

  const handleClaim = async (taskId: string) => {
    setActionLoadingId(taskId);
    setNotification(null);
    try {
      const res = await apiClient("/api/tasks/claim", {
        method: "POST",
        body: JSON.stringify({ taskId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to claim task.");
      }
      setNotification({ message: data.message, type: "success" });
      await fetchPool();
      setActiveTab("claimed");
    } catch (err: any) {
      setNotification({ message: err.message, type: "error" });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRelease = async (taskId: string) => {
    setActionLoadingId(taskId);
    setNotification(null);
    try {
      const res = await apiClient("/api/tasks/release", {
        method: "POST",
        body: JSON.stringify({ taskId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to release task.");
      }
      setNotification({ message: data.message, type: "success" });
      await fetchPool();
    } catch (err: any) {
      setNotification({ message: err.message, type: "error" });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleComplete = async (taskId: string) => {
    setActionLoadingId(taskId);
    setNotification(null);
    try {
      const res = await apiClient(`/api/tasks/${taskId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "COMPLETED" }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to complete task.");
      }
      setNotification({ message: "Task marked as completed successfully!", type: "success" });
      await fetchPool();
    } catch (err: any) {
      setNotification({ message: err.message, type: "error" });
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-navy-900 rounded-2xl p-6 text-white shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-400/30">
              <Sparkles className="h-5 w-5" />
            </span>
            <h2 className="text-xl font-bold">Self-Assignment Marketplace</h2>
          </div>
          <p className="text-xs text-slate-300 max-w-xl">
            Pick up high-impact tasks from the open pool. Atomic locking guarantees single claimant ownership with immediate assignment to your queue.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-navy-950/60 p-1.5 rounded-xl border border-slate-700 text-xs">
          <button
            onClick={() => setActiveTab("available")}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              activeTab === "available"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Available Pool ({availableTasks.length})
          </button>
          <button
            onClick={() => setActiveTab("claimed")}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              activeTab === "claimed"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-300 hover:text-white"
            }`}
          >
            My Claimed ({myClaimedTasks.length})
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between border ${
            notification.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === "success" ? (
              <CheckCircle className="h-4 w-4 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-600" />
            )}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-600">
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      {activeTab === "available" && (
        <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 absolute left-3 top-3 text-slate-400" />
            <Input
              placeholder="Search available tasks by title or keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="text-xs h-10 rounded-lg border border-slate-300 px-3 bg-white"
            >
              <option value="">All Priorities</option>
              <option value={TaskPriority.URGENT}>Urgent</option>
              <option value={TaskPriority.HIGH}>High</option>
              <option value={TaskPriority.MEDIUM}>Medium</option>
              <option value={TaskPriority.LOW}>Low</option>
            </select>
          </div>
        </div>
      )}

      {/* Content Grid */}
      {loading ? (
        <div className="text-center py-16 text-slate-400 text-sm">Loading self-assignment pool...</div>
      ) : activeTab === "available" ? (
        availableTasks.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-slate-200 p-8 space-y-2">
            <Sparkles className="h-8 w-8 text-slate-300 mx-auto" />
            <h4 className="font-bold text-slate-700 text-base">No tasks currently in the pool</h4>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Check back soon! Supervisors and Admins regularly post open tasks to the pool.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableTasks.map((task) => (
              <Card key={task.id} className="border-slate-200 hover:shadow-md transition-all flex flex-col justify-between">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <Badge variant="warning" className="text-[10px] py-0 px-2 font-semibold">
                      {task.priority}
                    </Badge>
                    {task.department && (
                      <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                        <Building className="h-3 w-3" />
                        {task.department.name}
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-900 text-sm line-clamp-1">{task.title}</h4>
                    <p className="text-xs text-slate-500 line-clamp-3 mt-1.5 leading-relaxed">
                      {task.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>Due: {formatDate(task.dueDate)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>{task.estimatedDurationHours ? `${task.estimatedDurationHours}h` : "Flexible"}</span>
                    </div>
                  </div>

                  <Button
                    onClick={() => handleClaim(task.id)}
                    disabled={actionLoadingId === task.id}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold gap-1.5 shadow-sm"
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    {actionLoadingId === task.id ? "Securing Task..." : "Claim This Task"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : myClaimedTasks.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-slate-200 p-8 space-y-2">
          <Clock className="h-8 w-8 text-slate-300 mx-auto" />
          <h4 className="font-bold text-slate-700 text-base">No tasks claimed yet</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Browse the Available Pool tab to claim tasks and build your contribution record.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {myClaimedTasks.map((task) => (
            <Card key={task.id} className="border-slate-200 hover:shadow-md transition-all flex flex-col justify-between">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <Badge variant="default" className="text-[10px] py-0 px-2 font-semibold">
                    {task.status}
                  </Badge>
                  <span className="text-[10px] text-slate-400 font-medium">
                    Claimed {formatDate(task.claimedAt)}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 text-sm line-clamp-1">{task.title}</h4>
                  <p className="text-xs text-slate-500 line-clamp-3 mt-1.5 leading-relaxed">
                    {task.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-500">
                    Due: {formatDate(task.dueDate)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {task.status !== "COMPLETED" && (
                      <Button
                        size="sm"
                        onClick={() => handleComplete(task.id)}
                        disabled={actionLoadingId === task.id}
                        className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1 shadow-sm font-semibold"
                      >
                        <CheckCircle className="h-3 w-3" />
                        {actionLoadingId === task.id ? "Completing..." : "Complete Task"}
                      </Button>
                    )}
                    {task.status !== "COMPLETED" && task.status !== "SUBMITTED_FOR_REVIEW" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRelease(task.id)}
                        disabled={actionLoadingId === task.id}
                        className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 gap-1"
                      >
                        <RotateCcw className="h-3 w-3" />
                        {actionLoadingId === task.id ? "Releasing..." : "Release"}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
