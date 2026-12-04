import { NextRequest, NextResponse } from "next/server";
import { OUTCOMES_STORE } from "@/lib/data/mock-db";
import {
  forwardAuthHeaders,
  isBackendAuthOrClientError,
  propagateBackendError,
  requireProxyRole,
  resolveServerBackendUrl,
} from "@/lib/api/proxy-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
  if (roleError) return roleError;

  const headers = forwardAuthHeaders(request);
  const { searchParams } = new URL(request.url);
  const studentId = searchParams.get("student_id") || "1";

  const backendUrl = resolveServerBackendUrl(request);
  if (backendUrl) {
    try {
      const res = await fetch(
        `${backendUrl}/growth-passport/summary/${encodeURIComponent(studentId)}`,
        {
          headers,
          cache: "no-store",
        }
      );
      if (res.ok) {
        const json = await res.json();
        return NextResponse.json({ success: true, data: json, is_live: true });
      }
      if (isBackendAuthOrClientError(res.status)) {
        return propagateBackendError(res);
      }
    } catch {
      // Offline fallback
    }
  }

  const verified = OUTCOMES_STORE.filter((o) => o.verification === "verified").length;
  const linkSupported = OUTCOMES_STORE.filter((o) => o.verification === "link_supported").length;
  const selfReported = OUTCOMES_STORE.filter((o) => o.verification === "self_reported").length;
  const allMilestones = OUTCOMES_STORE.flatMap((o) => o.milestones || []);
  const completedMilestones = allMilestones.filter((m) => m.status === "completed").length;

  return NextResponse.json({
    success: true,
    is_live: false,
    data: {
      student_id: Number(studentId) || 1,
      total_records: OUTCOMES_STORE.length,
      verified_count: verified,
      link_supported_count: linkSupported,
      self_reported_count: selfReported,
      total_milestones: allMilestones.length,
      completed_milestones: completedMilestones,
      completion_rate: allMilestones.length
        ? Math.round((completedMilestones / allMilestones.length) * 100)
        : 0,
      status_counts: {
        not_started: OUTCOMES_STORE.filter((o) => (o.status || "not_started") === "not_started").length,
        in_progress: OUTCOMES_STORE.filter((o) => o.status === "in_progress").length,
        completed: OUTCOMES_STORE.filter((o) => o.status === "completed").length,
      },
      skills_gained: Array.from(new Set(OUTCOMES_STORE.flatMap((o) => o.skills_gained))),
    },
  });
}
