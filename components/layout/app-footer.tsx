"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Globe2, Mic, ShieldCheck } from "lucide-react";
import { VybeSymbol } from "@/components/ui/vybe-logo";

export function AppFooter() {
  return (
    <footer className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 xl:px-8 mt-8">
      <div className="vybe-glass rounded-3xl px-5 sm:px-6 py-4 border border-black/[0.06] dark:border-white/[0.1] flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
        {/* Left: Brand & Philosophy */}
        <div className="flex items-center gap-3 min-w-0">
          <VybeSymbol size={24} className="shrink-0" />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold tracking-tight text-[#1E1E22] dark:text-white whitespace-nowrap">
                VYBE Intelligence Layer
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D3E57A]/20 text-[#3F6212] dark:text-[#D3E57A] border border-[#D3E57A]/40 whitespace-nowrap">
                <Mic className="w-2.5 h-2.5" />
                <span>22-Lang Voice</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              Your World. Your Guide. Your Growth.
            </p>
          </div>
        </div>

        {/* Center: Compact Workspace Links */}
        <nav
          aria-label="Workspace footer navigation"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          <Link href="/landing" className="hover:text-black dark:hover:text-white transition-colors whitespace-nowrap">
            Overview
          </Link>
          <Link href="/world-pulse" className="hover:text-black dark:hover:text-white transition-colors whitespace-nowrap">
            World Pulse
          </Link>
          <Link href="/radar" className="hover:text-black dark:hover:text-white transition-colors whitespace-nowrap">
            Radar
          </Link>
          <Link href="/pulse" className="hover:text-black dark:hover:text-white transition-colors whitespace-nowrap">
            PULSE AI
          </Link>
          <Link href="/passport" className="hover:text-black dark:hover:text-white transition-colors whitespace-nowrap">
            Passport
          </Link>
          <Link
            href="/mentor"
            className="hover:text-black dark:hover:text-[#D9C9F5] transition-colors inline-flex items-center gap-0.5 whitespace-nowrap"
          >
            <span>Mentor</span>
            <ArrowUpRight className="w-3 h-3 opacity-60" />
          </Link>
          <Link
            href="/admin"
            className="hover:text-black dark:hover:text-[#D3E57A] transition-colors inline-flex items-center gap-0.5 whitespace-nowrap"
          >
            <span>Admin</span>
            <ArrowUpRight className="w-3 h-3 opacity-60" />
          </Link>
        </nav>

        {/* Right: Trust & Year */}
        <div className="flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <Globe2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
          <span>© {new Date().getFullYear()} VYBE</span>
        </div>
      </div>
    </footer>
  );
}

export default AppFooter;
