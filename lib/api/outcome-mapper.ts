import type { GrowthOutcome } from "@/lib/data/mock-db";

export function mapProjectToOutcome(p: any): GrowthOutcome {
  const milestones = Array.isArray(p.milestones) ? p.milestones : [];
  const evidence = Array.isArray(p.evidence) ? p.evidence : [];
  const skillsFromMilestones = milestones.map((m: any) => m.title).slice(0, 3);

  return {
    id: `proj-${p.id}`,
    student_id: String(p.student_id),
    title: p.title,
    participation: p.category || "Project Lead",
    reflection: p.description || "Completed milestone deliverables.",
    skills_gained: skillsFromMilestones.length > 0 ? skillsFromMilestones : [p.category || "Builder"],
    verification: p.verification || (evidence.length > 0 ? "link_supported" : "self_reported"),
    evidence_url: evidence[0]?.url,
    status: p.status || "not_started",
    milestones,
    evidence,
    progress: p.progress || {
      total_milestones: milestones.length,
      completed_milestones: milestones.filter((m: any) => m.status === "completed").length,
      percentage:
        milestones.length > 0
          ? Math.round(
              (milestones.filter((m: any) => m.status === "completed").length / milestones.length) *
                100
            )
          : 0,
    },
    created_at: p.created_at || new Date().toISOString(),
  };
}
