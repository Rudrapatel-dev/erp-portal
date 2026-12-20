"use client";

import React from "react";
import { useAuth } from "@/context/auth-context";
import { SelfAssignPool } from "@/components/self-assign/self-assign-pool";

export default function SelfAssignPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-6">
      <SelfAssignPool
        currentUser={{
          id: user.id,
          role: user.role as any,
          name: user.name,
        }}
      />
    </div>
  );
}
