import { NextRequest, NextResponse } from "next/server";
import { getStudentProfile } from "@/lib/data/mock-db";
import { ProfileUpdateSchema } from "@/lib/validations/api-schemas";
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

  const backendUrl = resolveServerBackendUrl(request);
  if (backendUrl) {
    try {
      const res = await fetch(
        `${backendUrl}/students/${encodeURIComponent(studentId)}/profile`,
        {
          headers,
          cache: "no-store",
        }
      );
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json({ success: true, data });
      }
      if (isBackendAuthOrClientError(res.status)) {
        return propagateBackendError(res);
      }
    } catch {
      // Offline fallback
    }
  }

  const profile = getStudentProfile(persona);
  return NextResponse.json({
    success: true,
    data: profile,
  });
}

export async function POST(request: NextRequest) {
  try {
    const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const body = await request.json();
    const validated = ProfileUpdateSchema.parse(body);
    const studentId = Number(body.student_id) || 1;

    const backendUrl = resolveServerBackendUrl(request);
    if (backendUrl) {
      try {
        const skillNames = Array.isArray(validated.skills)
          ? validated.skills.map((s) => s.name).join(", ")
          : undefined;
        const res = await fetch(`${backendUrl}/students/${encodeURIComponent(String(studentId))}/profile`, {
          method: "PUT",
          headers,
          body: JSON.stringify({
            name: validated.name,
            skills: skillNames,
            career_goal: validated.primary_goal,
            academic_year: validated.academic_year,
            department: validated.department,
            location: validated.location,
            availability: validated.availability,
            budget_max: validated.budget_max,
            preferred_format: validated.preferred_format,
            interests: validated.interests,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          return NextResponse.json({ success: true, data });
        }
        if (isBackendAuthOrClientError(res.status)) {
          return propagateBackendError(res);
        }
      } catch {
        // Keep graceful offline behavior
      }
    }

    const active = getStudentProfile("beginner");
    Object.assign(active, validated);

    return NextResponse.json({
      success: true,
      data: active,
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: err.message || "Invalid profile payload",
          details: err.errors,
        },
      },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  return POST(request);
}
