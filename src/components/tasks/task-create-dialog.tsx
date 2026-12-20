"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { X, Sparkles, AlertCircle } from "lucide-react";
import { TaskPriority, Role } from "@/types/prisma-enums";
import { apiClient } from "@/lib/api-client";

interface CreateTaskDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onTaskCreated?: () => void;
}

export function TaskCreateDialog({ isOpen, onClose, onTaskCreated }: CreateTaskDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.MEDIUM);
  const [departmentId, setDepartmentId] = useState("");
  const [assignedToId, setAssignedToId] = useState("");
  const [isSelfAssignPool, setIsSelfAssignPool] = useState(false);
  const [allowedRoles, setAllowedRoles] = useState("EMPLOYEE,INTERN");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [estimatedHours, setEstimatedHours] = useState("");

  const [departments, setDepartments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      apiClient("/api/departments")
        .then((r) => r.json())
        .then((d) => d.departments && setDepartments(d.departments))
        .catch(console.error);

      apiClient("/api/users")
        .then((r) => r.json())
        .then((d) => d.users && setUsers(d.users))
        .catch(console.error);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await apiClient("/api/tasks", {
        method: "POST",
        body: JSON.stringify({
          title,
          description,
          priority,
          departmentId: departmentId || null,
          assignedToId: isSelfAssignPool ? null : assignedToId || null,
          isSelfAssignPool,
          allowedRoles,
          startDate: startDate ? new Date(startDate).toISOString() : null,
          dueDate: dueDate ? new Date(dueDate).toISOString() : null,
          estimatedDurationHours: estimatedHours ? parseFloat(estimatedHours) : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create task");
      }

      if (onTaskCreated) onTaskCreated();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl max-h-[90vh] rounded-xl bg-white shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <h3 className="font-bold text-slate-800 text-base">Create New Task</h3>
          <button onClick={onClose} className="p-1 rounded-md text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700">
              <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Task Title *</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Implement user export CSV feature"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description *</label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed specifications, criteria, and objectives..."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 bg-white"
              >
                <option value={TaskPriority.LOW}>Low</option>
                <option value={TaskPriority.MEDIUM}>Medium</option>
                <option value={TaskPriority.HIGH}>High</option>
                <option value={TaskPriority.URGENT}>Urgent</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 bg-white"
              >
                <option value="">Company-Wide / Any</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Self-Assign Pool Option */}
          <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl space-y-3">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
              <input
                type="checkbox"
                checked={isSelfAssignPool}
                onChange={(e) => setIsSelfAssignPool(e.target.checked)}
                className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
              />
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-blue-600" />
                Publish to Self-Assign Pool
              </span>
            </label>
            <p className="text-[11px] text-slate-500">
              When checked, this task becomes available in the Self-Assign marketplace for eligible team members to claim.
            </p>

            {isSelfAssignPool && (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Allowed Roles to Claim</label>
                <select
                  value={allowedRoles}
                  onChange={(e) => setAllowedRoles(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-300 px-3 bg-white text-xs"
                >
                  <option value="EMPLOYEE,INTERN">Employees & Interns</option>
                  <option value="EMPLOYEE">Employees Only</option>
                  <option value="INTERN">Interns Only</option>
                  <option value="ADMIN,COORDINATOR,EMPLOYEE,INTERN">All Roles</option>
                </select>
              </div>
            )}
          </div>

          {!isSelfAssignPool && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Direct Assignee</label>
              <select
                value={assignedToId}
                onChange={(e) => setAssignedToId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 bg-white"
              >
                <option value="">Unassigned (Keep as Draft / Open)</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role} - {u.department?.name || "General"})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Due Date</label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Est. Hours</label>
              <Input
                type="number"
                placeholder="e.g. 8"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700">
              {loading ? "Creating..." : "Create Task"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
