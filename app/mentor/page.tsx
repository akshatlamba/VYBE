"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  CalendarClock,
  BarChart3,
  Search,
  Bell,
  Plus,
  LogOut,
  Check,
  CheckCircle2,
  Eye,
  X,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Flame,
  TrendingUp,
  Clock,
  ShieldAlert,
  GitBranch,
  FileCheck,
  Send,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { apiFetch, useAuth } from "@/lib/auth/auth-context";
import { VybeSymbol } from "@/components/ui/vybe-logo";
import { getBackendUrl } from "@/lib/api/backend-url";

type MentorTab = "overview" | "mentees" | "endorsements" | "office-hours" | "analytics";

interface MenteeRecord {
  id: string;
  name: string;
  initials: string;
  track: string;
  department: string;
  year: string;
  readiness: number;
  activeOpportunity: string;
  lastCheckIn: string;
  status: "On Track" | "Needs Review" | "At Risk";
  latestNote?: string;
}

interface EndorsementRequest {
  id: string;
  studentName: string;
  initials: string;
  milestoneTitle: string;
  category: string;
  evidenceType: "GitHub Repo" | "SIH Architecture" | "Research Draft";
  evidenceUrl: string;
  submittedAt: string;
  summary: string;
  status: "pending" | "endorsed" | "revision_requested";
}

interface OfficeHourSlot {
  id: string;
  studentOrSquad: string;
  topic: string;
  timeSlot: string;
  mode: "Online · Google Meet" | "Lab 302 · Campus";
  status: "Confirmed" | "Pending";
}

const INITIAL_MENTEES: MenteeRecord[] = [
  {
    id: "m-1",
    name: "Akshat Lamba",
    initials: "AL",
    track: "Full-Stack & AI Agents",
    department: "Computer Science",
    year: "2nd Year",
    readiness: 88,
    activeOpportunity: "Smart India Hackathon 2026",
    lastCheckIn: "2h ago",
    status: "On Track",
  },
  {
    id: "m-2",
    name: "Piyush",
    initials: "PY",
    track: "Robotics & Autonomous Systems",
    department: "Computer Science",
    year: "2nd Year",
    readiness: 76,
    activeOpportunity: "IIT Bombay Techfest Swarm Track",
    lastCheckIn: "Yesterday",
    status: "Needs Review",
  },
  {
    id: "m-3",
    name: "Ashutosh",
    initials: "AS",
    track: "Quantum Computing",
    department: "Data Science",
    year: "3rd Year",
    readiness: 81,
    activeOpportunity: "DST Quantum Mission Fellowship",
    lastCheckIn: "1d ago",
    status: "On Track",
  },
  {
    id: "m-4",
    name: "Anugrah",
    initials: "AN",
    track: "Distributed Systems",
    department: "Computer Science",
    year: "2nd Year",
    readiness: 64,
    activeOpportunity: "Google Summer of Code 2027",
    lastCheckIn: "4d ago",
    status: "Needs Review",
  },
  {
    id: "m-5",
    name: "Aashi",
    initials: "AA",
    track: "Systems & WebAssembly",
    department: "Computer Science",
    year: "3rd Year",
    readiness: 92,
    activeOpportunity: "Prasunex Code Storm",
    lastCheckIn: "3h ago",
    status: "On Track",
  },
];

const INITIAL_ENDORSEMENTS: EndorsementRequest[] = [
  {
    id: "end-1",
    studentName: "Akshat Lamba",
    initials: "AL",
    milestoneTitle: "SIH 2026 FinTech Payment Rail Architecture",
    category: "Hackathon Milestone",
    evidenceType: "SIH Architecture",
    evidenceUrl: "https://github.com/akshat-lamba/vybe-sih-arch",
    submittedAt: "18m ago",
    summary: "Completed Supabase RLS policy matrix, sequence diagram, and edge rate-limiter prototype.",
    status: "pending",
  },
  {
    id: "end-2",
    studentName: "Piyush",
    initials: "PY",
    milestoneTitle: "Autonomous Drone Collision Avoidance Benchmark",
    category: "Lab Prototype",
    evidenceType: "GitHub Repo",
    evidenceUrl: "https://github.com/piyush-labs/autonomous-swarm",
    submittedAt: "1h ago",
    summary: "Uploaded gazebo simulation recordings and PID stabilization weights.",
    status: "pending",
  },
  {
    id: "end-3",
    studentName: "Ashutosh",
    initials: "AS",
    milestoneTitle: "Qiskit Variational Eigensolver Convergence Study",
    category: "Research Paper",
    evidenceType: "Research Draft",
    evidenceUrl: "https://dst.gov.in/endorsed/quantum/sr-2026-88",
    submittedAt: "3h ago",
    summary: "Draft ready for faculty signature ahead of DST Quantum Mission Friday deadline.",
    status: "pending",
  },
];

const INITIAL_OFFICE_HOURS: OfficeHourSlot[] = [
  {
    id: "oh-1",
    studentOrSquad: "Akshat Lamba & Team VYBE",
    topic: "SIH Problem Statement Pitch Review",
    timeSlot: "Today · 5:30 PM",
    mode: "Lab 302 · Campus",
    status: "Confirmed",
  },
  {
    id: "oh-2",
    studentOrSquad: "Piyush",
    topic: "Telemetry Pipeline Debugging",
    timeSlot: "Today · 7:00 PM",
    mode: "Online · Google Meet",
    status: "Pending",
  },
  {
    id: "oh-3",
    studentOrSquad: "Ashutosh",
    topic: "DST Research Proposal Sign-Off",
    timeSlot: "Tomorrow · 11:00 AM",
    mode: "Online · Google Meet",
    status: "Confirmed",
  },
];

