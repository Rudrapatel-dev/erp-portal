"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { X, Shield, Lock, AlertCircle } from "lucide-react";
import { Role, UserStatus } from "@/types/prisma-enums";
import { apiClient } from "@/lib/api-client";

interface UserEditDialogProps {
  userId: string | null;
  onClose: () => void;
  onUserUpdated?: () => void;
}

export function UserEditDialog({ userId, onClose, onUserUpdated }: UserEditDialogProps) {
  const [userData, setUserData] = useState<any | null>(null);
  const [role, setRole] = useState<Role>(Role.EMPLOYEE);
  const [departmentId, setDepartmentId] = useState<string>("");
  const [status, setStatus] = useState<UserStatus>(UserStatus.ACTIVE);
  const [designation, setDesignation] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userId) {
      setLoading(true);
      Promise.all([
        apiClient(`/api/users/${userId}`).then((r) => r.json()),
        apiClient("/api/departments").then((r) => r.json()),
      ])
        .then(([userDataRes, deptsRes]) => {
          if (userDataRes.user) {
            setUserData(userDataRes);
            setRole(userDataRes.user.role);
            setDepartmentId(userDataRes.user.departmentId || "");
            setStatus(userDataRes.user.status);
            setDesignation(userDataRes.user.designation || "");
            setPhone(userDataRes.user.phone || "");
          }
          if (deptsRes.departments) setDepartments(deptsRes.departments);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [userId]);

  if (!userId) return null;

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading(true);
    setError(null);

    try {
      const res = await apiClient(`/api/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({
          role,
          departmentId: departmentId || null,
          status,
          designation,
          phone,
          newPassword: newPassword || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update user");

      if (onUserUpdated) onUserUpdated();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div>
            <h3 className="font-bold text-slate-800 text-base">
              Edit User: {userData?.user?.name || "Loading..."}
            </h3>
            <span className="text-[11px] text-slate-400">{userData?.user?.email}</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-md text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleUpdate} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700">
              <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick Metrics Bar */}
          {userData?.summary && (
            <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Attendances</span>
                <span className="font-bold text-slate-800 text-sm">
                  {userData.summary.totalAttendances}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Late Days</span>
                <span className="font-bold text-amber-600 text-sm">
                  {userData.summary.lateDays}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Tasks Completed</span>
                <span className="font-bold text-emerald-600 text-sm">
                  {userData.summary.completedTasks} / {userData.summary.totalTasks}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Assign Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 bg-white"
              >
                <option value={Role.EMPLOYEE}>Employee</option>
                <option value={Role.INTERN}>Intern</option>
                <option value={Role.COORDINATOR}>Coordinator</option>
                <option value={Role.ADMIN}>Admin</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Account Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as UserStatus)}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 bg-white"
              >
                <option value={UserStatus.ACTIVE}>Active</option>
                <option value={UserStatus.INACTIVE}>Deactivated / Inactive</option>
                <option value={UserStatus.PENDING_VERIFICATION}>Pending Verification</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 px-3 bg-white"
              >
                <option value="">Unassigned</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Designation</label>
              <Input
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-slate-500" />
              Reset Password (leave blank to keep current)
            </label>
            <Input
              type="password"
              placeholder="Enter new secure password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={onClose} disabled={actionLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={actionLoading} className="bg-blue-600 hover:bg-blue-700">
              {actionLoading ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
