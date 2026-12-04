"use client";

import React, { useState, useEffect, useCallback } from "react";
import { apiFetch, useAuth } from "@/lib/auth/auth-context";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FilterChips } from "@/components/ui/filter-chips";
import { VerificationBadge, SkillTag } from "@/components/ui/badge";
import { SkillBadge } from "@/components/ui/skill-badge";
import { TimelineItem } from "@/components/ui/timeline-item";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import {
  Award,
  ShieldCheck,
  Link2,
  ExternalLink,
  Plus,
  Share2,
  CheckCircle2,
  Pencil,
  Circle,
  Clock,
  BarChart3,
  ListChecks,
  AlertCircle,
  X,
} from "lucide-react";
import {
  OUTCOMES_STORE,
  GrowthOutcome,
  PERSONAS,
  ProjectMilestone,
} from "@/lib/data/mock-db";
import { api } from "@/lib/api/client";

interface GrowthSummaryData {
  student_id: number;
  total_records: number;
  verified_count: number;
  link_supported_count: number;
  self_reported_count: number;
  total_milestones: number;
  completed_milestones: number;
  completion_rate: number;
  status_counts?: {
    not_started: number;
    in_progress: number;
    completed: number;
  };
  skills_gained: string[];
}

const PROJECT_STATUS_META: Record<
  string,
  { label: string; className: string }
> = {
  completed: {
    label: "Completed",
    className:
      "bg-[#5BAE75]/15 text-[#2B7343] dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  in_progress: {
    label: "In Progress",
    className:
      "bg-[#2F6BFF]/15 text-[#1E4FBF] dark:bg-blue-500/15 dark:text-blue-300",
  },
  not_started: {
    label: "Not Started",
    className:
      "bg-black/5 text-gray-600 dark:bg-white/10 dark:text-gray-300",
  },
};

