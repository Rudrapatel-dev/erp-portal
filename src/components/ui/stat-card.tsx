import React from "react";
import { Card, CardContent } from "./card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  color?: "blue" | "emerald" | "amber" | "rose" | "indigo" | "purple";
}

const colorStyles = {
  blue: "bg-blue-50 text-blue-600 border-blue-200",
  emerald: "bg-emerald-50 text-emerald-600 border-emerald-200",
  amber: "bg-amber-50 text-amber-600 border-amber-200",
  rose: "bg-rose-50 text-rose-600 border-rose-200",
  indigo: "bg-indigo-50 text-indigo-600 border-indigo-200",
  purple: "bg-purple-50 text-purple-600 border-purple-200",
};

export function StatCard({ title, value, subtitle, icon, color = "blue" }: StatCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{value}</h3>
            {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
          </div>
          <div className={cn("p-3 rounded-xl border flex items-center justify-center", colorStyles[color])}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
