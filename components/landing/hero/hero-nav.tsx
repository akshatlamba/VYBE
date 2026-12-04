"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight, GraduationCap, ShieldCheck } from "lucide-react";
import { VybeSymbol } from "@/components/ui/vybe-logo";

export function HeroNav() {
  const [mounted, setMounted] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!loginOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setLoginOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLoginOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [loginOpen]);

  return (
    <nav className="w-full relative z-40 select-none">
      {/* ============================================================ */}
      {/* 1PX TOP HAIRLINE ANIMATED LEFT-TO-RIGHT                      */}
      {/* ============================================================ */}
      <div
        className="absolute top-0 left-0 right-0 h-[1px] bg-white/[0.14] origin-left transition-transform duration-1000 ease-out pointer-events-none"
        style={{
          transform: mounted ? "scaleX(1)" : "scaleX(0)",
        }}
        aria-hidden="true"
      />

      {/* Main Nav Container */}
      <div
        className={`w-full px-6 sm:px-8 lg:px-10 h-20 sm:h-24 flex items-center justify-between transition-all duration-700 ease-out ${
          mounted ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-3"
        }`}
      >
        {/* ============================================================ */}
        {/* BRAND WORDMARK (LEFT)                                        */}
        {/* Balanced size & wide-tracked uppercase sans-serif            */}
        {/* ============================================================ */}
        <Link
          href="/"
          className="flex items-center gap-3 group focus:outline-none"
        >
          <VybeSymbol size={34} className="group-hover:scale-105 transition-transform" />
          <span className="text-[16px] sm:text-[18px] font-semibold tracking-[0.32em] text-white/95 uppercase font-sans group-hover:text-white transition-colors">
            VYBE
          </span>
        </Link>

        {/* ============================================================ */}
        {/* LOGIN BUTTON + 2-PORTAL POPUP (RIGHT)                        */}
        {/* Tapping Login opens Student Login & Mentor Login options     */}
        {/* ============================================================ */}
        <div className="relative flex items-center" ref={menuRef}>
          <button
            type="button"
            onClick={() => setLoginOpen((prev) => !prev)}
            aria-expanded={loginOpen}
            aria-haspopup="menu"
            className={`group flex items-center gap-2.5 pl-5 pr-1.5 py-1.5 rounded-full border backdrop-blur-md transition-all duration-200 ${
              loginOpen
                ? "border-white/50 bg-white/[0.1] shadow-[0_0_24px_rgba(124,58,237,0.35)]"
                : "border-white/20 hover:border-white/45 bg-white/[0.03] hover:bg-white/[0.07]"
            }`}
          >
            <span className="text-[12px] sm:text-[13px] font-semibold text-white tracking-wide pl-0.5">
              Login
            </span>
            <div
              className={`w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 transition-transform duration-200 shadow-sm ${
                loginOpen ? "rotate-90 scale-105" : "group-hover:scale-105"
              }`}
            >
              <ArrowUpRight className="w-4 h-4 text-black stroke-[2.2]" />
            </div>
          </button>

          {/* Pop-up Card for Student Login & Mentor Login */}
          <div
            role="menu"
            aria-label="Select Login Portal"
            aria-hidden={!loginOpen}
            className={`absolute right-0 top-[calc(100%+12px)] w-72 sm:w-80 rounded-[24px] bg-[#0D0E16]/95 backdrop-blur-2xl border border-white/[0.14] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.8),0_0_40px_rgba(124,58,237,0.22)] z-50 origin-top-right transition-all duration-200 ease-out ${
              loginOpen
                ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
                : "opacity-0 scale-95 -translate-y-1.5 pointer-events-none"
            }`}
          >
            <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">
              Select Portal Login
            </div>

            <div className="flex flex-col gap-1.5">
              {/* 1. Student Login */}
              <Link
                href="/login?role=student"
                role="menuitem"
                tabIndex={loginOpen ? 0 : -1}
                onClick={() => setLoginOpen(false)}
                className="group/item flex items-center justify-between gap-3 p-3 rounded-[18px] bg-white/[0.02] hover:bg-[#7C3AED]/15 border border-transparent hover:border-[#7C3AED]/40 transition-all min-h-[44px]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#7C3AED]/20 border border-[#7C3AED]/35 flex items-center justify-center shrink-0 text-[#D9C9F5] group-hover/item:scale-105 transition-transform">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-sm font-bold text-white group-hover/item:text-[#D9C9F5] transition-colors">
                      Student Login
                    </span>
                    <span className="text-[11px] text-white/55 leading-snug">
                      Radar, PULSE AI & Growth Passport
                    </span>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-white/40 group-hover/item:text-white group-hover/item:translate-x-0.5 group-hover/item:-translate-y-0.5 transition-all shrink-0" />
              </Link>

              {/* 2. Mentor Login */}
              <Link
                href="/login?role=mentor"
                role="menuitem"
                tabIndex={loginOpen ? 0 : -1}
                onClick={() => setLoginOpen(false)}
                className="group/item flex items-center justify-between gap-3 p-3 rounded-[18px] bg-white/[0.02] hover:bg-[#D3E57A]/[0.12] border border-transparent hover:border-[#D3E57A]/35 transition-all min-h-[44px]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#D3E57A]/15 border border-[#D3E57A]/30 flex items-center justify-center shrink-0 text-[#D3E57A] group-hover/item:scale-105 transition-transform">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-sm font-bold text-white group-hover/item:text-[#D3E57A] transition-colors">
                      Mentor Login
                    </span>
                    <span className="text-[11px] text-white/55 leading-snug">
                      Guide cohorts & verify student outcomes
                    </span>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-white/40 group-hover/item:text-[#D3E57A] group-hover/item:translate-x-0.5 group-hover/item:-translate-y-0.5 transition-all shrink-0" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default HeroNav;
