import { NextRequest, NextResponse } from "next/server";
import { OUTCOMES_STORE } from "@/lib/data/mock-db";
import {
  forwardAuthHeaders,
  isBackendAuthOrClientError,
  propagateBackendError,
  requireProxyRole,
  resolveServerBackendUrl,
} from "@/lib/api/proxy-auth";
import { z } from "zod";

const MilestoneCreateSchema = z.object({
  title: z.string().min(2).max(150),
  description: z.string().max(2000).optional(),
});

const MilestoneUpdateSchema = z.object({
  milestone_id: z.union([z.number(), z.string()]),
  title: z.string().min(2).max(150).optional(),
  description: z.string().max(2000).optional(),
  status: z.enum(["not_started", "in_progress", "completed"]).optional(),
});

function resolveNumericProjectId(id: string): string {
  if (id.startsWith("proj-")) return id.slice(5);
  if (id.startsWith("out-")) return id.slice(4).replace(/^0+/, "");
  return id;
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const body = await request.json();
    const validated = MilestoneCreateSchema.parse(body);
    const numericId = resolveNumericProjectId(params.id);
    const backendUrl = resolveServerBackendUrl(request);

    if (backendUrl && /^\d+$/.test(numericId)) {
      try {
        const res = await fetch(
          `${backendUrl}/growth-passport/projects/${numericId}/milestones`,
          {
            method: "POST",
            headers,
            body: JSON.stringify(validated),
          }
        );
        if (res.ok) {
          const json = await res.json();
          return NextResponse.json({ success: true, data: json.milestone });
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

    const newMilestone = {
      id: `ms-${Date.now()}`,
      project_id: params.id,
      title: validated.title,
      description: validated.description || null,
      status: "not_started" as const,
      completed_at: null,
    };

    outcome.milestones = [...(outcome.milestones || []), newMilestone];
    return NextResponse.json({ success: true, data: newMilestone });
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

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const body = await request.json();
    const validated = MilestoneUpdateSchema.parse(body);
    const backendUrl = resolveServerBackendUrl(request);

    if (backendUrl && /^\d+$/.test(String(validated.milestone_id))) {
      try {
        const res = await fetch(
          `${backendUrl}/growth-passport/milestones/${encodeURIComponent(String(validated.milestone_id))}`,
          {
            method: "PUT",
            headers,
            body: JSON.stringify({
              title: validated.title,
              description: validated.description,
              status: validated.status,
            }),
          }
        );
        if (res.ok) {
          const json = await res.json();
          return NextResponse.json({ success: true, data: json.milestone });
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

    const ms = outcome.milestones?.find(
      (m) => String(m.id) === String(validated.milestone_id)
    );
    if (!ms) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Milestone not found" } },
        { status: 404 }
      );
    }

    if (validated.title !== undefined) ms.title = validated.title;
    if (validated.description !== undefined) ms.description = validated.description;
    if (validated.status !== undefined) {
      ms.status = validated.status;
      ms.completed_at = validated.status === "completed" ? new Date().toISOString() : null;
    }

    return NextResponse.json({ success: true, data: ms });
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
