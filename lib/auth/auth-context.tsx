"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { getBackendUrl } from "@/lib/api/backend-url";

export interface UserSession {
  id: number;
  name: string;
  email: string;
  avatar_url?: string;
  academic_year: string;
  department: string;
  primary_goal: string;
  role: "student" | "staff" | "admin";
  onboarded: boolean;
  access_token?: string;
}

const AUTH_SESSION_STORAGE_KEY = "vybe_user_session";
const AUTH_TOKEN_STORAGE_KEY = "vybe_auth_token";
const AUTH_TOKEN_VERSION_KEY = "vybe_auth_token_ver";
const AUTH_TOKEN_VERSION = "hs256-server-v1";
const LOGGED_OUT_KEY = "vybe_logged_out";

let inflightTokenPromise: Promise<string | null> | null = null;

function decodeJwtPayloadExp(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3 || !parts[1] || !parts[2] || parts[2].length < 16) {
      return null;
    }
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const jsonStr =
      typeof window !== "undefined"
        ? atob(padded)
        : Buffer.from(padded, "base64").toString("utf-8");
    const payload = JSON.parse(jsonStr);
    return typeof payload?.exp === "number" ? payload.exp : null;
  } catch {
    return null;
  }
}

function isTokenUsable(token: string | null): token is string {
  if (!token) return false;
  const exp = decodeJwtPayloadExp(token);
  if (exp === null) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  return exp > nowSec + 30;
}

export function getStoredAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    if (localStorage.getItem(AUTH_TOKEN_VERSION_KEY) !== AUTH_TOKEN_VERSION) {
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      return null;
    }
    const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    if (isTokenUsable(token)) {
      return token;
    }
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function saveVerifiedToken(token: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    localStorage.setItem(AUTH_TOKEN_VERSION_KEY, AUTH_TOKEN_VERSION);
    localStorage.removeItem(LOGGED_OUT_KEY);
    const rawUser = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      localStorage.setItem(
        AUTH_SESSION_STORAGE_KEY,
        JSON.stringify({ ...parsed, access_token: token })
      );
    }
  } catch {
    // Ignore storage write errors
  }
}

