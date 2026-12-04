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
  const roleError = requireProxyRole(request, ["admin"]);
  if (roleError) return roleError;

  const headers = forwardAuthHeaders(request);
  const backendUrl = resolveServerBackendUrl(request);
  if (backendUrl) {
    try {
      const res = await fetch(`${backendUrl}/admin/verification`, {
        headers,
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        return NextResponse.json(json);
      }
      if (isBackendAuthOrClientError(res.status)) {
        return propagateBackendError(res);
      }
    } catch {
      // Offline fallback
    }
  }

  const queue = OUTCOMES_STORE.map((out) => ({
    id: out.id,
    student_id: out.student_id,
    title: out.title,
    participation: out.participation,
    reflection: out.reflection,
    skills_gained: out.skills_gained,
    verification: out.verification,
    evidence_url: out.evidence_url,
    created_at: out.created_at,
  }));

  return NextResponse.json({
    success: true,
    data: queue,
  });
}

export async function PATCH(request: NextRequest) {
  try {
    const roleError = requireProxyRole(request, ["admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const body = await request.json();
    const { outcome_id, verification } = body;

    const backendUrl = resolveServerBackendUrl(request);
    if (backendUrl) {
      try {
        const res = await fetch(`${backendUrl}/admin/verification`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ outcome_id, verification }),
        });
        if (res.ok) {
          const json = await res.json();
          return NextResponse.json(json);
        }
        if (isBackendAuthOrClientError(res.status)) {
          return propagateBackendError(res);
        }
      } catch {
        // Fall through to mock store
      }
    }

    const outcome = OUTCOMES_STORE.find((o) => o.id === outcome_id);
    if (!outcome) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Outcome not found" } },
        { status: 404 }
      );
    }

    outcome.verification = verification;

    return NextResponse.json({
      success: true,
      data: outcome,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message } },
      { status: 500 }
    );
  }
}
