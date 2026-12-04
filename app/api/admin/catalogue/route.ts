import { NextRequest, NextResponse } from "next/server";
import { INITIAL_OPPORTUNITIES, Opportunity } from "@/lib/data/mock-db";
import {
  forwardAuthHeaders,
  isBackendAuthOrClientError,
  propagateBackendError,
  requireProxyRole,
  resolveServerBackendUrl,
} from "@/lib/api/proxy-auth";
import { z } from "zod";

export const dynamic = "force-dynamic";

const OpportunityCreateAdminSchema = z.object({
  title: z.string().min(2).max(200),
  organizer: z.string().min(2).max(150),
  type: z.enum(["Hackathon", "Internship", "Research Program", "Fellowship", "Conference"]),
  source_url: z
    .string()
    .url()
    .refine((val) => /^https?:\/\//i.test(val), "Only HTTP(S) URLs are allowed."),
  source_status: z.enum(["sourced", "unverified", "stale"]).default("sourced"),
  dates: z.string().max(120),
  deadline: z.string().max(120),
  cost: z.number().min(0),
  format: z.enum(["online", "onsite", "hybrid"]),
  location: z.string().max(150),
  level: z.enum(["Beginner", "Intermediate", "Advanced", "All Levels"]),
  description: z.string().max(5000),
  skills: z.array(z.string().max(80)).max(30),
});

export async function GET(request: NextRequest) {
  const roleError = requireProxyRole(request, ["admin"]);
  if (roleError) return roleError;

  const headers = forwardAuthHeaders(request);
  const backendUrl = resolveServerBackendUrl(request);
  if (backendUrl) {
    try {
      const res = await fetch(`${backendUrl}/admin/catalogue`, {
        headers,
        cache: "no-store",
      });
      if (res.ok) {
        return NextResponse.json(await res.json());
      }
      if (isBackendAuthOrClientError(res.status)) {
        return propagateBackendError(res);
      }
    } catch {
      // Backend unreachable fallback only
    }
  }

  const catalogue = INITIAL_OPPORTUNITIES.map((opp) => {
    const isPast = new Date(opp.deadline).getTime() < Date.now();
    const isStale = opp.source_status === "stale";
    return {
      ...opp,
      is_past_deadline: isPast,
      needs_freshness_check: isStale,
    };
  });

  return NextResponse.json({
    success: true,
    data: catalogue,
  });
}

export async function POST(request: NextRequest) {
  try {
    const roleError = requireProxyRole(request, ["admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const body = await request.json();
    const validated = OpportunityCreateAdminSchema.parse(body);

    const backendUrl = resolveServerBackendUrl(request);
    if (backendUrl) {
      try {
        const res = await fetch(`${backendUrl}/admin/catalogue`, {
          method: "POST",
          headers,
          body: JSON.stringify(validated),
        });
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

    const newOpp: Opportunity = {
      id: `opp-admin-${Date.now()}`,
      title: validated.title,
      organizer: validated.organizer,
      type: validated.type,
      source_url: validated.source_url,
      source_status: validated.source_status,
      dates: validated.dates,
      deadline: validated.deadline,
      cost: validated.cost,
      format: validated.format,
      location: validated.location,
      level: validated.level,
      eligibility: {
        academic_years: ["1st Year", "2nd Year", "3rd Year", "4th Year"],
        departments: ["Computer Science", "Engineering"],
        mandatory_criteria: ["Enrolled college student"],
      },
      description: validated.description,
      preparation_checklist: [{ task: "Review requirements", done: true }],
      skills: validated.skills,
      status: "active",
      last_checked_at: new Date().toISOString(),
      is_sample: false,
    };

    INITIAL_OPPORTUNITIES.unshift(newOpp);

    return NextResponse.json({
      success: true,
      data: newOpp,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "VALIDATION_ERROR", message: err.message } },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const roleError = requireProxyRole(request, ["admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const body = await request.json();
    const { id, source_status, status } = body;

    const backendUrl = resolveServerBackendUrl(request);
    if (backendUrl) {
      try {
        const res = await fetch(`${backendUrl}/admin/catalogue`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ id, source_status, status }),
        });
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

    const opp = INITIAL_OPPORTUNITIES.find((o) => o.id === id);
    if (!opp) {
      return NextResponse.json(
        { success: false, error: { code: "NOT_FOUND", message: "Opportunity not found" } },
        { status: 404 }
      );
    }

    if (source_status) opp.source_status = source_status;
    if (status) opp.status = status;
    opp.last_checked_at = new Date().toISOString();

    return NextResponse.json({
      success: true,
      data: opp,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: err.message } },
      { status: 500 }
    );
  }
}
