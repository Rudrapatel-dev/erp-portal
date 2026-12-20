"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { getAuthToken, getStoredUser, clearAuthSession, setAuthSession, apiClient } from "@/lib/api-client";
import { Role } from "@/types/prisma-enums";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  designation?: string | null;
  departmentId?: string | null;
  department?: { id: string; name: string } | null;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  loading: true,
  logout: async () => {},
  refreshUser: async () => null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = async (): Promise<AuthUser | null> => {
    const currentToken = getAuthToken();
    if (!currentToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return null;
    }

    try {
      const res = await apiClient<{ user: AuthUser }>("/api/auth/me");
      if (res.ok && res.data?.user) {
        setUser(res.data.user);
        setToken(currentToken);
        setAuthSession(currentToken, res.data.user);
        return res.data.user;
      } else {
        clearAuthSession();
        setUser(null);
        setToken(null);
        if (pathname && !pathname.startsWith("/login")) {
          router.push("/login");
        }
        return null;
      }
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const storedToken = getAuthToken();
    const storedUser = getStoredUser();

    if (!storedToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      if (
        pathname &&
        !pathname.startsWith("/login") &&
        !pathname.startsWith("/register") &&
        !pathname.startsWith("/forgot-password") &&
        !pathname.startsWith("/reset-password") &&
        !pathname.startsWith("/verify-email")
      ) {
        router.push("/login");
      }
      return;
    }

    if (storedUser) {
      setUser(storedUser);
      setToken(storedToken);
    }

    // Verify token with backend
    refreshUser();
  }, [pathname]);

  const logout = async () => {
    try {
      await apiClient("/api/auth/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout request error:", err);
    } finally {
      clearAuthSession();
      setUser(null);
      setToken(null);
      router.push("/login");
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
