import { NextRequest, NextResponse } from "next/server";
import { getOpportunityById, getStudentProfile } from "@/lib/data/mock-db";
import { checkEligibility } from "@/lib/intelligence/eligibility";
import { calculateFitScore } from "@/lib/intelligence/fit-scorer";
import { assessReadiness } from "@/lib/intelligence/readiness";
import { getBackendUrl } from "@/lib/api/backend-url";
import {
  forwardAuthHeaders,
  isBackendAuthOrClientError,
  propagateBackendError,
} from "@/lib/api/proxy-auth";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { searchParams } = new URL(request.url);
  const persona = searchParams.get("persona") || "beginner";

  const backendUrl = getBackendUrl();
  if (backendUrl) {
    try {
      const res = await fetch(
        `${backendUrl}/opportunities/${encodeURIComponent(params.id)}?persona=${encodeURIComponent(persona)}`,
        { headers: forwardAuthHeaders(request), cache: "no-store" }
      );
      if (res.ok) {
        return NextResponse.json(await res.json());
      }
      if (isBackendAuthOrClientError(res.status)) {
        return propagateBackendError(res);
      }
    } catch {
      // Offline fallback
    }
  }

  const opp = getOpportunityById(params.id);
  if (!opp) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Opportunity not found" } },
      { status: 404 }
    );
  }

  const student = getStudentProfile(persona);
  const eligibility = checkEligibility(student, opp);
  const fit = calculateFitScore(student, opp);
  const readiness = assessReadiness(student, opp);

  return NextResponse.json({
    success: true,
    data: {
      ...opp,
      eligibility_result: eligibility,
      fit_score: fit.total_score,
      fit_breakdown: fit,
      readiness,
    },
  });
}