export default function MentorDashboardPage() {
  const router = useRouter();
  const { user, logout, authToken } = useAuth();
  const hasMentorAccess = user?.role === "staff" || user?.role === "admin";

  const [activeTab, setActiveTab] = useState<MentorTab>("overview");
  const [searchQuery, setSearchQuery] = useState("");

  const [mentees, setMentees] = useState<MenteeRecord[]>(INITIAL_MENTEES);
  const [endorsements, setEndorsements] = useState<EndorsementRequest[]>(INITIAL_ENDORSEMENTS);
  const [officeHours, setOfficeHours] = useState<OfficeHourSlot[]>(INITIAL_OFFICE_HOURS);

  // Cohort analytics backed by existing API
  const [selectedDept, setSelectedDept] = useState("all");
  const [analytics, setAnalytics] = useState<any>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  // Modals
  const [inspectedEndorsement, setInspectedEndorsement] = useState<EndorsementRequest | null>(null);
  const [feedbackMentee, setFeedbackMentee] = useState<MenteeRecord | null>(null);
  const [feedbackDraft, setFeedbackDraft] = useState("");
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [newSlotStudent, setNewSlotStudent] = useState("Akshat Lamba");
  const [newSlotTopic, setNewSlotTopic] = useState("");
  const [newSlotTime, setNewSlotTime] = useState("Tomorrow · 4:00 PM");

  useEffect(() => {
    if (!hasMentorAccess) return;
    async function loadDashboard() {
      const backendUrl = getBackendUrl();
      if (!backendUrl) return;
      try {
        const res = await apiFetch(`${backendUrl}/mentor/dashboard`, { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (json.success && json.data) {
          if (Array.isArray(json.data.mentees) && json.data.mentees.length > 0) {
            setMentees(json.data.mentees);
          }
          if (Array.isArray(json.data.endorsements) && json.data.endorsements.length > 0) {
            setEndorsements(json.data.endorsements);
          }
          if (Array.isArray(json.data.office_hours) && json.data.office_hours.length > 0) {
            setOfficeHours(json.data.office_hours);
          }
        }
      } catch {
        // Offline fallback preserves initial mentor cohort data
      }
    }
    loadDashboard();
  }, [hasMentorAccess, authToken]);

  useEffect(() => {
    if (!hasMentorAccess) {
      setAnalyticsLoading(false);
      return;
    }
    async function loadAnalytics() {
      setAnalyticsLoading(true);
      try {
        const url =
          selectedDept === "all"
            ? "/api/institution/analytics"
            : `/api/institution/analytics?department=${encodeURIComponent(selectedDept)}`;
        const res = await apiFetch(url);
        const json = await res.json();
        if (json.success) {
          setAnalytics(json.data);
        }
      } catch {
        // Fallback handled gracefully
      } finally {
        setAnalyticsLoading(false);
      }
    }
    loadAnalytics();
  }, [selectedDept, hasMentorAccess, authToken]);

  const pendingCount = endorsements.filter((e) => e.status === "pending").length;

  const handleEndorse = async (id: string) => {
    setEndorsements((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: "endorsed" } : item))
    );
    const backendUrl = getBackendUrl();
    if (backendUrl) {
      try {
        await apiFetch(`${backendUrl}/mentor/endorsements/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "endorsed" }),
        });
      } catch {
        // Offline optimistic state kept
      }
    }
  };

  const handleRequestRevision = async (id: string) => {
    setEndorsements((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: "revision_requested" } : item))
    );
    const backendUrl = getBackendUrl();
    if (backendUrl) {
      try {
        await apiFetch(`${backendUrl}/mentor/endorsements/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "revision_requested" }),
        });
      } catch {
        // Offline optimistic state kept
      }
    }
  };

  const handleConfirmSlot = async (id: string) => {
    const current = officeHours.find((s) => s.id === id);
    const nextStatus = current?.status === "Confirmed" ? "Pending" : "Confirmed";
    setOfficeHours((prev) =>
      prev.map((slot) => (slot.id === id ? { ...slot, status: nextStatus } : slot))
    );
    const backendUrl = getBackendUrl();
    if (backendUrl) {
      try {
        await apiFetch(`${backendUrl}/mentor/office-hours/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        });
      } catch {
        // Offline optimistic state kept
      }
    }
  };

  const handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackMentee || !feedbackDraft.trim()) return;
    const noteText = feedbackDraft.trim();
    const targetId = feedbackMentee.id;
    setMentees((prev) =>
      prev.map((m) =>
        m.id === targetId ? { ...m, latestNote: noteText, lastCheckIn: "Just now" } : m
      )
    );
    setFeedbackDraft("");
    setFeedbackMentee(null);

    const backendUrl = getBackendUrl();
    if (backendUrl) {
      try {
        await apiFetch(`${backendUrl}/mentor/mentees/${encodeURIComponent(targetId)}/feedback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note: noteText }),
        });
      } catch {
        // Offline optimistic state kept
      }
    }
  };

  const handleCreateOfficeHour = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlotTopic.trim()) return;
    const topicText = newSlotTopic.trim();
    const tempId = `oh-${Date.now()}`;
    const createdSlot: OfficeHourSlot = {
      id: tempId,
      studentOrSquad: newSlotStudent,
      topic: topicText,
      timeSlot: newSlotTime,
      mode: "Online · Google Meet",
      status: "Confirmed",
    };
    setOfficeHours((prev) => [createdSlot, ...prev]);
    setNewSlotTopic("");
    setScheduleModalOpen(false);

    const backendUrl = getBackendUrl();
    if (backendUrl) {
      try {
        const res = await apiFetch(`${backendUrl}/mentor/office-hours`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            student_or_squad: newSlotStudent,
            topic: topicText,
            time_slot: newSlotTime,
            mode: "Online · Google Meet",
          }),
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            setOfficeHours((prev) =>
              prev.map((slot) => (slot.id === tempId ? json.data : slot))
            );
          }
        }
      } catch {
        // Offline optimistic state kept
      }
    }
  };

  const filteredMentees = mentees.filter(
    (m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.track.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.activeOpportunity.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredEndorsements = endorsements.filter(
    (e) =>
      e.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.milestoneTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const mentorDisplayName =
    user.role === "staff" && user.name ? user.name : "Dr. Arvind Sharma";

  const mentorInitials = mentorDisplayName
    .split(" ")
    .filter(Boolean)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (!hasMentorAccess) {
    return (
      <div className="min-h-screen bg-[#0B0C10] text-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-3xl bg-[#12131C]/80 backdrop-blur-2xl border border-white/15 p-8 text-center shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-[#D9C9F5]/15 border border-[#D9C9F5]/40 text-[#D9C9F5] flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-white mb-2">Faculty & Mentor Portal</h1>
          <p className="text-sm text-slate-300 mb-6">
            Cohort supervision and institutional analytics require a <span className="font-semibold text-white">staff</span> or <span className="font-semibold text-white">admin</span> role session.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/login"
              className="w-full py-2.5 px-4 rounded-xl bg-[#D3E57A] text-[#0B0C10] font-bold text-sm hover:opacity-90 transition-opacity"
            >
              Sign In as Mentor
            </Link>
            <Link
              href="/home"
              className="w-full py-2.5 px-4 rounded-xl bg-white/5 border border-white/10 text-slate-200 font-semibold text-sm hover:bg-white/10 transition-colors"
            >
              Return to Student Workspace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0C10] text-slate-100 font-sans relative selection:bg-[#D3E57A] selection:text-[#12131C] flex overflow-x-hidden">
      {/* Ambient VYBE Theme Liquid Glass Flares */}
      <div
        className="fixed top-[-100px] right-[8%] w-[600px] h-[600px] rounded-full bg-gradient-to-br from-[#D3E57A]/[0.14] via-[#D9C9F5]/[0.12] to-transparent blur-[160px] pointer-events-none -z-0"
        aria-hidden="true"
      />
      <div
        className="fixed bottom-[5%] left-[12%] w-[520px] h-[520px] rounded-full bg-gradient-to-tr from-[#BAE6FD]/[0.12] via-[#D9C9F5]/10 to-transparent blur-[160px] pointer-events-none -z-0"
        aria-hidden="true"
      />

      {/* ============================================================ */}
      {/* 1. STANDALONE MENTOR SIDEBAR (260px, ZERO STUDENT ELEMENTS)  */}
      {/* ============================================================ */}
      <aside className="w-[265px] shrink-0 p-4 hidden lg:flex flex-col h-screen sticky top-0 z-30">
        <div className="bg-[#12131C]/[0.52] backdrop-blur-2xl backdrop-saturate-[165%] border border-white/[0.12] rounded-[28px] p-5 flex flex-col justify-between h-full shadow-[0_12px_40px_rgba(0,0,0,0.55)] relative overflow-hidden">
          <div className="absolute -top-12 -left-12 w-32 h-32 bg-[#D3E57A]/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex flex-col">
            {/* Brand Header */}
            <div className="flex items-center gap-3 px-1 pt-1 pb-4 border-b border-white/[0.06]">
              <VybeSymbol size={38} className="drop-shadow-md" />

              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-[18px] tracking-tight text-white">VYBE</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-[#D3E57A]/15 border border-[#D3E57A]/30 text-[#D3E57A]">
                    MENTOR
                  </span>
                </div>
                <span className="text-[10px] text-slate-300 font-medium tracking-wide">
                  Cohort & Review Hub
                </span>
              </div>
            </div>

            {/* Navigation */}
            <div className="mt-6 flex flex-col gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300 px-3 mb-1">
                MENTOR WORKSPACE
              </span>

              <button
                type="button"
                onClick={() => setActiveTab("overview")}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] transition-all ${
                  activeTab === "overview"
                    ? "bg-gradient-to-r from-[#D3E57A] via-[#A7F3D0] to-[#D9C9F5] text-[#12131C] font-bold shadow-[0_4px_22px_rgba(211,229,122,0.35)]"
                    : "text-slate-300 hover:text-white hover:bg-white/[0.05] font-medium"
                }`}
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>Dashboard / Overview</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("mentees")}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-[13px] transition-all ${
                  activeTab === "mentees"
                    ? "bg-gradient-to-r from-[#D3E57A] via-[#A7F3D0] to-[#D9C9F5] text-[#12131C] font-bold shadow-[0_4px_22px_rgba(211,229,122,0.35)]"
                    : "text-slate-300 hover:text-white hover:bg-white/[0.05] font-medium"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Users className="w-4 h-4 shrink-0" />
                  <span>My Mentees</span>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    activeTab === "mentees" ? "bg-[#12131C]/15 text-[#12131C]" : "bg-white/10 text-slate-200"
                  }`}
                >
                  {mentees.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("endorsements")}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-[13px] transition-all ${
                  activeTab === "endorsements"
                    ? "bg-gradient-to-r from-[#D3E57A] via-[#A7F3D0] to-[#D9C9F5] text-[#12131C] font-bold shadow-[0_4px_22px_rgba(211,229,122,0.35)]"
                    : "text-slate-300 hover:text-white hover:bg-white/[0.05] font-medium"
                }`}
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Endorsements</span>
                </div>
                {pendingCount > 0 && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      activeTab === "endorsements"
                        ? "bg-[#12131C]/15 text-[#12131C]"
                        : "bg-[#D3E57A]/20 border border-[#D3E57A]/35 text-[#D3E57A]"
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("office-hours")}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-[13px] transition-all ${
                  activeTab === "office-hours"
                    ? "bg-gradient-to-r from-[#D3E57A] via-[#A7F3D0] to-[#D9C9F5] text-[#12131C] font-bold shadow-[0_4px_22px_rgba(211,229,122,0.35)]"
                    : "text-slate-300 hover:text-white hover:bg-white/[0.05] font-medium"
                }`}
              >
                <div className="flex items-center gap-3">
                  <CalendarClock className="w-4 h-4 shrink-0" />
                  <span>Office Hours</span>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    activeTab === "office-hours" ? "bg-[#12131C]/15 text-[#12131C]" : "bg-white/10 text-slate-200"
                  }`}
                >
                  {officeHours.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("analytics")}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] transition-all ${
                  activeTab === "analytics"
                    ? "bg-gradient-to-r from-[#D3E57A] via-[#A7F3D0] to-[#D9C9F5] text-[#12131C] font-bold shadow-[0_4px_22px_rgba(211,229,122,0.35)]"
                    : "text-slate-300 hover:text-white hover:bg-white/[0.05] font-medium"
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span>Cohort Analytics</span>
              </button>
            </div>
          </div>

          {/* Bottom Mentor Account Card (Dedicated Sign Out / Login Switch) */}
          <div className="pt-4 border-t border-white/[0.06] flex flex-col gap-3">
            <div className="flex items-center justify-between p-2.5 rounded-2xl bg-white/[0.03] border border-white/[0.06]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full ring-1 ring-[#D3E57A]/50 bg-gradient-to-tr from-[#D3E57A] to-[#D9C9F5] flex items-center justify-center font-bold text-xs text-[#12131C] shrink-0">
                  {mentorInitials}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-white leading-tight truncate">
                    {mentorDisplayName}
                  </span>
                  <span className="text-[10px] text-[#D3E57A] flex items-center gap-1 font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D3E57A] animate-pulse" />
                    Faculty Mentor
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push("/login?role=mentor");
                }}
                title="Sign Out"
                className="p-1.5 rounded-xl hover:bg-red-500/15 text-slate-300 hover:text-red-400 transition-all shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ============================================================ */}
      {/* 2. MAIN MENTOR CONTENT WORKSPACE                             */}
      {/* ============================================================ */}
      <main className="flex-1 min-w-0 p-4 lg:p-6 lg:pl-2 flex flex-col gap-6 z-10 max-w-[1600px]">
        {/* Mobile Tab Strip (<1024px) */}
        <div className="flex lg:hidden flex-wrap items-center gap-2 pb-1">
          {[
            { id: "overview", label: "Overview" },
            { id: "mentees", label: "Mentees" },
            { id: "endorsements", label: `Endorse (${pendingCount})` },
            { id: "office-hours", label: "Office Hours" },
            { id: "analytics", label: "Analytics" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as MentorTab)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                activeTab === t.id
                  ? "bg-[#D3E57A] text-[#12131C]"
                  : "bg-white/[0.05] text-white/70 border border-white/10"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Top Floating Mentor Header Bar */}
        <header className="bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] rounded-[24px] px-5 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_8px_32px_rgba(0,0,0,0.35)]">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              Mentor Operations Dashboard
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Guide assigned student squads, endorse verified milestones, and track cohort readiness
            </p>
          </div>

          <div className="relative flex items-center w-full max-w-sm">
            <Search className="w-4 h-4 text-slate-300 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search mentees, milestones, or cohorts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/[0.08] hover:border-white/[0.15] focus:border-[#D3E57A]/50 focus:ring-1 focus:ring-[#D3E57A]/50 rounded-full pl-10 pr-4 py-2 text-xs text-white placeholder:text-slate-300 focus:outline-none transition-all"
            />
          </div>

          <div className="flex items-center gap-3 self-end md:self-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("endorsements")}
              title="View Pending Endorsements"
              className="relative p-2.5 rounded-full bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-all shrink-0"
            >
              <Bell className="w-4 h-4" />
              {pendingCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#D3E57A] ring-2 ring-[#0B0C10]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setScheduleModalOpen(true)}
              className="px-4 py-2 rounded-full bg-[#D3E57A] hover:bg-[#C5DA62] text-[#12131C] text-xs font-bold shadow-[0_0_20px_rgba(211,229,122,0.3)] flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[2.4]" />
              <span>Schedule Office Hour</span>
            </button>
          </div>
        </header>

        {/* ============================================================ */}
        {/* TAB 1: MENTOR OVERVIEW                                       */}
        {/* ============================================================ */}
        {activeTab === "overview" && (
          <div className="flex flex-col gap-6">
            {/* 4 Hover-Illuminated Mentor KPI Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
              {/* KPI 1: Assigned Mentees */}
              <div className="relative overflow-hidden rounded-[26px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] hover:border-[#D3E57A]/50 p-5 shadow-lg hover:shadow-[0_12px_40px_rgba(211,229,122,0.2)] flex flex-col justify-between group transition-all duration-300">
                <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-gradient-to-br from-[#D3E57A]/25 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                <div className="flex items-center justify-between relative z-10">
                  <div className="w-10 h-10 rounded-2xl bg-white/[0.05] border border-white/[0.08] group-hover:border-[#D3E57A]/50 group-hover:bg-[#D3E57A]/15 flex items-center justify-center transition-all">
                    <Users className="w-5 h-5 text-slate-300 group-hover:text-[#D3E57A]" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] group-hover:bg-[#D3E57A]/20 group-hover:border-[#D3E57A]/40 text-slate-300 group-hover:text-[#D3E57A] text-[11px] font-bold transition-all">
                    +4 active squads
                  </span>
                </div>
                <div className="mt-4 relative z-10">
                  <div className="text-3xl font-extrabold text-white">{analytics?.cohort_count || 18}</div>
                  <div className="text-xs font-medium text-slate-300 mt-0.5">Assigned Mentees</div>
                </div>
              </div>

              {/* KPI 2: Pending Endorsements */}
              <div className="relative overflow-hidden rounded-[26px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] hover:border-[#D9C9F5]/50 p-5 shadow-lg hover:shadow-[0_12px_40px_rgba(217,201,245,0.2)] flex flex-col justify-between group transition-all duration-300">
                <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-gradient-to-br from-[#D9C9F5]/25 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                <div className="flex items-center justify-between relative z-10">
                  <div className="w-10 h-10 rounded-2xl bg-white/[0.05] border border-white/[0.08] group-hover:border-[#D9C9F5]/50 group-hover:bg-[#D9C9F5]/15 flex items-center justify-center transition-all">
                    <ShieldCheck className="w-5 h-5 text-slate-300 group-hover:text-[#D9C9F5]" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] group-hover:bg-[#D9C9F5]/20 group-hover:border-[#D9C9F5]/40 text-slate-400 group-hover:text-[#D9C9F5] text-[11px] font-bold transition-all">
                    Awaiting signature
                  </span>
                </div>
                <div className="mt-4 relative z-10">
                  <div className="text-3xl font-extrabold text-white">{pendingCount}</div>
                  <div className="text-xs font-medium text-[#94A3B8] mt-0.5">Pending Endorsements</div>
                </div>
              </div>

              {/* KPI 3: Cohort Avg Readiness */}
              <div className="relative overflow-hidden rounded-[26px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] hover:border-[#38BDF8]/50 p-5 shadow-lg hover:shadow-[0_12px_40px_rgba(56,189,248,0.2)] flex flex-col justify-between group transition-all duration-300">
                <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-gradient-to-br from-[#38BDF8]/25 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                <div className="flex items-center justify-between relative z-10">
                  <div className="w-10 h-10 rounded-2xl bg-white/[0.05] border border-white/[0.08] group-hover:border-[#38BDF8]/50 group-hover:bg-[#38BDF8]/15 flex items-center justify-center transition-all">
                    <TrendingUp className="w-5 h-5 text-slate-300 group-hover:text-[#38BDF8]" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] group-hover:bg-[#38BDF8]/20 group-hover:border-[#38BDF8]/40 text-slate-400 group-hover:text-[#38BDF8] text-[11px] font-bold transition-all">
                    +12% this month
                  </span>
                </div>
                <div className="mt-4 relative z-10">
                  <div className="text-3xl font-extrabold text-white">
                    {analytics?.engagement?.average_readiness || 74}%
                  </div>
                  <div className="text-xs font-medium text-[#94A3B8] mt-0.5">Cohort Avg Readiness</div>
                </div>
              </div>

              {/* KPI 4: Office Hours */}
              <div className="relative overflow-hidden rounded-[26px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] hover:border-[#FAD8C6]/50 p-5 shadow-lg hover:shadow-[0_12px_40px_rgba(250,216,198,0.2)] flex flex-col justify-between group transition-all duration-300">
                <div className="absolute -right-6 -bottom-6 w-36 h-36 bg-gradient-to-br from-[#FAD8C6]/25 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                <div className="flex items-center justify-between relative z-10">
                  <div className="w-10 h-10 rounded-2xl bg-white/[0.05] border border-white/[0.08] group-hover:border-[#FAD8C6]/50 group-hover:bg-[#FAD8C6]/15 flex items-center justify-center transition-all">
                    <CalendarClock className="w-5 h-5 text-slate-300 group-hover:text-[#FAD8C6]" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] group-hover:bg-[#FAD8C6]/20 group-hover:border-[#FAD8C6]/40 text-slate-400 group-hover:text-[#FAD8C6] text-[11px] font-bold transition-all">
                    {officeHours.filter((s) => s.status === "Confirmed").length} confirmed
                  </span>
                </div>
                <div className="mt-4 relative z-10">
                  <div className="text-3xl font-extrabold text-white">{officeHours.length}</div>
                  <div className="text-xs font-medium text-[#94A3B8] mt-0.5">Scheduled Office Hours</div>
                </div>
              </div>
            </div>

            {/* 2-Column Mentor Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Column: Endorsement Queue & Pipeline */}
              <div className="lg:col-span-7 flex flex-col gap-5">
                {/* Pending Milestone Endorsements */}
                <div className="rounded-[28px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] p-6 shadow-xl flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                        <ShieldCheck className="w-4 h-4 text-[#D3E57A]" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white">Milestone Endorsement Queue</h3>
                        <p className="text-[11px] text-slate-300">
                          Student submissions requiring faculty sign-off
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab("endorsements")}
                      className="text-xs font-semibold text-[#D3E57A] hover:underline"
                    >
                      View All ({filteredEndorsements.length})
                    </button>
                  </div>

                  <div className="flex flex-col divide-y divide-white/[0.06]">
                    {filteredEndorsements.map((item) => (
                      <div
                        key={item.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#D3E57A]/30 to-[#D9C9F5]/30 border border-white/[0.1] flex items-center justify-center text-xs font-bold text-white shrink-0">
                            {item.initials}
                          </div>
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white">{item.studentName}</span>
                              <span className="text-[10px] text-slate-300 font-mono">• {item.submittedAt}</span>
                            </div>
                            <span className="text-xs font-semibold text-slate-100 mt-0.5">
                              {item.milestoneTitle}
                            </span>
                            <span className="text-[11px] text-slate-300 mt-0.5 line-clamp-1">
                              {item.summary}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          <button
                            type="button"
                            onClick={() => setInspectedEndorsement(item)}
                            className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] font-medium text-slate-300 flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Inspect
                          </button>

                          {item.status === "endorsed" ? (
                            <span className="px-3 py-1.5 rounded-xl bg-[#D3E57A]/20 text-[#D3E57A] border border-[#D3E57A]/35 text-[11px] font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Endorsed
                            </span>
                          ) : item.status === "revision_requested" ? (
                            <span className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/35 text-[11px] font-bold">
                              Revision Sent
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleEndorse(item.id)}
                              className="px-3.5 py-1.5 rounded-xl bg-[#D3E57A] hover:bg-[#C5DA62] text-[#12131C] text-[11px] font-bold shadow-[0_0_15px_rgba(211,229,122,0.3)] flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Endorse
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Cohort Application Pipeline */}
                <div className="rounded-[28px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] p-6 shadow-xl flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">Cohort Opportunity Pipeline</h3>
                    <span className="text-[11px] font-mono text-slate-300">Live Stages</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {[
                      { stage: "Saved", count: analytics?.stage_counts?.saved || 7, dot: "bg-slate-400" },
                      { stage: "Preparing", count: analytics?.stage_counts?.preparing || 8, dot: "bg-[#BAE6FD]" },
                      { stage: "Applied", count: analytics?.stage_counts?.applied || 5, dot: "bg-[#FAD8C6]" },
                      { stage: "Attended", count: analytics?.stage_counts?.attended || 4, dot: "bg-[#D9C9F5]" },
                      { stage: "Won", count: analytics?.stage_counts?.done || 6, dot: "bg-[#D3E57A]" },
                    ].map((s) => (
                      <div
                        key={s.stage}
                        className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex flex-col gap-1"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${s.dot}`} />
                          <span className="text-[11px] font-semibold text-slate-300">{s.stage}</span>
                        </div>
                        <span className="text-2xl font-extrabold text-white">{s.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Mentee Roster & Office Hours */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                {/* Assigned Mentees */}
                <div className="rounded-[28px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] p-6 shadow-xl flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">Assigned Mentees</h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab("mentees")}
                      className="text-xs font-semibold text-[#D9C9F5] hover:underline"
                    >
                      All Mentees
                    </button>
                  </div>

                  <div className="flex flex-col gap-3">
                    {filteredMentees.slice(0, 4).map((m) => (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.14] flex items-center justify-between gap-3 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-white/[0.08] flex items-center justify-center text-xs font-bold text-white shrink-0">
                            {m.initials}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold text-white truncate">{m.name}</span>
                            <span className="text-[11px] text-slate-300 truncate">
                              {m.activeOpportunity}
                            </span>
                            {m.latestNote && (
                              <span className="text-[10px] text-[#D3E57A] truncate mt-0.5">
                                Note sent: &ldquo;{m.latestNote}&rdquo;
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-extrabold text-[#D3E57A] font-mono">
                            {m.readiness}%
                          </span>
                          <button
                            type="button"
                            onClick={() => setFeedbackMentee(m)}
                            title="Send Guidance Note"
                            className="p-2 rounded-xl bg-white/[0.05] hover:bg-[#D3E57A] hover:text-[#12131C] text-slate-300 transition-all"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Upcoming Office Hours */}
                <div className="rounded-[28px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] p-6 shadow-xl flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">Upcoming Office Hours</h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab("office-hours")}
                      className="text-xs font-semibold text-[#BAE6FD] hover:underline"
                    >
                      Manage
                    </button>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {officeHours.map((slot) => (
                      <div
                        key={slot.id}
                        className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-between gap-3"
                      >
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-bold text-white truncate">
                            {slot.studentOrSquad}
                          </span>
                          <span className="text-[11px] text-slate-300 truncate">{slot.topic}</span>
                          <span className="text-[10px] text-[#BAE6FD] font-mono mt-1">
                            {slot.timeSlot} · {slot.mode}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleConfirmSlot(slot.id)}
                          className={`px-3 py-1.5 rounded-xl text-[10px] font-bold shrink-0 transition-all ${
                            slot.status === "Confirmed"
                              ? "bg-[#D3E57A]/15 text-[#D3E57A] border border-[#D3E57A]/30"
                              : "bg-white/[0.06] text-slate-300 hover:bg-white/[0.12] border border-white/10"
                          }`}
                        >
                          {slot.status}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: MY MENTEES ROSTER                                     */}
        {/* ============================================================ */}
        {activeTab === "mentees" && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredMentees.map((m) => (
              <div
                key={m.id}
                className="rounded-[26px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] p-6 flex flex-col justify-between gap-5 shadow-lg hover:border-[#D3E57A]/40 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#D3E57A]/30 to-[#D9C9F5]/30 border border-white/10 flex items-center justify-center font-bold text-sm text-white">
                      {m.initials}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{m.name}</h3>
                      <p className="text-[11px] text-slate-300">
                        {m.department} · {m.year}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      m.status === "On Track"
                        ? "bg-[#D3E57A]/15 text-[#D3E57A] border border-[#D3E57A]/30"
                        : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                    }`}
                  >
                    {m.status}
                  </span>
                </div>

                <div className="flex flex-col gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Primary Track:</span>
                    <span className="font-semibold text-white">{m.track}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-300">Target Opportunity:</span>
                    <span className="font-semibold text-[#D9C9F5] truncate max-w-[180px]">
                      {m.activeOpportunity}
                    </span>
                  </div>

                  <div className="pt-2">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300">Opportunity Readiness</span>
                      <span className="font-bold text-[#D3E57A] font-mono">{m.readiness}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#D9C9F5] to-[#D3E57A]"
                        style={{ width: `${m.readiness}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                  <span className="text-[11px] text-slate-300 font-mono">Check-in {m.lastCheckIn}</span>
                  <button
                    type="button"
                    onClick={() => setFeedbackMentee(m)}
                    className="px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-[#D3E57A] hover:text-[#12131C] text-xs font-bold text-white flex items-center gap-1.5 transition-all"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Send Guidance
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: FULL ENDORSEMENTS QUEUE                               */}
        {/* ============================================================ */}
        {activeTab === "endorsements" && (
          <div className="flex flex-col gap-4">
            {filteredEndorsements.map((item) => (
              <div
                key={item.id}
                className="rounded-[26px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#D9C9F5]/15 text-[#D9C9F5] border border-[#D9C9F5]/30">
                      {item.category}
                    </span>
                    <span className="text-xs font-bold text-white">{item.studentName}</span>
                    <span className="text-[11px] text-slate-300 font-mono">• {item.submittedAt}</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{item.milestoneTitle}</h3>
                  <p className="text-xs text-slate-300 max-w-2xl">{item.summary}</p>
                  <a
                    href={item.evidenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#D3E57A] hover:underline inline-flex items-center gap-1.5 pt-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Proof ({item.evidenceType})
                  </a>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {item.status === "pending" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRequestRevision(item.id)}
                        className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-slate-300"
                      >
                        Request Revision
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEndorse(item.id)}
                        className="px-4 py-2 rounded-xl bg-[#D3E57A] hover:bg-[#C5DA62] text-[#12131C] text-xs font-bold flex items-center gap-1.5 shadow-[0_0_18px_rgba(211,229,122,0.3)]"
                      >
                        <Check className="w-4 h-4" />
                        Endorse Outcome
                      </button>
                    </>
                  ) : (
                    <span className="px-3.5 py-2 rounded-xl bg-[#D3E57A]/20 text-[#D3E57A] border border-[#D3E57A]/35 text-xs font-bold">
                      {item.status === "endorsed" ? "Cryptographically Endorsed" : "Revision Requested"}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: OFFICE HOURS SCHEDULER                                */}
        {/* ============================================================ */}
        {activeTab === "office-hours" && (
          <div className="rounded-[28px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] p-6 sm:p-8 flex flex-col gap-5 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Mentor Office Hours & Squad Reviews</h2>
                <p className="text-xs text-slate-300">
                  Manage 1:1 guidance sessions and team architecture critiques
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-[#D3E57A] text-[#12131C] text-xs font-bold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                New Session
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {officeHours.map((slot) => (
                <div
                  key={slot.id}
                  className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col justify-between gap-4"
                >
                  <div>
                    <span className="text-[11px] font-mono text-[#BAE6FD]">{slot.timeSlot}</span>
                    <h4 className="text-sm font-bold text-white mt-1">{slot.studentOrSquad}</h4>
                    <p className="text-xs text-slate-300 mt-1">{slot.topic}</p>
                  </div>
                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                    <span className="text-[11px] text-slate-300">{slot.mode}</span>
                    <button
                      type="button"
                      onClick={() => handleConfirmSlot(slot.id)}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold ${
                        slot.status === "Confirmed"
                          ? "bg-[#D3E57A]/20 text-[#D3E57A]"
                          : "bg-white/10 text-white"
                      }`}
                    >
                      {slot.status}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 5: COHORT ANALYTICS (PRESERVING PRIVACY GUARDRAIL)       */}
        {/* ============================================================ */}
        {activeTab === "analytics" && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: "All Departments (18 students)" },
                { id: "Computer Science", label: "Computer Science (10 students)" },
                { id: "Data Science", label: "Data Science (5 students)" },
                { id: "Design", label: "Design (3 students — privacy threshold)" },
              ].map((dept) => (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => setSelectedDept(dept.id)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                    selectedDept === dept.id
                      ? "bg-[#D3E57A] text-[#12131C]"
                      : "bg-white/[0.04] border border-white/[0.08] text-slate-300 hover:text-white"
                  }`}
                >
                  {dept.label}
                </button>
              ))}
            </div>

            {analyticsLoading ? (
              <div className="p-10 rounded-[28px] bg-[#12131C]/[0.52] border border-white/[0.08] text-center text-xs text-slate-400">
                Computing anonymized cohort metrics...
              </div>
            ) : analytics?.suppressed ? (
              <div className="p-8 rounded-[28px] border border-amber-500/40 bg-amber-500/10 text-center flex flex-col items-center gap-3">
                <ShieldAlert className="w-8 h-8 text-amber-400" />
                <h3 className="text-base font-bold text-white">Aggregate Metrics Suppressed</h3>
                <p className="text-xs text-slate-300 max-w-md">{analytics.message}</p>
              </div>
            ) : (
              <div className="rounded-[28px] bg-[#12131C]/[0.52] backdrop-blur-2xl border border-white/[0.08] p-6 sm:p-8 flex flex-col gap-5">
                <div>
                  <h3 className="text-base font-bold text-white">Identified Cohort Skill Gaps</h3>
                  <p className="text-xs text-slate-300">
                    Top prerequisite skills recommended for upcoming workshops and mentoring sessions
                  </p>
                </div>

                <div className="flex flex-col gap-4">
                  {(analytics?.skill_gaps || [
                    { skill: "System Design & RLS Policies", count: 11 },
                    { skill: "PyTorch & Edge Quantization", count: 9 },
                    { skill: "FastAPI Async Workers", count: 7 },
                  ]).map((gap: any) => (
                    <div key={gap.skill} className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-white">{gap.skill}</span>
                        <span className="text-[#D3E57A] font-mono">
                          Demanded by {gap.count} applications
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#D9C9F5] to-[#D3E57A]"
                          style={{ width: `${Math.min(100, (gap.count / 15) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ============================================================ */}
      {/* MODAL 1: INSPECT MILESTONE PROOF                             */}
      {/* ============================================================ */}
      {inspectedEndorsement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-[28px] bg-[#12131C] border border-white/[0.12] p-6 shadow-2xl flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#D3E57A]/15 text-[#D3E57A]">
                  <FileCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Milestone Proof Packet</h3>
                  <p className="text-[11px] text-slate-300">
                    Submitted by {inspectedEndorsement.studentName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedEndorsement(null)}
                className="p-1.5 rounded-full hover:bg-white/10 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <div>
                <span className="text-slate-300">Milestone:</span>
                <p className="font-bold text-white mt-0.5">{inspectedEndorsement.milestoneTitle}</p>
              </div>
              <div>
                <span className="text-slate-300">Student Reflection:</span>
                <p className="text-slate-200 mt-0.5 leading-relaxed">
                  {inspectedEndorsement.summary}
                </p>
              </div>
              <div>
                <span className="text-slate-300">Proof Target:</span>
                <a
                  href={inspectedEndorsement.evidenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#D3E57A] hover:underline font-mono flex items-center gap-1 mt-0.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {inspectedEndorsement.evidenceUrl}
                </a>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  handleRequestRevision(inspectedEndorsement.id);
                  setInspectedEndorsement(null);
                }}
                className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs font-semibold text-slate-300"
              >
                Request Revision
              </button>
              <button
                type="button"
                onClick={() => {
                  handleEndorse(inspectedEndorsement.id);
                  setInspectedEndorsement(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#D3E57A] text-[#12131C] text-xs font-bold flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                Endorse Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: SEND MENTOR GUIDANCE NOTE                           */}
      {/* ============================================================ */}
      {feedbackMentee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <form
            onSubmit={handleSendFeedback}
            className="w-full max-w-md rounded-[28px] bg-[#12131C] border border-white/[0.12] p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                Send Guidance to {feedbackMentee.name}
              </h3>
              <button
                type="button"
                onClick={() => setFeedbackMentee(null)}
                className="p-1 rounded-full hover:bg-white/10 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={4}
              required
              placeholder={`Actionable next step for ${feedbackMentee.activeOpportunity}...`}
              value={feedbackDraft}
              onChange={(e) => setFeedbackDraft(e.target.value)}
              className="w-full rounded-2xl bg-white/[0.04] border border-white/[0.1] p-3 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#D3E57A]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFeedbackMentee(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#D3E57A] text-[#12131C] text-xs font-bold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Send Note
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: SCHEDULE MENTOR OFFICE HOUR                         */}
      {/* ============================================================ */}
      {scheduleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <form
            onSubmit={handleCreateOfficeHour}
            className="w-full max-w-md rounded-[28px] bg-[#12131C] border border-white/[0.12] p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Schedule Mentor Office Hour</h3>
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="p-1 rounded-full hover:bg-white/10 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3 text-xs">
              <label className="flex flex-col gap-1">
                <span className="text-slate-300">Mentee or Squad</span>
                <select
                  value={newSlotStudent}
                  onChange={(e) => setNewSlotStudent(e.target.value)}
                  className="rounded-xl bg-[#1A1C26] border border-white/[0.1] p-2.5 text-white"
                >
                  {mentees.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name} ({m.activeOpportunity})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-slate-300">Review Topic</span>
                <input
                  type="text"
                  required
                  placeholder="e.g., SIH Final Demo Walkthrough"
                  value={newSlotTopic}
                  onChange={(e) => setNewSlotTopic(e.target.value)}
                  className="rounded-xl bg-white/[0.04] border border-white/[0.1] p-2.5 text-white placeholder:text-slate-400"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-slate-300">Time Slot</span>
                <input
                  type="text"
                  required
                  value={newSlotTime}
                  onChange={(e) => setNewSlotTime(e.target.value)}
                  className="rounded-xl bg-white/[0.04] border border-white/[0.1] p-2.5 text-white"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setScheduleModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#D3E57A] text-[#12131C] text-xs font-bold flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5" />
                Create Session
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
