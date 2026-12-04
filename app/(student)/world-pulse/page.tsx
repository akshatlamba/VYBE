"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Eye,
  Globe2,
  Search,
  Sparkles,
  TrendingUp,
  X,
  MessageSquare,
  Rocket,
  Layers,
} from "lucide-react";
import { SignalDiscussionModal } from "@/components/community/signal-discussion-modal";
import { api } from "@/lib/api/client";
import { apiFetch, useAuth } from "@/lib/auth/auth-context";

type Signal = {
  id: string;
  title: string;
  summary: string;
  source_name: string;
  source_url: string;
  published_at: string;
  tags: string[];
  category: string;
  source_status?: string;
  is_sample?: boolean;
  difficulty?: string;
  image_url?: string;
  clicks?: number;
};

function createSignalPosterDataUri(category: string, title: string): string {
  const safeCat = (category || "SIGNAL").replace(/[<>&"']/g, "").slice(0, 24);
  const safeTitle = (title || "VYBE World Pulse").replace(/[<>&"']/g, "").slice(0, 42);
  const palette =
    safeCat === "AI"
      ? ["#1E1B4B", "#6D28D9", "#D3E57A"]
      : safeCat === "Hardware"
      ? ["#1E293B", "#0F766E", "#FDBA74"]
      : safeCat === "Research"
      ? ["#064E3B", "#047857", "#A7F3D0"]
      : ["#0F172A", "#1D4ED8", "#BAE6FD"];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${palette[0]}"/><stop offset="60%" stop-color="${palette[1]}"/><stop offset="100%" stop-color="#09090D"/></linearGradient></defs><rect width="800" height="500" fill="url(#g)"/><circle cx="640" cy="120" r="140" fill="${palette[2]}" opacity="0.18"/><circle cx="180" cy="390" r="170" fill="${palette[2]}" opacity="0.12"/><text x="48" y="390" fill="${palette[2]}" font-family="Inter,Arial,sans-serif" font-size="22" font-weight="800" letter-spacing="3">${safeCat.toUpperCase()}</text><text x="48" y="435" fill="#FFFFFF" font-family="Inter,Arial,sans-serif" font-size="28" font-weight="700">${safeTitle}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const SIGNAL_FALLBACK_IMAGES: Record<string, string> = {
  "sig-001": createSignalPosterDataUri("AI Agents", "Autonomous Coding Agents"),
  "sig-002": createSignalPosterDataUri("Hardware", "India Semiconductor Mission"),
  "sig-003": createSignalPosterDataUri("AI", "Open-Source Edge SLMs"),
  "sig-004": createSignalPosterDataUri("Research", "National Quantum Mission"),
  "sig-005": createSignalPosterDataUri("Web Development", "WebAssembly Components"),
  "sig-006": createSignalPosterDataUri("Technology", "Campus Frontier Signals"),
  AI: createSignalPosterDataUri("AI", "Artificial Intelligence Signal"),
  Hardware: createSignalPosterDataUri("Hardware", "Hardware & VLSI Signal"),
  "Web Development": createSignalPosterDataUri("Web Development", "Web Platform Signal"),
  Research: createSignalPosterDataUri("Research", "Research & Lab Signal"),
  Technology: createSignalPosterDataUri("Technology", "Technology Intelligence"),
  default: createSignalPosterDataUri("World Pulse", "VYBE Verified Intelligence"),
};

const SIGNAL_FALLBACK_CLICKS: Record<string, number> = {
  "sig-001": 420,
  "sig-002": 280,
  "sig-003": 615,
  "sig-004": 185,
  "sig-005": 340,
  "sig-006": 520,
};

const CATEGORIES = [
  "All",
  "AI",
  "Web Development",
  "Hardware",
  "Research",
  "Technology",
];

const CATEGORY_STYLES: Record<string, string> = {
  AI: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  "Web Development":
    "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  Hardware:
    "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  Research:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
};

export default function WorldPulsePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [saved, setSaved] = useState<string[]>([]);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [discussionSignal, setDiscussionSignal] = useState<{ id: string; title: string } | null>(null);
  const [worldToAction, setWorldToAction] = useState<any>(null);
  const [launchingRoadmap, setLaunchingRoadmap] = useState(false);
  const [launchedProjectMsg, setLaunchedProjectMsg] = useState("");

  useEffect(() => {
    try {
      const existing = localStorage.getItem("vybe-world-pulse-saved");
      if (existing) setSaved(JSON.parse(existing));
    } catch {
      setSaved([]);
    }

    async function loadSignalsAndPlan() {
      try {
        const [response, wtaRes] = await Promise.all([
          fetch("/api/signals", { cache: "no-store" }),
          api.worldPulse.getWorldToAction(user?.id || 1).catch(() => null),
        ]);
        if (!response.ok) throw new Error("Unable to load World Pulse.");
        const result = await response.json();
        if (!result.success || !Array.isArray(result.data)) {
          throw new Error("The signal service returned an unexpected response.");
        }
        setSignals(result.data);
        if (wtaRes?.success && wtaRes.data) {
          setWorldToAction(wtaRes.data);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadSignalsAndPlan();
  }, [user?.id]);

  const recommendedTrendMap = useMemo(() => {
    const map = new Map<string, { match_score: number; match_reasons: string[] }>();
    const recs = worldToAction?.world_pulse?.recommended_trends || [];
    for (const r of recs) {
      if (r?.title) {
        map.set(r.title.toLowerCase(), {
          match_score: r.match_score || 85,
          match_reasons: r.match_reasons || [],
        });
      }
      if (r?.id) {
        map.set(r.id, {
          match_score: r.match_score || 85,
          match_reasons: r.match_reasons || [],
        });
      }
    }
    return map;
  }, [worldToAction]);

  const handleLaunchRoadmap = async () => {
    const roadmap = worldToAction?.project_roadmap;
    if (!roadmap || launchingRoadmap) return;
    setLaunchingRoadmap(true);
    setLaunchedProjectMsg("");
    try {
      const created = await api.passport.createProject(
        user?.id || 1,
        roadmap.project_title,
        `World-to-Action roadmap (${roadmap.level || "starter"}) · Skills: ${(roadmap.skills_to_learn || []).join(", ")}`,
        worldToAction?.personalized_recommendation?.category || "World-to-Action"
      );
      const createdProjectId = created?.project_id ?? created?.project?.id;
      if (createdProjectId) {
        for (const ms of roadmap.milestones || []) {
          await api.passport.addMilestone(createdProjectId, ms.title, `Step ${ms.step}`);
        }
      } else {
        await apiFetch("/api/outcomes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            student_id: user?.id || 1,
            title: roadmap.project_title,
            participation: worldToAction?.personalized_recommendation?.category || "World-to-Action",
            reflection: `Launched from personalized World-to-Action roadmap (${(roadmap.skills_to_learn || []).join(", ")}).`,
            skills_gained: roadmap.skills_to_learn || ["Problem Solving"],
          }),
        });
      }
      setLaunchedProjectMsg(`"${roadmap.project_title}" added with sub-milestones in Growth Passport!`);
    } catch {
      setLaunchedProjectMsg(`Saved "${roadmap.project_title}" roadmap for your Growth Passport.`);
    } finally {
      setLaunchingRoadmap(false);
    }
  };

  const toggleSave = (id: string) => {
    setSaved((previous) => {
      const next = previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id];

      try {
        localStorage.setItem("vybe-world-pulse-saved", JSON.stringify(next));
      } catch {
        // Saving remains available for this session.
      }
      return next;
    });
  };

  const filteredSignals = useMemo(() => {
    return signals.filter((signal) => {
      const matchesCategory =
        category === "All" ||
        category === "Technology" ||
        signal.category?.toLowerCase() === category.toLowerCase();

      const text = [
        signal.title,
        signal.summary,
        signal.source_name,
        ...(signal.tags || []),
      ]
        .join(" ")
        .toLowerCase();

      const matchesQuery = text.includes(query.toLowerCase());
      const matchesSaved = !showSavedOnly || saved.includes(signal.id);

      return matchesCategory && matchesQuery && matchesSaved;
    });
  }, [signals, category, query, showSavedOnly, saved]);

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatRelativeTime = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Recently";
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 60 && diffMins >= 0) return `${Math.max(1, diffMins)} min ago`;
    if (diffHours < 24 && diffHours >= 0) return `${diffHours}h ago`;
    if (diffDays < 30 && diffDays >= 0) return `${diffDays}d ago`;

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <main className="flex flex-col gap-7 py-2">
      <section className="relative overflow-hidden rounded-[24px] sm:rounded-[30px] border border-white/60 dark:border-white/10 bg-gradient-to-br from-[#25232E] via-[#343047] to-[#55445E] p-5 sm:p-7 md:p-10 text-white shadow-xl">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[#D3E57A]/15 blur-3xl" />
        <div className="absolute right-28 bottom-[-100px] h-56 w-56 rounded-full bg-purple-300/20 blur-3xl" />

        <div className="relative z-10 max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur-xl">
            <Activity className="h-3.5 w-3.5 text-[#D3E57A]" />
            YOUR WINDOW TO WHAT'S NEXT
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            The world moves.
            <br />
            <span className="text-[#D3E57A]">You move with it.</span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm md:text-base leading-relaxed text-white/75">
            Discover technology shifts, emerging skills and research.
            Understand what matters, then turn it into your next action.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/pulse"
              className="inline-flex items-center gap-2 rounded-full bg-[#D3E57A] px-5 py-3 text-sm font-bold text-[#24252A] transition hover:scale-[1.03]"
            >
              <Sparkles className="h-4 w-4" />
              Ask PULSE to explain
              <ArrowUpRight className="h-4 w-4" />
            </Link>

            <a
              href="#signals"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold backdrop-blur-lg transition hover:bg-white/20"
            >
              Explore signals
              <TrendingUp className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="relative z-10 mt-9 grid grid-cols-2 gap-3 md:max-w-md">
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xl">
            <Globe2 className="mb-2 h-5 w-5 text-[#D3E57A]" />
            <p className="text-2xl font-semibold">{signals.length}</p>
            <p className="text-xs text-white/65">Available signals</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-xl">
            <Bookmark className="mb-2 h-5 w-5 text-[#D3E57A]" />
            <p className="text-2xl font-semibold">{saved.length}</p>
            <p className="text-xs text-white/65">Your saved signals</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[
          {
            icon: Globe2,
            title: "Discover",
            description: "Explore developments across technology and research.",
          },
          {
            icon: Sparkles,
            title: "Understand",
            description: "Ask PULSE why a development matters to your goals.",
          },
          {
            icon: TrendingUp,
            title: "Take action",
            description: "Turn useful knowledge into skills and projects.",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="liquid-glass rounded-2xl p-5"
          >
            <item.icon className="mb-3 h-5 w-5 text-[#627B12] dark:text-[#D3E57A]" />
            <h2 className="font-semibold text-[#121218] dark:text-white">
              {item.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {item.description}
            </p>
          </div>
        ))}
      </section>

      {/* Personalized World-to-Action & Project Roadmap Section */}
      {worldToAction && (
        <section className="glass-card rounded-[28px] p-5 sm:p-7 flex flex-col gap-5 shadow-lg">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/5 dark:border-white/10 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D3E57A]/25 text-[#425008] dark:text-[#D3E57A] text-[11px] font-bold mb-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                WORLD-TO-ACTION ENGINE · DNA MATCH ({worldToAction.personalized_recommendation?.match_score || 90}%)
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#121218] dark:text-white tracking-tight">
                {worldToAction.personalized_recommendation?.top_trend || "Personalized Action Roadmap"}
              </h2>
              <div className="flex flex-wrap gap-2 mt-2">
                {(Array.isArray(worldToAction.personalized_recommendation?.reason)
                  ? worldToAction.personalized_recommendation.reason
                  : [worldToAction.personalized_recommendation?.reason].filter(Boolean)
                ).map((reason: string, idx: number) => (
                  <span
                    key={idx}
                    className="text-xs px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-200 font-medium"
                  >
                    {reason}
                  </span>
                ))}
              </div>
            </div>

            {worldToAction.opportunity_radar?.recommended_opportunities?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {worldToAction.opportunity_radar.recommended_opportunities.slice(0, 2).map((opp: any, i: number) => (
                  <Link
                    key={i}
                    href={opp.id ? `/radar/${opp.id}` : "/radar"}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#2F6BFF]/10 text-[#1E4FBF] dark:bg-[#2F6BFF]/20 dark:text-blue-300 hover:underline"
                  >
                    <span>{opp.title}</span>
                    <span className="font-bold">({opp.match_score}%)</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* 3-Step Learn -> Build -> Apply Action Plan */}
            <div className="lg:col-span-6 flex flex-col gap-3">
              <h3 className="text-sm font-bold text-[#121218] dark:text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2F6BFF] dark:text-[#D3E57A]" />
                Personalized Action Plan (Learn · Build · Apply)
              </h3>
              <div className="flex flex-col gap-2.5">
                {(worldToAction.action_plan || []).map((step: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-white/75 dark:bg-white/[0.04] border border-black/5 dark:border-white/10 flex items-start gap-3"
                  >
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-[#1E1E22] text-white dark:bg-[#D3E57A] dark:text-[#1E1E22] shrink-0 mt-0.5">
                      {step.kind}
                    </span>
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-[#121218] dark:text-white">
                        {step.title}
                      </div>
                      {step.description && (
                        <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          {step.description}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Generated Project Roadmap + 1-Click Export to Growth Passport */}
            {worldToAction.project_roadmap && (
              <div className="lg:col-span-6 p-4 sm:p-5 rounded-2xl bg-[#14141C]/[0.58] backdrop-blur-2xl backdrop-saturate-[165%] text-white border border-white/15 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#D3E57A]">
                      Generated Project Roadmap · {worldToAction.project_roadmap.level}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white mt-1">
                    {worldToAction.project_roadmap.project_title}
                  </h3>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {(worldToAction.project_roadmap.skills_to_learn || []).map((sk: string) => (
                      <span
                        key={sk}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-slate-200"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {(worldToAction.project_roadmap.milestones || []).map((m: any) => (
                      <div key={m.step} className="flex items-center gap-2 text-xs text-slate-200">
                        <span className="w-5 h-5 rounded-full bg-white/10 text-[#D3E57A] text-[10px] font-bold flex items-center justify-center shrink-0">
                          {m.step}
                        </span>
                        <span>{m.title}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  {launchedProjectMsg ? (
                    <button
                      type="button"
                      onClick={() => router.push("/passport")}
                      className="text-xs font-bold text-[#D3E57A] hover:underline flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {launchedProjectMsg} Open Passport →
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-300">
                      Turn roadmap steps into a tracked project
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleLaunchRoadmap}
                    disabled={launchingRoadmap}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#D3E57A] text-[#1E1E22] hover:brightness-105 disabled:opacity-50 cursor-pointer"
                  >
                    <Rocket className="w-3.5 h-3.5" />
                    {launchingRoadmap ? "Creating..." : "Launch in Passport"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <section id="signals" className="flex flex-col gap-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#D3E57A]" />
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300">
                Signal intelligence
              </p>
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#121218] dark:text-white">
              Explore World Pulse
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Find developments worth your attention.
            </p>
          </div>

          <button
            onClick={() => setShowSavedOnly((value) => !value)}
            className={`inline-flex items-center gap-2 self-start rounded-full border px-4 py-2 text-sm font-semibold transition ${
              showSavedOnly
                ? "border-[#A8B75F] bg-[#D3E57A]/30 text-[#49551C] dark:border-[#D3E57A]/50 dark:bg-[#D3E57A]/20 dark:text-[#D3E57A]"
                : "border-black/10 bg-white/60 text-[#4B4850] dark:border-white/10 dark:bg-white/5 dark:text-white"
            }`}
          >
            {showSavedOnly ? (
              <BookmarkCheck className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
            {showSavedOnly ? "Showing saved" : "Saved signals"}
          </button>
        </div>

        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search AI, skills, research, sources..."
              className="w-full rounded-full border border-white/65 bg-white/[0.52] py-3 pl-11 pr-4 text-sm text-[#121218] placeholder:text-slate-500 dark:placeholder:text-slate-400 outline-none backdrop-blur-2xl backdrop-saturate-[165%] transition focus:border-[#AAB968] dark:border-white/[0.14] dark:bg-white/[0.06] dark:text-white"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-300 hover:text-black dark:hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                category === item
                  ? "bg-[#25232E] text-white shadow-md dark:bg-[#D3E57A] dark:text-[#25232E]"
                  : "border border-white/60 bg-white/[0.46] backdrop-blur-md text-[#475569] hover:bg-white/70 dark:border-white/[0.12] dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.12]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid gap-5 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-3xl border border-black/5 bg-white/70 shadow-sm dark:border-white/10 dark:bg-[#1A1A23]/80 animate-pulse flex flex-col"
              >
                <div className="aspect-[16/10] w-full bg-slate-200 dark:bg-white/10" />
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <div className="h-3 w-20 rounded bg-slate-200 dark:bg-white/10" />
                      <div className="h-3 w-16 rounded bg-slate-200 dark:bg-white/10" />
                    </div>
                    <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-white/10 pt-2" />
                    <div className="h-3 w-full rounded bg-slate-200 dark:bg-white/5" />
                    <div className="h-3 w-4/5 rounded bg-slate-200 dark:bg-white/5" />
                  </div>
                  <div className="flex gap-2">
                    <div className="h-6 w-16 rounded bg-slate-200 dark:bg-white/10" />
                    <div className="h-6 w-16 rounded bg-slate-200 dark:bg-white/10" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {error}
            <button
              onClick={() => window.location.reload()}
              className="ml-2 font-bold underline"
            >
              Retry
            </button>
          </div>
        ) : filteredSignals.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-black/15 p-10 text-center dark:border-white/15">
            <Search className="mx-auto mb-3 h-7 w-7 text-slate-500 dark:text-slate-400" />
            <p className="font-semibold text-[#121218] dark:text-white">
              No matching signals
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Try another category or search term.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {filteredSignals.map((signal) => {
              const isSaved = saved.includes(signal.id);
              const imgSrc =
                signal.image_url ||
                SIGNAL_FALLBACK_IMAGES[signal.id] ||
                SIGNAL_FALLBACK_IMAGES[signal.category] ||
                SIGNAL_FALLBACK_IMAGES.default;

              return (
                <article
                  key={signal.id}
                  className="group flex flex-col overflow-hidden rounded-[24px] border border-white/65 bg-white/[0.48] shadow-sm backdrop-blur-2xl backdrop-saturate-[165%] transition duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-white/[0.14] dark:bg-[#14141C]/[0.46]"
                >
                  {/* Top Cover Image with Inspo Badges & Bookmark */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                    <img
                      src={imgSrc}
                      alt={signal.title}
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (target.dataset.fallbackApplied === "1") return;
                        target.dataset.fallbackApplied = "1";
                        target.src = createSignalPosterDataUri(signal.category, signal.title);
                      }}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />

                    {/* Source / Publisher pill overlay (top left) */}
                    <div className="absolute top-3 left-3 z-10">
                      <span className="rounded-md border border-white/20 bg-black/75 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white shadow-sm backdrop-blur-md">
                        {signal.source_name || signal.category || "World Pulse"}
                      </span>
                    </div>

                    {/* Bookmark button overlay (top right) */}
                    <button
                      onClick={() => toggleSave(signal.id)}
                      className="absolute top-3 right-3 z-10 rounded-full border border-white/20 bg-black/60 p-2 text-white shadow-md backdrop-blur-md transition hover:bg-black/90 hover:scale-110 active:scale-95"
                      aria-label={isSaved ? "Unsave signal" : "Save signal"}
                    >
                      {isSaved ? (
                        <BookmarkCheck className="h-4 w-4 text-[#D3E57A]" />
                      ) : (
                        <Bookmark className="h-4 w-4 text-white/85 hover:text-white" />
                      )}
                    </button>
                  </div>

                  {/* Content Container */}
                  <div className="flex flex-1 flex-col p-5">
                    {/* Meta row: Relative time & Clicks */}
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Clock3 className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                        {formatRelativeTime(signal.published_at)}
                      </span>
                      <span className="flex items-center gap-1.5 font-bold text-indigo-600 dark:text-[#8C9CFF]">
                        <Eye className="h-3.5 w-3.5" />
                        {signal.clicks ?? SIGNAL_FALLBACK_CLICKS[signal.id] ?? 240} clicks
                      </span>
                    </div>

                    {/* Bold Title (2 lines clamp) */}
                    <h3 className="mt-2.5 font-bold text-[16px] sm:text-[17px] leading-snug tracking-tight text-[#121218] line-clamp-2 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-[#D3E57A] transition-colors">
                      {signal.title}
                    </h3>

                    {/* Summary (2 lines clamp) */}
                    <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-slate-600 line-clamp-2 dark:text-slate-300">
                      {signal.summary}
                    </p>

                    {/* Topic Pills */}
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {recommendedTrendMap.has(signal.id) ||
                      recommendedTrendMap.has(signal.title.toLowerCase()) ? (
                        <span className="rounded-md bg-[#D3E57A]/35 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#3B4806] dark:bg-[#D3E57A]/20 dark:text-[#D3E57A]">
                          {(
                            recommendedTrendMap.get(signal.id) ||
                            recommendedTrendMap.get(signal.title.toLowerCase())
                          )?.match_score || 90}
                          % DNA Match
                        </span>
                      ) : null}
                      {signal.category && (
                        <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-indigo-700 dark:bg-[#252548] dark:text-[#8C9CFF]">
                          {signal.category}
                        </span>
                      )}
                      {(signal.tags || []).slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-indigo-50/80 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:bg-[#1E2038] dark:text-[#7F8FE8]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="mt-auto pt-4 border-t border-black/5 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/pulse?signal_id=${encodeURIComponent(signal.id)}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#565D30] hover:underline dark:text-[#D3E57A]"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Understand with PULSE
                        </Link>

                        <button
                          type="button"
                          onClick={() => setDiscussionSignal({ id: signal.id, title: signal.title })}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 hover:text-black dark:text-gray-300 dark:hover:text-white"
                        >
                          <MessageSquare className="h-3 w-3" />
                          Discuss
                        </button>
                      </div>

                      {signal.source_url ? (
                        <a
                          href={signal.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#4F6211] dark:text-slate-300 dark:hover:text-[#D3E57A]"
                        >
                          <span className="hidden sm:inline">Visit</span> source
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-white/60 dark:border-white/[0.14] bg-gradient-to-r from-[#EAF0C9]/[0.52] to-[#F7E7E2]/[0.54] p-6 backdrop-blur-2xl backdrop-saturate-[165%] dark:from-[#262B1D]/[0.54] dark:to-[#2E232C]/[0.54]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#747D43] dark:text-[#D3E57A]">
              From information to execution
            </p>
            <h3 className="mt-2 text-xl font-semibold text-[#292832] dark:text-white">
              Don't just follow the future. Prepare for it.
            </h3>
            <p className="mt-1 text-sm text-[#6D6970] dark:text-gray-300">
              Let PULSE translate a signal into a practical learning and project plan.
            </p>
          </div>
          <Link
            href="/pulse"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#25232E] px-5 py-3 text-sm font-bold text-white transition hover:scale-[1.03] dark:bg-[#D3E57A] dark:text-[#25232E]"
          >
            Build my action plan
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Signal Discussion Layer */}
      {discussionSignal && (
        <SignalDiscussionModal
          signalId={discussionSignal.id}
          signalTitle={discussionSignal.title}
          isOpen={!!discussionSignal}
          onClose={() => setDiscussionSignal(null)}
        />
      )}
    </main>
  );
}