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

const EvidenceSchema = z.object({
  link_url: z
    .string()
    .url("Must be a valid URL")
    .refine((val) => /^https?:\/\//i.test(val), "Only HTTP(S) links are allowed."),
  title: z.string().min(2).max(150).optional(),
  evidence_type: z.enum(["github", "demo", "documentation", "project_link"]).optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const body = await request.json();
    const validated = EvidenceSchema.parse(body);

    const backendUrl = resolveServerBackendUrl(request);
    const numericId = params.id.startsWith("proj-")
      ? params.id.slice(5)
      : params.id.startsWith("out-")
      ? params.id.slice(4).replace(/^0+/, "")
      : params.id;

    if (backendUrl && /^\d+$/.test(numericId)) {
      try {
        const res = await fetch(
          `${backendUrl}/growth-passport/projects/${numericId}/evidence`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              title: validated.title || "Attached Proof Link",
              url: validated.link_url,
              evidence_type: validated.evidence_type || "project_link",
            }),
          }
        );
        if (res.ok) {
          return NextResponse.json({ success: true, data: await res.json() });
        }
        if (isBackendAuthOrClientError(res.status)) {
          return propagateBackendError(res);
        }
      } catch {
        // Fall through to mock store
      }
    }

    const outcome = OUTCOMES_STORE.find((o) => o.id === params.id);
    if (!outcome) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Outcome record not found" } },
        { status: 404 }
      );
    }

    outcome.evidence_url = validated.link_url;
    outcome.evidence = [
      ...(outcome.evidence || []),
      {
        id: Date.now(),
        title: validated.title || "Attached Proof Link",
        url: validated.link_url,
        evidence_type: validated.evidence_type || "project_link",
      },
    ];
    if (outcome.verification === "self_reported") {
      outcome.verification = "link_supported";
    }

    return NextResponse.json({
      success: true,
      data: outcome,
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