function computeProjectProgress(milestones: ProjectMilestone[] = []) {
  const total = milestones.length;
  const completed = milestones.filter((m) => m.status === "completed").length;
  return {
    total_milestones: total,
    completed_milestones: completed,
    percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}

export default function GrowthPassportPage() {
  const [filter, setFilter] = useState<string>("all");
  const [outcomes, setOutcomes] = useState<GrowthOutcome[]>(OUTCOMES_STORE);
  const [summary, setSummary] = useState<GrowthSummaryData | null>(null);
  const [summaryLive, setSummaryLive] = useState(false);
  const [passportNotice, setPassportNotice] = useState<{
    text: string;
    tone: "success" | "error";
  } | null>(null);

  const showNotice = useCallback((text: string, tone: "success" | "error" = "success") => {
    setPassportNotice({ text, tone });
  }, []);

  useEffect(() => {
    if (!passportNotice) return;
    const t = setTimeout(() => setPassportNotice(null), 4000);
    return () => clearTimeout(t);
  }, [passportNotice]);

  // Add Achievement Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newRole, setNewRole] = useState("Project Contributor");
  const [newReflection, setNewReflection] = useState("");
  const [newSkills, setNewSkills] = useState("");
  const [newEvidenceUrl, setNewEvidenceUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Project Modal
  const [editingOutcome, setEditingOutcome] = useState<GrowthOutcome | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editRole, setEditRole] = useState("");
  const [editReflection, setEditReflection] = useState("");
  const [editStatus, setEditStatus] = useState<"not_started" | "in_progress" | "completed">("not_started");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Attach Evidence Modal
  const [evidenceTarget, setEvidenceTarget] = useState<GrowthOutcome | null>(null);
  const [evidenceTitle, setEvidenceTitle] = useState("GitHub Repository");
  const [evidenceType, setEvidenceType] = useState<"github" | "demo" | "documentation" | "project_link">("github");
  const [evidenceUrlInput, setEvidenceUrlInput] = useState("");
  const [isSavingEvidence, setIsSavingEvidence] = useState(false);

  // Inline Add Sub-Milestone per Project
  const [addingMilestoneFor, setAddingMilestoneFor] = useState<string | null>(null);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newMilestoneDesc, setNewMilestoneDesc] = useState("");
  const [isSavingMilestone, setIsSavingMilestone] = useState(false);

  // Project Detail Inspector (GET /growth-passport/projects/{project_id})
  const [inspectedOutcome, setInspectedOutcome] = useState<GrowthOutcome | null>(null);
  const [loadingInspect, setLoadingInspect] = useState(false);

  const { user } = useAuth();
  const student = PERSONAS.beginner;
  const activeStudentId = user?.id || 1;

  const studentName = user?.name || student.name || "Student";
  const studentDepartment = user?.department || student.department;
  const studentAcademicYear = user?.academic_year || student.academic_year;
  const studentInstitution =
    student.institution_name || "SRM University Delhi-NCR, Sonepat";
  const initials = studentName
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const loadSummary = useCallback(async () => {
    try {
      const liveSummary = await api.passport.getSummary(activeStudentId);
      if (liveSummary.success && liveSummary.is_live && liveSummary.data) {
        setSummary(liveSummary.data);
        setSummaryLive(true);
        return;
      }
      const res = await apiFetch(
        `/api/outcomes/summary?student_id=${activeStudentId}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (json.success && json.data) {
        setSummary(json.data);
        setSummaryLive(Boolean(json.is_live));
      }
    } catch {
      // Summary falls back to client aggregation
    }
  }, [activeStudentId]);

  const handleInspectProject = async (outcome: GrowthOutcome) => {
    setInspectedOutcome(outcome);
    setLoadingInspect(true);
    try {
      const res = await apiFetch(
        `/api/outcomes/${encodeURIComponent(outcome.id)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (json.success && json.data) {
        setInspectedOutcome(json.data);
      }
    } catch {
      // Keep optimistic snapshot
    } finally {
      setLoadingInspect(false);
    }
  };

  const loadOutcomes = useCallback(async () => {
    try {
      const res = await apiFetch(
        `/api/outcomes?student_id=${activeStudentId}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setOutcomes(json.data);
      }
    } catch {
      setOutcomes([...OUTCOMES_STORE]);
    }
  }, [activeStudentId]);

  useEffect(() => {
    loadOutcomes();
    loadSummary();
  }, [loadOutcomes, loadSummary]);

  const handleCreateOutcome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setIsSubmitting(true);
    try {
      const skillsArray = newSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await apiFetch("/api/outcomes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: activeStudentId,
          title: newTitle.trim(),
          participation: newRole.trim(),
          reflection: newReflection.trim() || "Applied skills in project.",
          skills_gained: skillsArray.length > 0 ? skillsArray : ["Problem Solving"],
          evidence_url: newEvidenceUrl.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (json.success && json.data) {
        setOutcomes((prev) => [json.data, ...prev]);
        setShowAddModal(false);
        setNewTitle("");
        setNewReflection("");
        setNewSkills("");
        setNewEvidenceUrl("");
        loadSummary();
      }
    } catch {
      showNotice("Failed to save achievement.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (outcome: GrowthOutcome) => {
    setEditingOutcome(outcome);
    setEditTitle(outcome.title);
    setEditRole(outcome.participation);
    setEditReflection(outcome.reflection);
    setEditStatus(outcome.status || "not_started");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOutcome || !editTitle.trim()) return;

    setIsSavingEdit(true);
    try {
      const res = await apiFetch(
        `/api/outcomes/${encodeURIComponent(editingOutcome.id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: editTitle.trim(),
            category: editRole.trim(),
            description: editReflection.trim(),
            status: editStatus,
          }),
        }
      );

      const json = await res.json();
      if (json.success && json.data) {
        setOutcomes((prev) =>
          prev.map((o) => (o.id === editingOutcome.id ? json.data : o))
        );
        setEditingOutcome(null);
        loadSummary();
      }
    } catch {
      showNotice("Failed to update project details.", "error");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleAddMilestone = async (e: React.FormEvent, outcomeId: string) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;

    setIsSavingMilestone(true);
    try {
      const res = await apiFetch(
        `/api/outcomes/${encodeURIComponent(outcomeId)}/milestones`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: newMilestoneTitle.trim(),
            description: newMilestoneDesc.trim() || undefined,
          }),
        }
      );

      const json = await res.json();
      if (json.success && json.data) {
        setOutcomes((prev) =>
          prev.map((o) => {
            if (o.id !== outcomeId) return o;
            const nextMilestones = [...(o.milestones || []), json.data];
            return {
              ...o,
              milestones: nextMilestones,
              progress: computeProjectProgress(nextMilestones),
              skills_gained: Array.from(
                new Set([...o.skills_gained, json.data.title])
              ),
            };
          })
        );
        setNewMilestoneTitle("");
        setNewMilestoneDesc("");
        setAddingMilestoneFor(null);
        loadSummary();
      }
    } catch {
      showNotice("Failed to add sub-milestone.", "error");
    } finally {
      setIsSavingMilestone(false);
    }
  };

  const handleCycleMilestoneStatus = async (
    outcomeId: string,
    milestone: ProjectMilestone
  ) => {
    const nextStatus: ProjectMilestone["status"] =
      milestone.status === "not_started"
        ? "in_progress"
        : milestone.status === "in_progress"
        ? "completed"
        : "not_started";

    setOutcomes((prev) =>
      prev.map((o) => {
        if (o.id !== outcomeId) return o;
        const nextMilestones = (o.milestones || []).map((m) =>
          String(m.id) === String(milestone.id)
            ? { ...m, status: nextStatus }
            : m
        );
        return {
          ...o,
          milestones: nextMilestones,
          progress: computeProjectProgress(nextMilestones),
        };
      })
    );

    try {
      await apiFetch(
        `/api/outcomes/${encodeURIComponent(outcomeId)}/milestones`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            milestone_id: milestone.id,
            status: nextStatus,
          }),
        }
      );
      loadSummary();
    } catch {
      // Optimistic state kept offline
    }
  };

  const handleAttachEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evidenceTarget || !evidenceUrlInput.trim()) return;

    setIsSavingEvidence(true);
    try {
      const res = await apiFetch(
        `/api/outcomes/${encodeURIComponent(evidenceTarget.id)}/evidence`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: evidenceTitle.trim() || "Project Proof Link",
            link_url: evidenceUrlInput.trim(),
            evidence_type: evidenceType,
          }),
        }
      );
      const json = await res.json();
      if (json.success) {
        await loadOutcomes();
        await loadSummary();
        setEvidenceTarget(null);
        setEvidenceUrlInput("");
      } else {
        showNotice(json.error?.message || "Please enter a valid HTTP/HTTPS URL.", "error");
      }
    } catch {
      showNotice("Failed to attach evidence link.", "error");
    } finally {
      setIsSavingEvidence(false);
    }
  };

  // Compute summary stats (prefer backend /summary/{studentId} counts when synced)
  const verifiedCount =
    summary?.verified_count ??
    outcomes.filter((o) => o.verification === "verified").length;
  const linkSupportedCount =
    summary?.link_supported_count ??
    outcomes.filter((o) => o.verification === "link_supported").length;
  const selfReportedCount =
    summary?.self_reported_count ??
    outcomes.filter((o) => o.verification === "self_reported").length;
  const totalRecords = outcomes.length;

  const clientMilestones = outcomes.flatMap((o) => o.milestones || []);
  const totalMilestonesCount = summary?.total_milestones ?? clientMilestones.length;
  const completedMilestonesCount =
    summary?.completed_milestones ??
    clientMilestones.filter((m) => m.status === "completed").length;
  const milestoneCompletionRate =
    summary?.completion_rate ??
    (totalMilestonesCount
      ? Math.round((completedMilestonesCount / totalMilestonesCount) * 100)
      : 0);

  const completedProjectsCount =
    summary?.status_counts?.completed ??
    outcomes.filter((o) => o.status === "completed").length;
  const inProgressProjectsCount =
    summary?.status_counts?.in_progress ??
    outcomes.filter((o) => o.status === "in_progress").length;

  const allSkillsGained = Array.from(
    new Set([
      ...(outcomes.flatMap((o) => o.skills_gained) || []),
      ...(summary?.skills_gained || []),
    ])
  ).slice(0, 14);

  const displayedOutcomes = outcomes.filter((o) => {
    if (filter === "all") return true;
    return o.verification === filter;
  });

  return (
    <div className="flex flex-col gap-8 py-2">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D3E57A]/30 text-[#1E1E22] dark:text-[#D3E57A] text-caption font-bold mb-2">
            <Award className="w-3.5 h-3.5" />
            PROOF-OF-GROWTH PASSPORT
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-display font-extrabold tracking-tight text-[#1E1E22] dark:text-white leading-tight">
            Growth{" "}
            <span className="font-bold text-[#1E1E22] dark:text-[#D3E57A]">
              Passport
            </span>
          </h1>
          <p className="text-small sm:text-body text-[#4B5563] dark:text-gray-300 mt-1.5 font-medium">
            A portable, editable record of your achievements, sub-milestones, verified evidence, and growth analytics.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto shrink-0">
          <Button
            variant="primary"
            size="md"
            label="Log Achievement"
            onClick={() => setShowAddModal(true)}
            className="gap-2 w-full sm:w-auto justify-center whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Log Achievement</span>
          </Button>

          <Button
            variant="secondary"
            size="md"
            label="Share Passport"
            onClick={() => {
              if (navigator.share) {
                navigator
                  .share({
                    title: `${studentName}'s Growth Passport`,
                    text: `Check out ${studentName}'s verified growth passport on VYBE.`,
                    url: window.location.href,
                  })
                  .catch(() => {});
              } else {
                navigator.clipboard.writeText(window.location.href);
                showNotice("Passport link copied to clipboard!", "success");
              }
            }}
            className="gap-2 w-full sm:w-auto justify-center whitespace-nowrap shrink-0"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>Share Passport</span>
          </Button>
        </div>
      </div>

      {/* Dark Summary Card: Analytics Summary, Evidence States, & Skills Gained */}
      {passportNotice && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-[80] flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-2xl backdrop-blur-xl text-xs font-bold transition-all ${
            passportNotice.tone === "error"
              ? "bg-rose-950/95 border-rose-400/40 text-rose-100"
              : "bg-[#16161C]/95 border-[#D3E57A]/40 text-[#D3E57A]"
          }`}
        >
          {passportNotice.tone === "error" ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#D3E57A] shrink-0" />
          )}
          <span>{passportNotice.text}</span>
          <button
            type="button"
            onClick={() => setPassportNotice(null)}
            className="ml-1 p-0.5 rounded-full hover:bg-white/10 transition-colors"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <div className="dark-feature-card p-6 sm:p-8 bg-[#14141C]/[0.58] backdrop-blur-2xl backdrop-saturate-[165%] border border-white/15 shadow-[0_18px_48px_-12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.18)] text-white rounded-[28px] relative overflow-hidden flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-full bg-[#D3E57A] text-[#1E1E22] font-black text-h3 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={studentName}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-h3 font-bold text-white tracking-tight truncate">
                {studentName}
              </span>
              <span className="text-caption text-slate-300 truncate">
                {studentDepartment} · {studentAcademicYear} · {studentInstitution}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-caption font-semibold">
              <BarChart3 className="w-4 h-4 text-[#D3E57A]" />
              {summaryLive ? "Live Passport Analytics" : "Passport Analytics"}
            </div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-caption font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#D3E57A]" />
              Honest Verification Architecture
            </div>
          </div>
        </div>

        {/* 3 Evidence States Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-1">
            <span className="text-caption text-slate-200 font-medium">
              Verified by Organizer/College
            </span>
            <div className="text-display font-bold text-[#D3E57A]">
              {verifiedCount}
            </div>
            <span className="text-[11px] text-slate-300">
              Cryptographically or institution certified
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-1">
            <span className="text-caption text-slate-200 font-medium">
              Link-Supported Evidence
            </span>
            <div className="text-display font-bold text-[#60A5FA]">
              {linkSupportedCount}
            </div>
            <span className="text-[11px] text-slate-300">
              Attached GitHub, demo, or publication link
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-1">
            <span className="text-caption text-slate-200 font-medium">
              Self-Reported Growth
            </span>
            <div className="text-display font-bold text-white">
              {selfReportedCount}
            </div>
            <span className="text-[11px] text-slate-300">
              Reflections and student-logged progress
            </span>
          </div>
        </div>

        {/* Execution & Sub-Milestone Summary Strip */}
        <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-300 font-bold">
                Milestone Execution
              </div>
              <div className="text-base font-bold text-white flex items-center gap-2 mt-0.5">
                <ListChecks className="w-4 h-4 text-[#D3E57A]" />
                <span>
                  {completedMilestonesCount} of {totalMilestonesCount} Completed
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#D3E57A]/20 text-[#D3E57A]">
                  {milestoneCompletionRate}%
                </span>
              </div>
            </div>

            <div className="h-8 w-px bg-white/10 hidden sm:block" />

            <div className="flex items-center gap-4 text-xs font-semibold text-white/80">
              <span>
                <strong className="text-[#D3E57A]">{completedProjectsCount}</strong>{" "}
                Completed Projects
              </span>
              <span>
                <strong className="text-[#60A5FA]">{inProgressProjectsCount}</strong>{" "}
                In Progress
              </span>
            </div>
          </div>

          <div className="w-full sm:w-48">
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D3E57A] to-[#5BAE75] transition-all duration-300"
                style={{ width: `${milestoneCompletionRate}%` }}
              />
            </div>
          </div>
        </div>

        {/* Cumulative Skills Gained */}
        <div className="flex flex-col gap-2.5 pt-3 border-t border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-caption font-bold text-white/70 uppercase tracking-wider">
              Verified Skills & Deliverables ({allSkillsGained.length})
            </span>
          </div>
          <div className="flex flex-wrap gap-2 sm:gap-2.5">
            {allSkillsGained.map((skill) => (
              <SkillBadge
                key={skill}
                name={skill}
                size="md"
                variant="dark-card"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Filter by Verification State */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <FilterChips
          options={[
            { id: "all", label: `All Records (${totalRecords})` },
            { id: "verified", label: `Verified (${verifiedCount})` },
            { id: "link_supported", label: `Link-Supported (${linkSupportedCount})` },
            { id: "self_reported", label: `Self-Reported (${selfReportedCount})` },
          ]}
          selectedId={filter}
          onChange={setFilter}
        />
      </div>

      {/* Timeline of Records */}
      <div className="flex flex-col gap-2">
        {displayedOutcomes.map((item, idx) => {
          const milestones = item.milestones || [];
          const progress = item.progress || computeProjectProgress(milestones);
          const statusMeta =
            PROJECT_STATUS_META[item.status || "not_started"] ||
            PROJECT_STATUS_META.not_started;
          const evidenceItems =
            item.evidence && item.evidence.length > 0
              ? item.evidence
              : item.evidence_url
              ? [
                  {
                    title: "Attached Proof",
                    url: item.evidence_url,
                    evidence_type: "project_link",
                  },
                ]
              : [];

          return (
            <TimelineItem
              key={item.id}
              time={new Date(item.created_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
              isLast={idx === displayedOutcomes.length - 1}
              dotColor={
                item.verification === "verified"
                  ? "bg-[#D3E57A]"
                  : item.verification === "link_supported"
                  ? "bg-[#2F6BFF]"
                  : "bg-gray-400"
              }
            >
              <Card variant="glass" className="p-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <VerificationBadge state={item.verification} />
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-caption font-semibold text-slate-600 dark:text-slate-300 mr-1">
                      Role:{" "}
                      <strong className="text-[#121218] dark:text-white">
                        {item.participation}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleInspectProject(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-[#121218] dark:text-white transition cursor-pointer"
                    >
                      <BarChart3 className="w-3 h-3" />
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 text-[#121218] dark:text-white transition cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit Project
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEvidenceTarget(item);
                        setEvidenceUrlInput("");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#2F6BFF]/10 hover:bg-[#2F6BFF]/20 text-[#2F6BFF] dark:text-blue-300 transition cursor-pointer"
                    >
                      <Link2 className="w-3 h-3" />
                      Attach Proof
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-h3 font-bold text-[#121218] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-body text-slate-600 dark:text-slate-200 mt-1 italic">
                    &ldquo;{item.reflection}&rdquo;
                  </p>
                </div>

                {/* Sub-Milestones & Execution Checklist */}
                <div className="p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-black/5 dark:border-white/10 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ListChecks className="w-4 h-4 text-[#2B7343] dark:text-[#5BAE75]" />
                      <span className="text-caption font-bold text-[#121218] dark:text-white">
                        Sub-Milestones
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {progress.completed_milestones}/{progress.total_milestones} done ({progress.percentage}%)
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setAddingMilestoneFor(
                          addingMilestoneFor === item.id ? null : item.id
                        );
                        setNewMilestoneTitle("");
                        setNewMilestoneDesc("");
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2F6BFF] dark:text-[#D3E57A] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Sub-Milestone
                    </button>
                  </div>

                  {milestones.length > 0 && (
                    <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#D3E57A] transition-all duration-300"
                        style={{ width: `${progress.percentage}%` }}
                      />
                    </div>
                  )}

                  {milestones.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      {milestones.map((ms) => {
                        const isDone = ms.status === "completed";
                        const isInProgress = ms.status === "in_progress";
                        return (
                          <button
                            key={String(ms.id)}
                            type="button"
                            onClick={() => handleCycleMilestoneStatus(item.id, ms)}
                            title="Click to cycle status (Not Started → In Progress → Completed)"
                            className="w-full text-left p-2.5 rounded-xl bg-white/75 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.08] border border-black/5 dark:border-white/10 flex items-center justify-between gap-3 transition cursor-pointer"
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              {isDone ? (
                                <CheckCircle2 className="w-4 h-4 text-[#2B7343] dark:text-[#5BAE75] shrink-0 mt-0.5" />
                              ) : isInProgress ? (
                                <Clock className="w-4 h-4 text-[#2F6BFF] shrink-0 mt-0.5" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0 mt-0.5" />
                              )}
                              <div className="min-w-0">
                                <div
                                  className={`text-small font-semibold truncate ${
                                    isDone
                                      ? "line-through text-slate-500 dark:text-slate-400"
                                      : "text-[#121218] dark:text-white"
                                  }`}
                                >
                                  {ms.title}
                                </div>
                                {ms.description && (
                                  <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                                    {ms.description}
                                  </div>
                                )}
                              </div>
                            </div>

                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                                isDone
                                  ? "bg-[#5BAE75]/15 text-[#2B7343] dark:text-emerald-300"
                                  : isInProgress
                                  ? "bg-[#2F6BFF]/15 text-[#2F6BFF] dark:text-blue-300"
                                  : "bg-black/5 dark:bg-white/10 text-slate-600 dark:text-slate-300"
                              }`}
                            >
                              {ms.status.replace("_", " ")}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      No sub-milestones yet — break down deliverables to track completion.
                    </div>
                  )}

                  {addingMilestoneFor === item.id && (
                    <form
                      onSubmit={(e) => handleAddMilestone(e, item.id)}
                      className="pt-2 border-t border-black/5 dark:border-white/10 flex flex-col gap-2"
                    >
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Milestone title (e.g. Deploy API endpoints)"
                          value={newMilestoneTitle}
                          onChange={(e) => setNewMilestoneTitle(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-xl text-small bg-white dark:bg-[#16161B] text-[#121218] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 border border-black/10 dark:border-white/15 outline-none focus:ring-2 focus:ring-[#D3E57A]"
                        />
                        <input
                          type="text"
                          placeholder="Optional note"
                          value={newMilestoneDesc}
                          onChange={(e) => setNewMilestoneDesc(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-xl text-small bg-white dark:bg-[#16161B] text-[#121218] dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 border border-black/10 dark:border-white/15 outline-none focus:ring-2 focus:ring-[#D3E57A]"
                        />
                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          label="Save"
                          disabled={isSavingMilestone}
                        >
                          {isSavingMilestone ? "Adding..." : "Add"}
                        </Button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Skills Gained Tags */}
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="text-caption font-bold text-slate-600 dark:text-slate-300 mr-1">
                    Skills:
                  </span>
                  {item.skills_gained.map((s) => (
                    <SkillTag key={s} label={s} />
                  ))}
                </div>

                {/* Attached Evidence Links */}
                {evidenceItems.length > 0 && (
                  <div className="pt-2 border-t border-black/5 dark:border-white/5 flex flex-col gap-1.5 text-small">
                    {evidenceItems.map((ev, eIdx) => (
                      <div
                        key={String(ev.id || eIdx)}
                        className="flex items-center justify-between gap-2 flex-wrap"
                      >
                        <a
                          href={ev.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#2F6BFF] hover:underline font-semibold"
                        >
                          <ExternalLink className="w-4 h-4 shrink-0" />
                          <span>
                            {ev.title || "Attached Proof"} (
                            {ev.url.replace(/^https?:\/\//, "").split("/")[0]})
                          </span>
                        </a>
                        <span className="text-[11px] uppercase font-semibold text-slate-600 dark:text-slate-300">
                          {ev.evidence_type.replace("_", " ")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </TimelineItem>
          );
        })}
      </div>

      {/* Log Achievement Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Log Achievement to Growth Passport"
      >
        <form onSubmit={handleCreateOutcome} className="flex flex-col gap-4">
          <Input
            label="Project or Achievement Title"
            placeholder="e.g. Autonomous Customer Support Bot"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            required
          />

          <Input
            label="Role / Contribution"
            placeholder="e.g. Lead Developer / Team Member"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            required
          />

          <Textarea
            label="Key Learnings & Reflection"
            placeholder="Describe what you built, trade-offs made, and how you solved challenges..."
            value={newReflection}
            onChange={(e) => setNewReflection(e.target.value)}
          />

          <Input
            label="Skills Gained (comma-separated)"
            placeholder="e.g. Python, REST APIs, Fastify, Docker"
            value={newSkills}
            onChange={(e) => setNewSkills(e.target.value)}
          />

          <Input
            label="Evidence URL (GitHub / Live Demo / Docs)"
            placeholder="https://github.com/your-username/project-repo"
            value={newEvidenceUrl}
            onChange={(e) => setNewEvidenceUrl(e.target.value)}
            helperText="If a valid URL is provided, record is marked 'Link-Supported'. If empty, it is 'Self-Reported'."
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-black/5 dark:border-white/5">
            <Button
              type="button"
              variant="ghost"
              size="md"
              label="Cancel"
              onClick={() => setShowAddModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              label={isSubmitting ? "Saving..." : "Save to Passport"}
              disabled={isSubmitting || !newTitle.trim()}
            >
              {isSubmitting ? "Saving..." : "Save to Passport"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Project Modal */}
      <Modal
        isOpen={Boolean(editingOutcome)}
        onClose={() => setEditingOutcome(null)}
        title="Edit Passport Project"
      >
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
          <Input
            label="Project Title"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            required
          />

          <Input
            label="Role / Category"
            value={editRole}
            onChange={(e) => setEditRole(e.target.value)}
            required
          />

          <Select
            label="Project Status"
            value={editStatus}
            onChange={(e) =>
              setEditStatus(
                e.target.value as "not_started" | "in_progress" | "completed"
              )
            }
            options={[
              { value: "not_started", label: "Not Started" },
              { value: "in_progress", label: "In Progress" },
              { value: "completed", label: "Completed" },
            ]}
          />

          <Textarea
            label="Description / Key Learnings"
            value={editReflection}
            onChange={(e) => setEditReflection(e.target.value)}
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-black/5 dark:border-white/5">
            <Button
              type="button"
              variant="ghost"
              size="md"
              label="Cancel"
              onClick={() => setEditingOutcome(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              label={isSavingEdit ? "Updating..." : "Save Changes"}
              disabled={isSavingEdit || !editTitle.trim()}
            >
              {isSavingEdit ? "Updating..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Attach Evidence Modal */}
      <Modal
        isOpen={Boolean(evidenceTarget)}
        onClose={() => setEvidenceTarget(null)}
        title={`Attach Proof · ${evidenceTarget?.title || ""}`}
      >
        <form onSubmit={handleAttachEvidence} className="flex flex-col gap-4">
          <Input
            label="Evidence Label"
            placeholder="e.g. GitHub Repository or Live Deployment"
            value={evidenceTitle}
            onChange={(e) => setEvidenceTitle(e.target.value)}
            required
          />

          <Select
            label="Evidence Type"
            value={evidenceType}
            onChange={(e) =>
              setEvidenceType(
                e.target.value as
                  | "github"
                  | "demo"
                  | "documentation"
                  | "project_link"
              )
            }
            options={[
              { value: "github", label: "GitHub Repository" },
              { value: "demo", label: "Live Demo" },
              { value: "documentation", label: "Documentation / Certificate" },
              { value: "project_link", label: "Project Link" },
            ]}
          />

          <Input
            label="Proof URL (HTTP/HTTPS)"
            type="url"
            placeholder="https://github.com/username/project"
            value={evidenceUrlInput}
            onChange={(e) => setEvidenceUrlInput(e.target.value)}
            helperText="Attaching verified proof upgrades Self-Reported records to Link-Supported."
            required
          />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-black/5 dark:border-white/5">
            <Button
              type="button"
              variant="ghost"
              size="md"
              label="Cancel"
              onClick={() => setEvidenceTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              label={isSavingEvidence ? "Attaching..." : "Attach Evidence"}
              disabled={isSavingEvidence || !evidenceUrlInput.trim()}
            >
              {isSavingEvidence ? "Attaching..." : "Attach Evidence"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Project Detail Inspector Modal (GET /growth-passport/projects/{project_id}) */}
      <Modal
        isOpen={Boolean(inspectedOutcome)}
        onClose={() => setInspectedOutcome(null)}
        title={`Project Analytics · ${inspectedOutcome?.title || ""}`}
      >
        {inspectedOutcome && (
          <div className="flex flex-col gap-4 text-xs sm:text-small">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-black/5 dark:border-white/10">
              <VerificationBadge state={inspectedOutcome.verification} />
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {loadingInspect ? "Refreshing from Passport API..." : `Created ${new Date(inspectedOutcome.created_at).toLocaleDateString()}`}
              </span>
            </div>

            <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
              {inspectedOutcome.reflection}
            </p>

            <div className="p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/5 dark:border-white/10 flex flex-col gap-2">
              <div className="font-bold text-[#121218] dark:text-white flex items-center justify-between">
                <span>Sub-Milestone Progress</span>
                <span className="text-[#2B7343] dark:text-[#D3E57A]">
                  {(inspectedOutcome.progress || computeProjectProgress(inspectedOutcome.milestones || [])).percentage}%
                </span>
              </div>
              {(inspectedOutcome.milestones || []).length === 0 ? (
                <span className="text-slate-600 dark:text-slate-300">
                  No sub-milestones added yet.
                </span>
              ) : (
                (inspectedOutcome.milestones || []).map((m) => (
                  <div key={String(m.id)} className="flex items-center justify-between gap-2">
                    <span className="text-[#121218] dark:text-slate-200">{m.title}</span>
                    <span className="uppercase text-[10px] font-bold text-slate-600 dark:text-slate-300">
                      {m.status.replace("_", " ")}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                label="Close"
                onClick={() => setInspectedOutcome(null)}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
