"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowUp,
  Globe2,
  Mic,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { VybeSymbol } from "@/components/ui/vybe-logo";

export function LandingFooter() {
  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="relative w-full border-t border-white/[0.1] bg-[#030305] text-white overflow-hidden">
      {/* Subtle Ambient Flares matching Liquid Glass Sections */}
      <div
        className="pointer-events-none absolute -top-24 left-[12%] w-[420px] h-[240px] rounded-full bg-[#D3E57A]/[0.07] blur-[120px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-[10%] w-[440px] h-[240px] rounded-full bg-[#D9C9F5]/[0.08] blur-[120px]"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 pt-16 pb-10">
        {/* Main Multi-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 pb-12 border-b border-white/[0.08]">
          {/* Brand & Mission (5 cols) */}
          <div className="md:col-span-12 lg:col-span-5 flex flex-col gap-4">
            <Link href="/landing" className="inline-flex items-center gap-3 w-fit group">
              <div className="p-1.5 rounded-2xl bg-white/[0.06] border border-white/[0.12] group-hover:border-[#D3E57A]/50 transition-colors">
                <VybeSymbol size={28} />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-extrabold tracking-tight text-white leading-none">
                  VYBE
                </span>
                <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D3E57A] mt-1">
                  Intelligence Layer
                </span>
              </div>
            </Link>

            <p className="text-sm text-white/65 max-w-md leading-relaxed">
              Your World. Your Guide. Your Growth. VYBE connects real-time global tech signals
              to verified hackathons, fellowships, action plans, and portable Growth Passports.
            </p>

            {/* Capability Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Link
                href="/pulse"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.12] text-[11px] font-semibold text-white/85 transition-colors"
              >
                <Mic className="w-3.5 h-3.5 text-[#D3E57A]" />
                <span>PULSE Voice · 22 Indian Languages</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Sourced Signals Active</span>
              </span>
            </div>
          </div>

          {/* Explore & Discovery (2 cols) */}
          <div className="md:col-span-4 lg:col-span-2 flex flex-col gap-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/45">
              Discovery
            </h3>
            <nav aria-label="Discovery links" className="flex flex-col gap-2.5 text-xs font-medium text-white/70">
              <Link href="/home" className="hover:text-white transition-colors w-fit">
                Student Workspace
              </Link>
              <Link href="/world-pulse" className="hover:text-white transition-colors w-fit">
                World Pulse Signals
              </Link>
              <Link href="/world-graph" className="hover:text-white transition-colors w-fit">
                World Graph
              </Link>
              <Link href="/radar" className="hover:text-white transition-colors w-fit">
                Opportunity Radar
              </Link>
              <Link href="/calendar" className="hover:text-white transition-colors w-fit">
                Smart Calendar
              </Link>
            </nav>
          </div>

          {/* Execution & AI (2 cols) */}
          <div className="md:col-span-4 lg:col-span-2 flex flex-col gap-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/45">
              Intelligence
            </h3>
            <nav aria-label="Intelligence links" className="flex flex-col gap-2.5 text-xs font-medium text-white/70">
              <Link href="/pulse" className="hover:text-[#D9C9F5] transition-colors inline-flex items-center gap-1.5 w-fit">
                <Sparkles className="w-3 h-3 text-[#D3E57A]" />
                <span>PULSE Co-Pilot</span>
              </Link>
              <Link href="/passport" className="hover:text-white transition-colors w-fit">
                Growth Passport
              </Link>
              <Link href="/tracker" className="hover:text-white transition-colors w-fit">
                Application Tracker
              </Link>
              <Link href="/community" className="hover:text-white transition-colors w-fit">
                Builder Community
              </Link>
              <Link href="/profile" className="hover:text-white transition-colors w-fit">
                Student DNA Profile
              </Link>
            </nav>
          </div>

          {/* Portals & Access (3 cols) */}
          <div className="md:col-span-4 lg:col-span-3 flex flex-col gap-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/45">
              Portals & Access
            </h3>
            <div className="rounded-2xl bg-white/[0.04] border border-white/[0.09] p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-2 text-xs font-semibold text-white/75">
                <Link
                  href="/login?role=student"
                  className="hover:text-white transition-colors flex items-center justify-between"
                >
                  <span>Student Sign In</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/40" />
                </Link>
                <Link
                  href="/login?role=mentor"
                  className="hover:text-[#D9C9F5] transition-colors flex items-center justify-between"
                >
                  <span>Mentor / Faculty Portal</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/40" />
                </Link>
                <Link
                  href="/login?role=admin"
                  className="hover:text-[#D3E57A] transition-colors flex items-center justify-between"
                >
                  <span>Admin Operations Console</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/40" />
                </Link>
              </div>
              <Link
                href="/home"
                className="mt-1 inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-xl bg-[#D3E57A] hover:bg-[#c5da62] text-[#0B0C10] text-xs font-extrabold transition-colors"
              >
                <span>Open Student Dashboard</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Architecture Strip */}
        <div className="pt-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-white/45">
            <span className="font-mono">
              © {new Date().getFullYear()} VYBE Intelligence Layer.
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D3E57A]" />
              <span>Honest Verification & Signed Auth</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Globe2 className="w-3.5 h-3.5 text-[#BAE6FD]" />
              <span>22 Scheduled Languages + English</span>
            </span>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] text-[11px] font-semibold text-white/75 hover:text-white transition-colors cursor-pointer"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3 h-3" />
          </button>
        </div>
      </div>
    </footer>
  );
}

export default LandingFooter;
