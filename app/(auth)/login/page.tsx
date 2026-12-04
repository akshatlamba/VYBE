"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, GraduationCap, ShieldCheck, Lock, ArrowLeft } from "lucide-react";
import { VybeSymbol } from "@/components/ui/vybe-logo";
import { getBackendUrl } from "@/lib/api/backend-url";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [loginRole, setLoginRole] = useState<"student" | "mentor" | "admin">("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const r = params.get("role");
    if (r === "mentor") {
      setLoginRole("mentor");
    } else if (r === "admin") {
      setLoginRole("admin");
    } else if (r === "student") {
      setLoginRole("student");
    }
  }, []);

  const targetRoute =
    loginRole === "mentor" ? "/mentor" : loginRole === "admin" ? "/admin" : "/";
  const authRole =
    loginRole === "mentor" ? "staff" : loginRole === "admin" ? "admin" : "student";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in both email and password.");
      return;
    }

    setLoading(true);
    try {
      let studentId = 1;
      let studentName = "";
      let externalToken: string | undefined;

      if (isSupabaseConfigured) {
        try {
          const { data } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
          if (data?.session?.access_token) {
            externalToken = data.session.access_token;
          }
        } catch {
          // Fall through to local/FastAPI session mapping
        }
      }

      const backendUrl = getBackendUrl();
      if (backendUrl) {
        try {
          const sessionRes = await fetch(`${backendUrl}/admin/session`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(externalToken ? { Authorization: `Bearer ${externalToken}` } : {}),
            },
            body: JSON.stringify({
              email: email.trim(),
              role: authRole,
            }),
          });
          if (sessionRes.ok) {
            const sessionJson = await sessionRes.json();
            if (sessionJson.success && sessionJson.data) {
              studentId = sessionJson.data.id || 1;
              studentName = sessionJson.data.name || "";
              if (sessionJson.access_token && !externalToken) {
                externalToken = sessionJson.access_token;
              }
            }
          } else {
            const errJson = await sessionRes.json().catch(() => null);
            setError(errJson?.detail || "Access denied for this role or account.");
            setLoading(false);
            return;
          }
        } catch {
          // Allow offline fallback when backend is unreachable
        }
      }

      const ok = await login(email, studentName, studentId, authRole, externalToken);
      if (!ok) {
        setError("Access denied for this portal.");
        return;
      }
      router.push(targetRoute);
    } catch {
      setError("Unable to sign in. Please verify your details.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSignIn = async (demoEmail: string, demoName: string, id: number = 1) => {
    setError("");
    setLoading(true);
    const ok = await login(demoEmail, demoName, id, authRole);
    setLoading(false);
    if (!ok) {
      setError("Demo account is not permitted for this portal.");
      return;
    }
    router.push(targetRoute);
  };

  return (
    <div className="w-full max-w-md p-8 rounded-[32px] liquid-glass shadow-2xl">
      <div className="flex items-center justify-start mb-4">
        <Link
          href="/landing"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/5 dark:bg-white/[0.06] hover:bg-black/10 dark:hover:bg-white/[0.12] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#1E1E22] dark:text-white/85 hover:text-[#1E1E22] dark:hover:text-white transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Landing</span>
        </Link>
      </div>
      <div className="flex flex-col items-center text-center mb-6">
        <div className="mb-3 p-2 rounded-2xl bg-[#0D0D12]/60 dark:bg-black/30 border border-white/10 shadow-lg">
          <VybeSymbol size={48} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1E1E22] dark:text-white">
          {loginRole === "mentor"
            ? "Mentor & Faculty Login"
            : loginRole === "admin"
            ? "Admin Operations Login"
            : "Student Login"}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
          {loginRole === "mentor"
            ? "Guide student cohorts, endorse milestones, and view campus analytics."
            : loginRole === "admin"
            ? "Manage opportunity crawlers, verification queue, and audit logs."
            : "Your World. Your Guide. Your Growth."}
        </p>

        {/* Role Switch Pill */}
        <div className="mt-4 inline-flex p-1 rounded-full bg-black/5 dark:bg-white/[0.06] border border-black/10 dark:border-white/10">
          <button
            type="button"
            onClick={() => setLoginRole("student")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
              loginRole === "student"
                ? "bg-[#1E1E22] text-white dark:bg-[#D9C9F5] dark:text-[#12131C] shadow-sm"
                : "text-slate-700 dark:text-slate-300 hover:text-[#121218] dark:hover:text-white"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Student
          </button>
          <button
            type="button"
            onClick={() => setLoginRole("mentor")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
              loginRole === "mentor"
                ? "bg-[#1E1E22] text-white dark:bg-[#D3E57A] dark:text-[#12131C] shadow-sm"
                : "text-slate-700 dark:text-slate-300 hover:text-[#121218] dark:hover:text-white"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Mentor
          </button>
          <button
            type="button"
            onClick={() => setLoginRole("admin")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
              loginRole === "admin"
                ? "bg-[#1E1E22] text-white dark:bg-[#BAE6FD] dark:text-[#12131C] shadow-sm"
                : "text-slate-700 dark:text-slate-300 hover:text-[#121218] dark:hover:text-white"
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Admin
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label={
            loginRole === "mentor"
              ? "Faculty / Mentor Email"
              : loginRole === "admin"
              ? "Administrator Email"
              : "Email Address"
          }
          type="email"
          placeholder={
            loginRole === "mentor"
              ? "mentor@university.edu"
              : loginRole === "admin"
              ? "admin@vybe.ai"
              : "student@university.edu"
          }
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-9 text-slate-600 dark:text-slate-300 hover:text-black dark:hover:text-white"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            fullWidth
            size="lg"
            disabled={loading}
            label={
              loading
                ? "Signing in..."
                : `Sign In as ${
                    loginRole === "mentor" ? "Mentor" : loginRole === "admin" ? "Admin" : "Student"
                  }`
            }
          >
            {loading
              ? "Signing in..."
              : `Sign In as ${
                  loginRole === "mentor" ? "Mentor" : loginRole === "admin" ? "Admin" : "Student"
                }`}
          </Button>
        </div>
      </form>

      <div className="mt-6 pt-6 border-t border-black/5 dark:border-white/5 flex flex-col gap-3">
        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider text-center">
          Or Quick Demo{" "}
          {loginRole === "mentor" ? "Mentor" : loginRole === "admin" ? "Admin" : "Student"} Login
        </span>

        {loginRole === "student" ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleDemoSignIn("akshat.lamba@srmuniversity.ac.in", "Akshat Lamba", 1)}
              className="p-3 rounded-2xl border border-black/10 dark:border-white/10 hover:border-[#D3E57A] text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-all text-left flex items-center gap-2.5 btn-press"
            >
              <img src="/avatars/avatar-1.svg" alt="Akshat" className="w-9 h-9 rounded-xl object-cover shrink-0" />
              <div className="truncate">
                <p className="font-bold text-[#121218] dark:text-white truncate">Akshat Lamba</p>
                <p className="text-[10px] text-slate-600 dark:text-slate-300">CS & AI (2nd Yr)</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => handleDemoSignIn("riya.sen@srm.edu.in", "Riya Sen", 2)}
              className="p-3 rounded-2xl border border-black/10 dark:border-white/10 hover:border-[#D9C9F5] text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-all text-left flex items-center gap-2.5 btn-press"
            >
              <img src="/avatars/avatar-2.svg" alt="Riya" className="w-9 h-9 rounded-xl object-cover shrink-0" />
              <div className="truncate">
                <p className="font-bold text-[#121218] dark:text-white truncate">Riya Sen</p>
                <p className="text-[10px] text-slate-600 dark:text-slate-300">Business & Tech</p>
              </div>
            </button>
          </div>
        ) : loginRole === "mentor" ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleDemoSignIn("arvind.sharma@srmuniversity.ac.in", "Dr. Arvind Sharma", 101)}
              className="p-3 rounded-2xl border border-black/10 dark:border-white/10 hover:border-[#D3E57A] text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-all text-left flex items-center gap-2.5 btn-press"
            >
              <img src="/avatars/avatar-3.svg" alt="Dr. Arvind Sharma" className="w-9 h-9 rounded-xl object-cover shrink-0" />
              <div className="truncate">
                <p className="font-bold text-[#121218] dark:text-white truncate">Dr. Arvind Sharma</p>
                <p className="text-[10px] text-slate-600 dark:text-slate-300">Dean of Research</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => handleDemoSignIn("mentor.riya@srm.edu.in", "Riya Sen (Mentor)", 102)}
              className="p-3 rounded-2xl border border-black/10 dark:border-white/10 hover:border-[#D9C9F5] text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-all text-left flex items-center gap-2.5 btn-press"
            >
              <img src="/avatars/avatar-2.svg" alt="Riya Mentor" className="w-9 h-9 rounded-xl object-cover shrink-0" />
              <div className="truncate">
                <p className="font-bold text-[#121218] dark:text-white truncate">Riya Sen</p>
                <p className="text-[10px] text-slate-600 dark:text-slate-300">SIH Track Mentor</p>
              </div>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={() => handleDemoSignIn("jack.hunter@vybe.ai", "Jack Hunter", 999)}
              className="p-3 rounded-2xl border border-black/10 dark:border-white/10 hover:border-[#BAE6FD] text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5 transition-all text-left flex items-center gap-3 btn-press"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#D3E57A] to-[#D9C9F5] flex items-center justify-center font-bold text-xs text-[#12131C] shrink-0">
                JH
              </div>
              <div className="truncate">
                <p className="font-bold text-[#121218] dark:text-white truncate">Jack Hunter</p>
                <p className="text-[10px] text-slate-600 dark:text-slate-300">Super Admin · Operations Console</p>
              </div>
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 text-center text-xs text-slate-600 dark:text-slate-300">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-semibold text-[#121218] dark:text-[#D3E57A] underline">
          Create an account
        </Link>
      </div>
    </div>
  );
}
