import { NextRequest, NextResponse } from "next/server";
import { OUTCOMES_STORE } from "@/lib/data/mock-db";
import { mapProjectToOutcome } from "@/lib/api/outcome-mapper";
import {
  forwardAuthHeaders,
  isBackendAuthOrClientError,
  propagateBackendError,
  requireProxyRole,
  resolveServerBackendUrl,
} from "@/lib/api/proxy-auth";
import { z } from "zod";

const ProjectUpdateSchema = z.object({
  title: z.string().min(2).max(150).optional(),
  description: z.string().max(5000).optional(),
  category: z.string().max(100).optional(),
  status: z.enum(["not_started", "in_progress", "completed"]).optional(),
});

function resolveNumericProjectId(id: string): string {
  if (id.startsWith("proj-")) return id.slice(5);
  if (id.startsWith("out-")) return id.slice(4).replace(/^0+/, "");
  return id;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
  if (roleError) return roleError;

  const headers = forwardAuthHeaders(request);
  const numericId = resolveNumericProjectId(params.id);
  const backendUrl = resolveServerBackendUrl(request);

  if (backendUrl && /^\d+$/.test(numericId)) {
    try {
      const res = await fetch(`${backendUrl}/growth-passport/projects/${numericId}`, {
        headers,
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        if (json.project) {
          return NextResponse.json({
            success: true,
            data: mapProjectToOutcome(json.project),
          });
        }
      }
      if (isBackendAuthOrClientError(res.status)) {
        return propagateBackendError(res);
      }
    } catch {
      // Offline fallback
    }
  }

  const outcome = OUTCOMES_STORE.find((o) => o.id === params.id);
  if (!outcome) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Project not found" } },
      { status: 404 }
    );
  }
  return NextResponse.json({ success: true, data: outcome });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const body = await request.json();
    const validated = ProjectUpdateSchema.parse(body);
    const numericId = resolveNumericProjectId(params.id);
    const backendUrl = resolveServerBackendUrl(request);

    if (backendUrl && /^\d+$/.test(numericId)) {
      try {
        const res = await fetch(`${backendUrl}/growth-passport/projects/${numericId}`, {
          method: "PUT",
          headers,
          body: JSON.stringify(validated),
        });
        if (res.ok) {
          const json = await res.json();
          if (json.project) {
            return NextResponse.json({
              success: true,
              data: mapProjectToOutcome(json.project),
            });
          }
        }
        if (isBackendAuthOrClientError(res.status)) {
          return propagateBackendError(res);
        }
      } catch {
        // Offline fallback
      }
    }

    const outcome = OUTCOMES_STORE.find((o) => o.id === params.id);
    if (!outcome) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Project not found" } },
        { status: 404 }
      );
    }

    if (validated.title !== undefined) outcome.title = validated.title;
    if (validated.description !== undefined) outcome.reflection = validated.description;
    if (validated.category !== undefined) outcome.participation = validated.category;
    if (validated.status !== undefined) outcome.status = validated.status;

    return NextResponse.json({ success: true, data: outcome });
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

export async function PATCH(
  request: NextRequest,
  context: { params: { id: string } }
) {
  return PUT(request, context);
}