async function requestServerSessionToken(
  targetUser: Pick<UserSession, "email" | "name" | "role">
): Promise<{ token: string | null; status: number }> {
  const backendUrl = getBackendUrl();
  if (!backendUrl) {
    return { token: null, status: 0 };
  }
  try {
    const res = await fetch(`${backendUrl}/admin/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: targetUser.email,
        name: targetUser.name,
        role: targetUser.role,
      }),
    });
    if (!res.ok) {
      return { token: null, status: res.status };
    }
    const json = await res.json();
    const token =
      typeof json?.access_token === "string" ? json.access_token : null;
    if (token) {
      saveVerifiedToken(token);
    }
    return { token, status: res.status };
  } catch {
    return { token: null, status: 0 };
  }
}

export async function ensureAuthToken(forceRefresh = false): Promise<string | null> {
  if (typeof window === "undefined") return null;

  try {
    if (localStorage.getItem(LOGGED_OUT_KEY) === "1") {
      return null;
    }
  } catch {
    // Ignore storage errors
  }

  if (!forceRefresh) {
    const existing = getStoredAuthToken();
    if (existing) return existing;
  }

  if (inflightTokenPromise && !forceRefresh) {
    return inflightTokenPromise;
  }

  let targetUser: Pick<UserSession, "email" | "name" | "role"> = {
    email: DEFAULT_USER.email,
    name: DEFAULT_USER.name,
    role: DEFAULT_USER.role,
  };
  try {
    const stored = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<UserSession>;
      if (parsed?.email) {
        targetUser = {
          email: parsed.email,
          name: parsed.name || DEFAULT_USER.name,
          role: parsed.role || "student",
        };
      }
    }
  } catch {
    // Ignore parse errors
  }

  const run = async (): Promise<string | null> => {
    if (isSupabaseConfigured) {
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.access_token) {
          saveVerifiedToken(data.session.access_token);
          return data.session.access_token;
        }
      } catch {
        // Fall back to FastAPI signed demo session
      }
    }
    const { token } = await requestServerSessionToken(targetUser);
    return token;
  };

  inflightTokenPromise = run().finally(() => {
    inflightTokenPromise = null;
  });

  return inflightTokenPromise;
}

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getStoredAuthToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(extra || {}),
  };
}

export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const token = await ensureAuthToken();
  const res = await fetch(input, {
    ...init,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers as Record<string, string> | undefined),
    },
  });

  if (res.status === 401) {
    const refreshed = await ensureAuthToken(true);
    if (refreshed && refreshed !== token) {
      return fetch(input, {
        ...init,
        headers: {
          Authorization: `Bearer ${refreshed}`,
          ...(init.headers as Record<string, string> | undefined),
        },
      });
    }
  }
  return res;
}

export const DEMO_AVATARS = [
  { id: "avatar-1", src: "/avatars/avatar-1.svg", label: "Aarav (AI Builder)" },
  { id: "avatar-2", src: "/avatars/avatar-2.svg", label: "Riya (Founder)" },
  { id: "avatar-3", src: "/avatars/avatar-3.svg", label: "Kabir (Researcher)" },
  { id: "avatar-4", src: "/avatars/avatar-4.svg", label: "Priya (Data Lead)" },
  { id: "avatar-5", src: "/avatars/avatar-5.svg", label: "Dev (Cloud Eng)" },
  { id: "avatar-6", src: "/avatars/avatar-6.svg", label: "Ananya (Designer)" },
];

const DEFAULT_USER: UserSession = {
  id: 1,
  name: "Aarav Patel",
  email: "aarav.patel@srmuniversity.ac.in",
  avatar_url: "/avatars/avatar-1.svg",
  academic_year: "2nd Year",
  department: "Computer Science",
  primary_goal: "internship",
  role: "student",
  onboarded: true,
};

interface AuthContextType {
  user: UserSession;
  authToken: string | null;
  isAuthenticated: boolean;
  login: (
    email: string,
    name?: string,
    studentId?: number,
    role?: "student" | "staff" | "admin",
    externalToken?: string
  ) => Promise<boolean>;
  logout: () => void;
  updateUser: (updates: Partial<UserSession>) => void;
  switchStudentContext: (studentId: number, name: string, avatar_url?: string) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: DEFAULT_USER,
  authToken: null,
  isAuthenticated: true,
  login: async () => true,
  logout: () => {},
  updateUser: () => {},
  switchStudentContext: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession>(DEFAULT_USER);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);

  const persistSession = (sessionUser: UserSession, explicitToken?: string | null) => {
    const token = explicitToken || null;
    const fullUser = token
      ? { ...sessionUser, access_token: token }
      : { ...sessionUser, access_token: undefined };
    setUser(fullUser);
    setAuthToken(token);
    try {
      localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(fullUser));
      if (token) {
        saveVerifiedToken(token);
      } else {
        localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    let active = true;
    async function hydrateAuth() {
      let initialUser = DEFAULT_USER;
      let loggedOut = false;
      try {
        loggedOut = localStorage.getItem(LOGGED_OUT_KEY) === "1";
        const stored = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
        if (stored) {
          initialUser = JSON.parse(stored);
        }
      } catch {
        // Keep default
      }

      if (loggedOut) {
        if (active) {
          setIsAuthenticated(false);
          setAuthToken(null);
        }
        return;
      }

      let storedToken = getStoredAuthToken();
      if (!storedToken) {
        if (isSupabaseConfigured) {
          try {
            const { data } = await supabase.auth.getSession();
            if (active && data?.session?.access_token) {
              storedToken = data.session.access_token;
            }
          } catch {}
        }
        if (!storedToken) {
          const { token } = await requestServerSessionToken({
            email: initialUser.email,
            name: initialUser.name,
            role: initialUser.role,
          });
          storedToken = token;
        }
      }

      if (active) {
        setIsAuthenticated(true);
        persistSession(initialUser, storedToken);
      }
    }
    hydrateAuth();

    if (isSupabaseConfigured) {
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.access_token) {
          setAuthToken(session.access_token);
          saveVerifiedToken(session.access_token);
        }
      });
      return () => {
        active = false;
        listener?.subscription?.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, []);

  const login = async (
    email: string,
    name?: string,
    studentId?: number,
    role: "student" | "staff" | "admin" = "student",
    externalToken?: string
  ): Promise<boolean> => {
    try {
      localStorage.removeItem(LOGGED_OUT_KEY);
    } catch {}

    const avatar =
      studentId === 2 || email.toLowerCase().includes("riya")
        ? "/avatars/avatar-2.svg"
        : studentId === 3 || email.toLowerCase().includes("kabir")
        ? "/avatars/avatar-3.svg"
        : "/avatars/avatar-1.svg";

    const formattedName =
      name?.trim() ||
      email
        .split("@")[0]
        .split(/[._-]/)
        .filter(Boolean)
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase())
        .join(" ") ||
      (role === "staff" ? "Mentor" : "Student");

    let resolvedToken = externalToken || null;
    if (!resolvedToken && isSupabaseConfigured) {
      try {
        const { data } = await supabase.auth.getSession();
        resolvedToken = data?.session?.access_token || null;
      } catch {}
    }

    if (!resolvedToken) {
      const { token, status } = await requestServerSessionToken({
        email: email.trim(),
        name: formattedName,
        role,
      });
      if ((role === "admin" || role === "staff") && status === 403) {
        return false;
      }
      resolvedToken = token;
    }

    const resolvedId =
      studentId ||
      (email.toLowerCase().includes("riya")
        ? 2
        : email.toLowerCase().includes("kabir")
        ? 3
        : 1);

    const newUser: UserSession = {
      ...DEFAULT_USER,
      id: resolvedId,
      email: email.trim(),
      name: formattedName,
      avatar_url: avatar,
      role,
    };
    setIsAuthenticated(true);
    persistSession(newUser, resolvedToken);
    return true;
  };

  const logout = () => {
    setIsAuthenticated(false);
    setAuthToken(null);
    try {
      localStorage.setItem(LOGGED_OUT_KEY, "1");
      localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    } catch {}
    if (isSupabaseConfigured) {
      supabase.auth.signOut().catch(() => {});
    }
  };

  const updateUser = (updates: Partial<UserSession>) => {
    setUser((prev) => {
      const updated = { ...prev, ...updates };
      const nextToken = updates.access_token ?? authToken ?? getStoredAuthToken() ?? undefined;
      const withToken = { ...updated, access_token: nextToken };
      if (updates.access_token) {
        setAuthToken(updates.access_token);
        saveVerifiedToken(updates.access_token);
      }
      try {
        localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(withToken));
      } catch {}
      return withToken;
    });
  };

  const switchStudentContext = (studentId: number, name: string, avatar_url?: string) => {
    const avatar =
      avatar_url ||
      (studentId === 2
        ? "/avatars/avatar-2.svg"
        : studentId === 3
        ? "/avatars/avatar-3.svg"
        : "/avatars/avatar-1.svg");
    const email =
      studentId === 2
        ? "riya.sen@srm.edu.in"
        : studentId === 3
        ? "kabir.sharma@srmuniversity.ac.in"
        : "aarav.patel@srmuniversity.ac.in";

    try {
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      localStorage.removeItem(LOGGED_OUT_KEY);
    } catch {}
    setAuthToken(null);
    updateUser({ id: studentId, name, email, avatar_url: avatar, role: "student", access_token: undefined });
    void requestServerSessionToken({ email, name, role: "student" }).then(({ token }) => {
      if (token) {
        setAuthToken(token);
        updateUser({ id: studentId, name, email, avatar_url: avatar, role: "student", access_token: token });
      }
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authToken,
        isAuthenticated,
        login,
        logout,
        updateUser,
        switchStudentContext,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
