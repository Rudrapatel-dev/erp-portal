"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Clock,
  CheckSquare,
  Sparkles,
  Calendar,
  BarChart3,
  Users,
  ShieldAlert,
  LogOut,
  Building2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Role } from "@/types/prisma-enums";
import { apiClient, clearAuthSession } from "@/lib/api-client";

interface SidebarProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    department?: string | null;
  };
  onCloseMobile?: () => void;
}

export function Sidebar({ user, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await apiClient("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      // Clear ONLY this tab's session
      clearAuthSession();
      router.push("/login");
    }
  };

  const navItems = [
    {
      title: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      allowedRoles: [Role.ADMIN, Role.COORDINATOR, Role.EMPLOYEE, Role.INTERN],
    },
    {
      title: "Attendance",
      href: "/attendance",
      icon: Clock,
      allowedRoles: [Role.ADMIN, Role.COORDINATOR, Role.EMPLOYEE, Role.INTERN],
    },
    {
      title: "My Tasks",
      href: "/tasks",
      icon: CheckSquare,
      allowedRoles: [Role.ADMIN, Role.COORDINATOR, Role.EMPLOYEE, Role.INTERN],
    },
    {
      title: "Self Assign",
      href: "/self-assign",
      icon: Sparkles,
      allowedRoles: [Role.ADMIN, Role.COORDINATOR, Role.EMPLOYEE, Role.INTERN],
      badge: "Pool",
    },
    {
      title: "Attendance Calendar",
      href: "/calendar",
      icon: Calendar,
      allowedRoles: [Role.ADMIN, Role.COORDINATOR, Role.EMPLOYEE, Role.INTERN],
    },
    {
      title: "Reports & Analytics",
      href: "/reports",
      icon: BarChart3,
      allowedRoles: [Role.ADMIN, Role.COORDINATOR],
    },
    {
      title: "User Management",
      href: "/users",
      icon: Users,
      allowedRoles: [Role.ADMIN],
    },
  ];

  const visibleItems = navItems.filter((item) => item.allowedRoles.includes(user.role));

  const roleBadgeVariants: Record<Role, "default" | "warning" | "info" | "purple"> = {
    ADMIN: "default",
    COORDINATOR: "warning",
    EMPLOYEE: "info",
    INTERN: "purple",
  };

  return (
    <aside className="w-64 bg-navy-950 text-slate-100 flex flex-col h-screen border-r border-slate-800 shadow-xl select-none">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
          <Building2 className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-bold text-base tracking-wide text-white">ERP Portal</h1>
          <p className="text-xs text-slate-400">Enterprise Suite</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Menu
        </div>
        {visibleItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={cn(
                "flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all group",
                isActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                  : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={cn(
                    "h-4 w-4 transition-colors",
                    isActive ? "text-white" : "text-slate-400 group-hover:text-white"
                  )}
                />
                <span>{item.title}</span>
              </div>
              {item.badge && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Profile Card */}
      <div className="p-4 border-t border-slate-800 bg-navy-900/50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="h-9 w-9 rounded-full bg-slate-700 flex items-center justify-center font-bold text-white text-sm">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-white truncate">{user.name}</p>
              <Badge variant={roleBadgeVariants[user.role]} className="text-[10px] py-0 px-2 mt-0.5">
                {user.role}
              </Badge>
            </div>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium text-rose-400 hover:text-white hover:bg-rose-500/20 rounded-md transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
