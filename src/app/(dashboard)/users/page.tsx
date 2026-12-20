"use client";

import React, { useEffect } from "react";
import { useAuth } from "@/context/auth-context";
import { UserListTable } from "@/components/users/user-list-table";
import { Role } from "@/types/prisma-enums";
import { useRouter } from "next/navigation";
import { Shield } from "lucide-react";

export default function UsersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user && user.role !== Role.ADMIN) {
      router.push("/dashboard");
    }
  }, [user, loading, router]);

  if (!user || user.role !== Role.ADMIN) return null;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">User Management</h1>
            <span className="flex items-center gap-1 text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
              <Shield className="h-3 w-3" /> Admin Protected
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Create, update profiles, reassign roles and departments, activate or deactivate enterprise accounts.
          </p>
        </div>
      </div>

      <UserListTable />
    </div>
  );
}
