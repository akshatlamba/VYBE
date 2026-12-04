import { NextRequest, NextResponse } from "next/server";
import { getAllOpportunities } from "@/lib/data/mock-db";
import { getBackendUrl } from "@/lib/api/backend-url";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const search = searchParams.get("search")?.toLowerCase();

  const backendUrl = getBackendUrl();
  if (backendUrl) {
    try {
      const qs = new URLSearchParams();
      if (type) qs.set("type", type);
      if (search) qs.set("search", search);
      const queryStr = qs.toString() ? `?${qs.toString()}` : "";
      const res = await fetch(`${backendUrl}/opportunities/${queryStr}`, {
        cache: "no-store",
      });
      if (res.ok) {
        return NextResponse.json(await res.json());
      }
    } catch {
      // Offline fallback
    }
  }

  let opportunities = getAllOpportunities();

  if (type && type !== "all") {
    opportunities = opportunities.filter((o) =>
      o.type.toLowerCase().includes(type.toLowerCase())
    );
  }

  if (search) {
    opportunities = opportunities.filter(
      (o) =>
        o.title.toLowerCase().includes(search) ||
        o.organizer.toLowerCase().includes(search) ||
        o.skills.some((s) => s.toLowerCase().includes(search))
    );
  }

  return NextResponse.json({
    success: true,
    data: opportunities,
  });
}
