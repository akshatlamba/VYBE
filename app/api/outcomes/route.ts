import { NextRequest, NextResponse } from "next/server";
import { getOutcomesByStudent, addOutcome, getStudentProfile, GrowthOutcome } from "@/lib/data/mock-db";
import { OutcomeCreateSchema } from "@/lib/validations/api-schemas";
import { mapProjectToOutcome } from "@/lib/api/outcome-mapper";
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
  const persona = searchParams.get("persona") || "beginner";
  const studentId = searchParams.get("student_id") || "1";
  const student = getStudentProfile(persona);

  const backendUrl = resolveServerBackendUrl(request);
  if (backendUrl) {
    try {
      const res = await fetch(
        `${backendUrl}/growth-passport/projects/student/${encodeURIComponent(studentId)}`,
        {
          headers,
          cache: "no-store",
        }
      );
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.projects)) {
          const transformed = json.projects.map(mapProjectToOutcome);
          return NextResponse.json({
            success: true,
            data: transformed,
            is_live: true,
          });
        }
      }
      if (isBackendAuthOrClientError(res.status)) {
        return propagateBackendError(res);
      }
    } catch {
      // Fall back to mock store
    }
  }

  const outcomes = getOutcomesByStudent(student.id);
  return NextResponse.json({
    success: true,
    data: outcomes,
    is_live: false,
  });
}

export async function POST(request: NextRequest) {
  try {
    const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const body = await request.json();
    const validated = OutcomeCreateSchema.parse(body);
    const studentId = Number(body.student_id) || 1;
    const student = getStudentProfile("beginner");

    const verificationState =
      validated.evidence_url && validated.evidence_url.length > 5
        ? "link_supported"
        : "self_reported";

    const newOutcome: GrowthOutcome = {
      id: `out-${Date.now()}`,
      student_id: student.id,
      opportunity_id: validated.opportunity_id,
      title: validated.title,
      participation: validated.participation,
      reflection: validated.reflection,
      skills_gained: validated.skills_gained,
      verification: verificationState,
      evidence_url: validated.evidence_url,
      status: "not_started",
      milestones: [],
      evidence: validated.evidence_url
        ? [{ title: "Project Proof Link", url: validated.evidence_url, evidence_type: "project_link" }]
        : [],
      progress: { total_milestones: 0, completed_milestones: 0, percentage: 0 },
      created_at: new Date().toISOString(),
    };

    const backendUrl = resolveServerBackendUrl(request);
    if (backendUrl) {
      try {
        const projRes = await fetch(`${backendUrl}/growth-passport/projects`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            student_id: studentId,
            title: validated.title,
            description: validated.reflection,
            category: validated.participation,
          }),
        });
        if (projRes.ok) {
          const projData = await projRes.json();
          const createdId = projData.project_id;
          if (validated.evidence_url) {
            const evRes = await fetch(`${backendUrl}/growth-passport/projects/${createdId}/evidence`, {
              method: "POST",
              headers,
              body: JSON.stringify({
                title: "Project Proof Link",
                url: validated.evidence_url,
                evidence_type: "project_link",
              }),
            });
            if (!evRes.ok && isBackendAuthOrClientError(evRes.status)) {
              return propagateBackendError(evRes);
            }
          }
          const detailRes = await fetch(`${backendUrl}/growth-passport/projects/${createdId}`, {
            headers: forwardAuthHeaders(request),
            cache: "no-store",
          });
          if (detailRes.ok) {
            const detailJson = await detailRes.json();
            if (detailJson.project) {
              return NextResponse.json({
                success: true,
                data: mapProjectToOutcome(detailJson.project),
              });
            }
          }
        } else if (isBackendAuthOrClientError(projRes.status)) {
          return propagateBackendError(projRes);
        }
      } catch {
        // Offline fallback
      }
    }

    addOutcome(newOutcome);

    return NextResponse.json({
      success: true,
      data: newOutcome,
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "VALIDATION_ERROR", message: err.message, details: err.errors },
      },
      { status: 400 }
    );
  }
}
