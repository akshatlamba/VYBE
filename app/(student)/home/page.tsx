"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DarkFeatureCard } from "@/components/ui/dark-feature-card";
import { PillTabs } from "@/components/ui/pill-tabs";
import { StatusBadge, PriorityBadge } from "@/components/ui/badge";
import { ProgressRing } from "@/components/ui/progress-ring";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  TrendingUp,
  ExternalLink,
  ChevronRight,
  BookmarkPlus,
  Check,
} from "lucide-react";
import { INITIAL_SIGNALS, INITIAL_OPPORTUNITIES, PERSONAS } from "@/lib/data/mock-db";
import { api } from "@/lib/api/client";
import { apiFetch, useAuth } from "@/lib/auth/auth-context";
import { IntelligenceGraphViewer } from "@/components/intelligence/intelligence-graph";

export default function StudentHomePage() {
  const { user } = useAuth();
  const [activeTaskTab, setActiveTaskTab] = useState("all");
  const [savedSignals, setSavedSignals] = useState<string[]>([]);
  const [signals, setSignals] = useState<any[]>(INITIAL_SIGNALS.slice(0, 3));
  const [opportunities, setOpportunities] = useState<any[]>(INITIAL_OPPORTUNITIES);
  const [apps, setApps] = useState<any[]>([]);
  const [worldToAction, setWorldToAction] = useState<any>(null);

  useEffect(() => {
    try {
      const existing = localStorage.getItem("vybe-world-pulse-saved");
      if (existing) setSavedSignals(JSON.parse(existing));
    } catch { }

    async function loadHomeData() {
      const [sigRes, wtaRes, oppRes, appRes] = await Promise.all([
        api.worldPulse.getSignals(),
        api.worldPulse.getWorldToAction(user?.id || 1).catch(() => null),
        fetch("/api/opportunities", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        apiFetch("/api/applications", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);
      if (sigRes.success && sigRes.data && sigRes.data.length > 0) {
        setSignals(sigRes.data.slice(0, 3));
      }
      if (wtaRes?.success && wtaRes.data) {
        setWorldToAction(wtaRes.data);
      }
      if (oppRes?.success && Array.isArray(oppRes.data) && oppRes.data.length > 0) {
        setOpportunities(oppRes.data);
      }
      if (appRes?.success && Array.isArray(appRes.data)) {
        setApps(appRes.data);
      }
    }
    loadHomeData();
  }, [user?.id]);

  // Dynamic progress calculation computed from live Action Tracker tasks with fallback
  const allTasks = apps.flatMap((a) => a.tasks || []);
  const totalTasks = allTasks.length > 0 ? allTasks.length : 12;
  const completedTasks =
    allTasks.length > 0 ? allTasks.filter((t) => t.completed).length : 8;
  const pendingTasks = Math.max(0, totalTasks - completedTasks);
  const progress = Math.round((completedTasks / Math.max(1, totalTasks)) * 100);
  const liveUpNext =
    allTasks.filter((t) => !t.completed).length > 0
      ? allTasks
        .filter((t) => !t.completed)
        .slice(0, 2)
        .map((t) => ({ id: t.id, title: t.title, due: t.due_date || "Upcoming" }))
      : [
        { id: "task-1", title: "Complete SIH architecture diagram", due: "Today, 6:00 PM" },
        { id: "task-2", title: "Review Supabase RLS policies", due: "Tomorrow" },
      ];

  const closingSoonOpps = opportunities.filter((o) => o.status === "active").slice(0, 3);

  const toggleSaveSignal = (id: string) => {
    setSavedSignals((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      try {
        localStorage.setItem("vybe-world-pulse-saved", JSON.stringify(next));
      } catch { }
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-8 py-2">
      {/* Actionable Hero Headline */}
      <div className="flex flex-col">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-[#1E1E22] dark:text-white leading-[1.15]">
          {closingSoonOpps.length} Deadlines This Week, <br />
          <span className="font-medium text-[#1E1E22] dark:text-white">
            {pendingTasks} {pendingTasks === 1 ? "Task" : "Tasks"} To Go
          </span>
        </h1>
        <p className="text-small sm:text-body text-[#6B7280] dark:text-[#D1D5DB] mt-2 font-normal max-w-xl leading-relaxed">
          Your World. Your Guide. Your Growth. Turn signals into actions.
        </p>
      </div>

      {/* Dark Feature Card: Action Plan Progress */}
      <DarkFeatureCard
        title="Today's Progress"
        progress={progress}
        stats={[
          { icon: Calendar, value: totalTasks, label: "Total Tasks" },
          { icon: CheckCircle2, value: completedTasks, label: "Completed Tasks" },
          { icon: Clock, value: pendingTasks, label: "Pending Tasks" },
        ]}
        streakDays={5}
        upNextTasks={liveUpNext}
      />

      {/* Section: World Pulse (Dated, Sourced Signals) */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FB7185] shrink-0" />
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1E1E22] dark:text-white">
              World Pulse
            </h2>
          </div>
          <Link
            href="/pulse"
            className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-[#1E1E22] hover:bg-black text-white text-xs font-semibold transition-all shadow-xs"
          >
            Ask PULSE
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {signals.map((sig) => {
            const isSaved = savedSignals.includes(sig.id);

            return (
              <Card
                key={sig.id}
                variant="liquid-glass"
                className="flex flex-col justify-between p-5 hover:scale-[1.01] transition-all"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between text-caption font-medium text-[#4B5563] dark:text-[#D1D5DB]">
                    <span className="text-[11px] bg-black/5 dark:bg-white/10 px-2.5 py-0.5 rounded-full font-medium text-[#1E1E22] dark:text-gray-200">
                      {sig.source_name}
                    </span>
                    <span className="text-[11px] bg-black/5 dark:bg-white/10 px-2.5 py-0.5 rounded-full font-medium text-[#4B5563] dark:text-[#D1D5DB]">
                      {new Date(sig.published_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>

                  {/* Relevance Tag */}
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D3E57A]/25 border border-[#D3E57A]/40 text-[#425008] dark:text-[#D3E57A] text-[11px] font-bold w-fit">
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {(() => {
                        const matched = (worldToAction?.world_pulse?.recommended_trends || []).find(
                          (t: any) => t.id === sig.id || t.title?.toLowerCase() === sig.title?.toLowerCase()
                        );
                        return matched
                          ? `${matched.match_score || 90}% DNA Match`
                          : "Matches your skills";
                      })()}
                    </span>
                  </div>

                  {/* 2-line title clamp with min-height for strictly equal card heights */}
                  <h3 className="text-body font-bold text-[#1E1E22] dark:text-white tracking-tight leading-snug line-clamp-2 min-h-[2.75rem]">
                    {sig.title}
                  </h3>

                  {/* 3-line summary clamp with min-height for strictly equal card heights */}
                  <p className="text-small text-[#4B5563] dark:text-[#D1D5DB] line-clamp-3 min-h-[4.25rem] leading-relaxed">
                    {sig.summary}
                  </p>
                </div>

                {/* Bottom Actions: Save to Tracker + Interpret */}
                <div className="pt-4 mt-3 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
                  <button
                    onClick={() => toggleSaveSignal(sig.id)}
                    className="inline-flex items-center gap-1.5 text-caption font-semibold px-3 py-1.5 rounded-full bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-[#1E1E22] dark:text-white transition-colors"
                    title={isSaved ? "Saved to Tracker" : "Save to Tracker"}
                  >
                    {isSaved ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#5BAE75]" />
                        <span>Saved</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Save to Tracker</span>
                      </>
                    )}
                  </button>

                  <Link
                    href={`/pulse?signal_id=${sig.id}`}
                    className="inline-flex items-center gap-1 text-caption font-bold text-[#1E1E22] dark:text-[#D3E57A] hover:underline shrink-0"
                  >
                    <span>Interpret</span>
                    <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Section: Closing Soon Opportunities */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1E1E22] dark:text-white">
              Closing Soon
            </h2>
            <p className="text-caption sm:text-small text-[#4B5563] dark:text-[#D1D5DB] font-medium mt-0.5">
              Verified active listings with impending deadlines
            </p>
          </div>
          <Link
            href="/radar"
            className="text-small font-semibold text-[#1E1E22] dark:text-white hover:underline flex items-center gap-1"
          >
            View All Radar
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          {closingSoonOpps.map((opp) => (
            <Card
              key={opp.id}
              variant="solid"
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start sm:items-center gap-4 min-w-0">
                <div className="shrink-0 pt-0.5 sm:pt-0">
                  <ProgressRing
                    progress={opp.id === "opp-003" ? 94 : opp.id === "opp-001" ? 88 : 82}
                    size={58}
                    strokeWidth={5}
                    textClassName="text-caption font-bold"
                  />
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-caption font-semibold text-[#4B5563] dark:text-[#D1D5DB]">
                      {opp.organizer}
                    </span>
                    <span className="w-1 h-1 rounded-full bg-gray-400" />
                    <span className="text-caption text-[#5BAE75] font-semibold">
                      Eligible
                    </span>
                    <span className="w-1 h-1 rounded-full bg-gray-400" />
                    <span className="text-caption text-[#4B5563] dark:text-[#D1D5DB] font-medium">
                      {opp.format}
                    </span>
                  </div>
                  <h4 className="text-body font-bold text-[#1E1E22] dark:text-white leading-snug">
                    {opp.title}
                  </h4>
                  <div className="text-caption text-[#E0605E] font-semibold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    Deadline: {new Date(opp.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 sm:self-center shrink-0 w-full sm:w-auto">
                <Link href={`/radar/${opp.id}`} className="w-full sm:w-auto">
                  <Button variant="primary" size="sm" label="See Plan" className="w-full sm:w-auto justify-center">
                    See Plan
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* VYBE Intelligence Graph: Signal to Growth Pipeline */}
      <IntelligenceGraphViewer />
    </div>
  );
}
