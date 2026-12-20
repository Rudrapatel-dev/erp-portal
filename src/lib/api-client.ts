export const TOKEN_STORAGE_KEY = "erp_session_token";
export const USER_STORAGE_KEY = "erp_session_user";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): any | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: any) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    window.sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch (err) {
    console.error("Failed to write to sessionStorage:", err);
  }
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    window.sessionStorage.removeItem(USER_STORAGE_KEY);
  } catch (err) {
    console.error("Failed to clear sessionStorage:", err);
  }
}

export interface ApiClientResponse<T = any> {
  data?: T;
  error?: string;
  status: number;
  ok: boolean;
  json: () => Promise<T>;
}

export async function apiClient<T = any>(
  url: string,
  options: RequestInit = {}
): Promise<ApiClientResponse<T>> {
  const token = getAuthToken();

  const headers = new Headers(options.headers || {});

  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      // Only clear this tab's session
      clearAuthSession();
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
      return {
        status: 401,
        ok: false,
        error: "Unauthorized session",
        json: async () => ({ error: "Unauthorized session" } as any),
      };
    }

    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        status: res.status,
        ok: false,
        error: json.error || `Request failed with status ${res.status}`,
        json: async () => json as T,
      };
    }

    return {
      data: json as T,
      status: res.status,
      ok: true,
      json: async () => json as T,
    };
  } catch (err: any) {
    console.error(`apiClient network error on ${url}:`, err);
    return {
      status: 500,
      ok: false,
      error: err.message || "Network request failed",
      json: async () => ({ error: err.message || "Network request failed" } as any),
    };
  }
}
