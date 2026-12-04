"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "@/lib/theme/theme-provider";
import { Button } from "../ui/button";
import { LiquidGlassHero } from "../ui/liquid-glass-hero";
import { Plus, Bell, Sun, Moon, Laptop, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";

interface HeaderProps {
  onOpenQuickAction?: () => void;
  userName?: string;
  studentId?: number;
}

export function Header({
  onOpenQuickAction,
  userName = "Aarav Patel",
  studentId = 1,
}: HeaderProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [showNotif, setShowNotif] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const notifMenuRef = useRef<HTMLDivElement>(null);
  const activeStudentId = user?.role === "student" ? (user?.id || studentId) : studentId;

  // Close notification menu on outside click or Escape
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target as Node)) {
        setShowNotif(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowNotif(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const refreshNotifications = async () => {
    const res = await api.notifications.getNotifications(activeStudentId);
    if (res.success) {
      setNotifications(res.data);
      setUnreadCount(res.unread);
    }
  };

  useEffect(() => {
    refreshNotifications();
    const timer = setInterval(async () => {
      const countRes = await api.notifications.getUnreadCount(activeStudentId);
      if (countRes.success) {
        setUnreadCount(countRes.unread_count);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [activeStudentId]);

  const handleMarkOneRead = async (notifId: number) => {
    const target = notifications.find((n) => n.id === notifId);
    if (!target || target.is_read) return;

    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, is_read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    await api.notifications.markAsRead(notifId, activeStudentId);
  };

  const handleMarkAllRead = async () => {
    await api.notifications.markAllAsRead(activeStudentId);
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  // Time-aware greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";

  const nextTheme = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
  const ThemeIcon = theme === "dark" ? Moon : theme === "light" ? Sun : Laptop;

  return (
    <header className="w-full max-w-[1440px] mx-auto flex items-center justify-between py-3 sm:py-4 px-3 sm:px-6 xl:px-8 z-20 gap-2 sticky top-0 md:static bg-white/80 dark:bg-[#0D0D14]/80 md:bg-transparent md:dark:bg-transparent backdrop-blur-xl md:backdrop-blur-none border-b border-black/5 dark:border-white/10 md:border-b-0 rounded-b-2xl md:rounded-none transition-colors">
      {/* Left: Avatar + Greeting */}
      <Link href="/profile" className="flex items-center gap-2 sm:gap-3 group outline-none min-w-0 shrink">
        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full ring-2 ring-white/80 dark:ring-white/20 bg-gradient-to-tr from-[#FAD8C6] via-[#F6C9DD] to-[#D9C9F5] flex items-center justify-center font-bold text-caption sm:text-body text-[#1E1E22] shadow-sm shrink-0 overflow-hidden">
          {user.avatar_url ? (
            <img src={user.avatar_url} alt={user.name || userName} className="w-full h-full object-cover" />
          ) : (
            (user.name || userName)
              .split(" ")
              .filter(Boolean)
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()
          )}
        </div>
        <div className="flex flex-col text-left truncate min-w-0">
          <span
            suppressHydrationWarning
            className="text-[11px] sm:text-caption font-medium text-slate-600 dark:text-slate-300 leading-tight truncate"
          >
            {greeting}
          </span>
          <span className="text-caption sm:text-body font-bold text-[#121218] dark:text-white group-hover:text-[#2F6BFF] dark:group-hover:text-[#D3E57A] transition-colors leading-snug truncate max-w-[90px] sm:max-w-none">
            {user.name || userName}
          </span>
        </div>
      </Link>

      {/* Right Controls: Theme toggle, Round Black Add, Sign Out, Round White Bell */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Theme Toggle */}
        <LiquidGlassHero
          cornerRadius={999}
          displacementScale={64}
          blurAmount={0.08}
          saturation={135}
          aberrationIntensity={2}
          elasticity={0.28}
          overLight={resolvedTheme === "light"}
          onClick={() => setTheme(nextTheme)}
          className="cursor-pointer btn-press"
        >
          <div
            className="w-10 h-10 flex items-center justify-center text-[#1E1E22] dark:text-white transition-all"
            title={`Theme: ${theme}. Click to change.`}
            aria-label="Toggle color theme"
          >
            <ThemeIcon className="w-4 h-4" strokeWidth={1.75} />
          </div>
        </LiquidGlassHero>

        {/* Round Black Add Button */}
        <LiquidGlassHero
          cornerRadius={999}
          displacementScale={64}
          blurAmount={0.08}
          saturation={135}
          aberrationIntensity={2}
          elasticity={0.28}
          overLight={resolvedTheme === "light"}
          onClick={onOpenQuickAction}
          className="cursor-pointer btn-press"
        >
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center bg-[#1E1E22] text-white dark:bg-white dark:text-[#1E1E22] shadow-sm"
            aria-label="Quick Add Task or Log Outcome"
            title="Quick Add Action"
          >
            <Plus className="w-5 h-5 stroke-[2.2]" />
          </div>
        </LiquidGlassHero>

        {/* Dedicated Sign Out Button */}
        <LiquidGlassHero
          cornerRadius={999}
          displacementScale={64}
          blurAmount={0.08}
          saturation={135}
          aberrationIntensity={2}
          elasticity={0.28}
          overLight={resolvedTheme === "light"}
          onClick={() => {
            logout();
            router.push("/login");
          }}
          className="cursor-pointer btn-press"
        >
          <div
            className="w-10 h-10 flex items-center justify-center text-gray-500 dark:text-gray-300 hover:text-red-500 dark:hover:text-red-400 transition-colors"
            aria-label="Sign Out"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4 stroke-[1.8]" />
          </div>
        </LiquidGlassHero>

        {/* Round White Notification Button */}
        <div className="relative" ref={notifMenuRef}>
          <LiquidGlassHero
            cornerRadius={999}
            displacementScale={64}
            blurAmount={0.08}
            saturation={135}
            aberrationIntensity={2}
            elasticity={0.28}
            overLight={resolvedTheme === "light"}
            onClick={() => {
              const nextOpen = !showNotif;
              setShowNotif(nextOpen);
              if (nextOpen) {
                refreshNotifications();
              }
            }}
            className="cursor-pointer btn-press"
          >
            <div
              className="w-10 h-10 flex items-center justify-center text-[#1E1E22] dark:text-white relative"
              aria-label="View notifications"
              title="Notifications"
            >
              <Bell className="w-5 h-5 stroke-[1.8]" />
              {unreadCount > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#E0605E]" />
              )}
            </div>
          </LiquidGlassHero>

          {showNotif && (
            <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-xs sm:w-80 rounded-2xl bg-white/[0.82] dark:bg-[#14141C]/[0.82] backdrop-blur-2xl backdrop-saturate-[170%] p-4 shadow-xl border border-white/65 dark:border-white/[0.14] z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-black/5 dark:border-white/5">
                <span className="text-small font-bold text-[#1E1E22] dark:text-white">
                  Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-[#2F6BFF] font-semibold cursor-pointer hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="text-caption text-slate-600 dark:text-slate-300 text-center py-4">
                    No new notifications.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <button
                      type="button"
                      key={notif.id}
                      onClick={() => handleMarkOneRead(notif.id)}
                      className={cn(
                        "w-full text-left text-caption p-2.5 rounded-xl transition-colors",
                        notif.is_read
                          ? "bg-black/[0.02] dark:bg-white/[0.02] text-slate-600 dark:text-slate-300"
                          : "bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-[#121218] dark:text-white font-medium cursor-pointer"
                      )}
                    >
                      <div className="font-semibold text-[#121218] dark:text-white flex items-center justify-between gap-2">
                        <span className="truncate">{notif.title}</span>
                        {!notif.is_read ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-[#2F6BFF] dark:text-[#D3E57A] shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#2F6BFF] dark:bg-[#D3E57A]" />
                            Mark read
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                            Read
                          </span>
                        )}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                        {notif.message}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
