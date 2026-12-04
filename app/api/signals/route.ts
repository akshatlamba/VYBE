import { NextResponse } from "next/server";
import { getWorldSignals } from "@/lib/data/mock-db";
import { getBackendUrl } from "@/lib/api/backend-url";

const FASTAPI_BASE_URL = getBackendUrl();

export async function GET() {
  if (FASTAPI_BASE_URL) {
    try {
      const res = await fetch(`${FASTAPI_BASE_URL}/world-to-action/signals`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        return NextResponse.json({
          success: true,
          data: json.data || json,
          is_live: true,
        });
      }
    } catch {
      // Fallback
    }
  }

  const signals = getWorldSignals();
  return NextResponse.json({
    success: true,
    data: signals,
    is_live: false,
  });
}
