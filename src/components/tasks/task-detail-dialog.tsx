"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  X,
  Calendar,
  Clock,
  User,
  Building,
  CheckCircle2,
  Send,
  MessageSquare,
  History,
  AlertCircle,
  Trash2,
} from "lucide-react";
import { formatDate, formatDuration } from "@/lib/utils";
import { TaskStatus, Role } from "@/types/prisma-enums";
import { apiClient } from "@/lib/api-client";

interface TaskDetailProps {
  taskId: string | null;
  currentUser: {
    id: string;
    role: Role;
    name: string;
  };
  onClose: () => void;
  onTaskUpdated?: () => void;
}

export function TaskDetailDialog({ taskId, currentUser, onClose, onTaskUpdated }: TaskDetailProps) {
  const [task, setTask] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [newComment, setNewComment] = useState<string>("");
  const [submissionNotes, setSubmissionNotes] = useState<string>("");
  const [actualHours, setActualHours] = useState<string>("");
  const [reviewNotes, setReviewNotes] = useState<string>("");
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTask = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const res = await apiClient(`/api/tasks/${taskId}`);
      const data = await res.json();
      if (res.ok) {
        setTask(data.task);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTask();
  }, [taskId]);

  if (!taskId) return null;

  const handleStatusUpdate = async (newStatus: TaskStatus) => {
    setActionLoading(true);
    setError(null);
    try {
      const res = await apiClient(`/api/tasks/${taskId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: newStatus,
          submissionNotes: submissionNotes || undefined,
          reviewNotes: reviewNotes || undefined,
          actualDurationHours: actualHours ? parseFloat(actualHours) : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");

      await fetchTask();
      if (onTaskUpdated) onTaskUpdated();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setActionLoading(true);
    try {
      const res = await apiClient(`/api/tasks/${taskId}/comments`, {
        method: "POST",
        body: JSON.stringify({ comment: newComment }),
      });
      if (res.ok) {
        setNewComment("");
        await fetchTask();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!confirm("Are you sure you want to delete this task? This action cannot be undone.")) return;
    setActionLoading(true);
    try {
      const res = await apiClient(`/api/tasks/${taskId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete task");

      if (onTaskUpdated) onTaskUpdated();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const isAssignee = task && task.assignedToId === currentUser.id;
  const isElevated = currentUser.role === Role.ADMIN || currentUser.role === Role.COORDINATOR;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-xl bg-white shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Task Details
            </span>
            <h3 className="font-bold text-slate-800 text-base">{task?.title || "Loading..."}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200/50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="text-center py-12 text-slate-400 text-sm">Loading task details...</div>
          ) : task ? (
            <>
              {error && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Status & Priority Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Status:</span>
                  <Badge variant="default" className="text-xs">
                    {task.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Priority:</span>
                  <Badge variant="warning" className="text-xs">
                    {task.priority}
                  </Badge>
                </div>
                {task.department && (
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Building className="h-3.5 w-3.5 text-slate-400" />
                    <span>{task.department.name}</span>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Description
                </h5>
                <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
                  {task.description}
                </p>
              </div>

              {/* Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium">Assigned To</span>
                  <span className="font-bold text-slate-800 mt-0.5 block truncate">
                    {task.assignedTo ? task.assignedTo.name : "Unassigned"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Created By</span>
                  <span className="font-bold text-slate-800 mt-0.5 block truncate">
                    {task.createdBy?.name || "System"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Due Date</span>
                  <span className="font-bold text-slate-800 mt-0.5 block">
                    {formatDate(task.dueDate)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Est. Duration</span>
                  <span className="font-bold text-slate-800 mt-0.5 block">
                    {task.estimatedDurationHours ? `${task.estimatedDurationHours} hrs` : "N/A"}
                  </span>
                </div>
              </div>

              {/* Action Controls for Assignee / Coordinator */}
              <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100 space-y-3">
                <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Update Progress & Status
                </h5>

                {isAssignee && task.status === TaskStatus.ASSIGNED && (
                  <Button
                    size="sm"
                    onClick={() => handleStatusUpdate(TaskStatus.IN_PROGRESS)}
                    disabled={actionLoading}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Start Working (Set In Progress)
                  </Button>
                )}

                {isAssignee && task.status === TaskStatus.IN_PROGRESS && (
                  <div className="space-y-3">
                    <Input
                      type="number"
                      placeholder="Actual duration in hours (e.g. 3.5)"
                      value={actualHours}
                      onChange={(e) => setActualHours(e.target.value)}
                    />
                    <Textarea
                      rows={2}
                      placeholder="Submission notes: Work done, links, summary..."
                      value={submissionNotes}
                      onChange={(e) => setSubmissionNotes(e.target.value)}
                    />
                    <Button
                      size="sm"
                      onClick={() => handleStatusUpdate(TaskStatus.SUBMITTED_FOR_REVIEW)}
                      disabled={actionLoading}
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      Submit for Review
                    </Button>
                  </div>
                )}

                {isElevated && task.status === TaskStatus.SUBMITTED_FOR_REVIEW && (
                  <div className="space-y-3">
                    <Textarea
                      rows={2}
                      placeholder="Review notes / feedback..."
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleStatusUpdate(TaskStatus.COMPLETED)}
                        disabled={actionLoading}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        Approve & Mark Completed
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleStatusUpdate(TaskStatus.IN_PROGRESS)}
                        disabled={actionLoading}
                      >
                        Request Changes
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Comments Section */}
              <div className="space-y-3">
                <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Discussion ({task.comments?.length || 0})
                </h5>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <Input
                    placeholder="Add a comment or question..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                  <Button type="submit" size="sm" disabled={actionLoading || !newComment.trim()}>
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </form>

                <div className="space-y-2.5 max-h-48 overflow-y-auto">
                  {task.comments?.map((c: any) => (
                    <div key={c.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-800">{c.user.name}</span>
                        <span className="text-slate-400 text-[10px]">{formatDate(c.createdAt)}</span>
                      </div>
                      <p className="text-slate-600">{c.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 bg-slate-50 border-t border-slate-100">
          <div>
            {isElevated && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDeleteTask}
                disabled={actionLoading}
                className="text-xs gap-1.5 bg-rose-600 hover:bg-rose-700 text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Task
              </Button>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
