import { NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { getBackendUrl } from "./backend-url";

export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";

let cachedLocalSecret: string | null | undefined;

function getLocalSessionSecrets(): string[] {
  const secrets: string[] = [];
  if (process.env.SUPABASE_JWT_SECRET) secrets.push(process.env.SUPABASE_JWT_SECRET);
  if (process.env.VYBE_SESSION_SECRET) secrets.push(process.env.VYBE_SESSION_SECRET);

  if (cachedLocalSecret === undefined) {
    cachedLocalSecret = null;
    try {
      const keyPath = path.join(process.cwd(), "backend", ".vybe_session_key");
      if (fs.existsSync(keyPath)) {
        const raw = fs.readFileSync(keyPath, "utf-8").trim();
        if (raw) cachedLocalSecret = raw;
      }
    } catch {
      cachedLocalSecret = null;
    }
  }
  if (cachedLocalSecret && !secrets.includes(cachedLocalSecret)) {
    secrets.push(cachedLocalSecret);
  }
  return secrets;
}

export function resolveServerBackendUrl(request?: Request): string {
  const direct =
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    getBackendUrl();
  if (direct) return direct.replace(/\/$/, "");

  if (request) {
    try {
      const host = new URL(request.url).hostname;
      if (host === "127.0.0.1" || host === "localhost") {
        return "http://127.0.0.1:8000";
      }
    } catch {
      // Ignore malformed request URL
    }
  }
  return "";
}

export function forwardAuthHeaders(
  request: Request,
  extra: Record<string, string> = {}
): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  const authHeader =
    request.headers.get("authorization") || request.headers.get("Authorization");
  if (authHeader && authHeader.trim()) {
    headers["Authorization"] = authHeader.trim();
  }
  return headers;
}

function decodeBase64UrlJson(segment: string): Record<string, any> | null {
  try {
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(Buffer.from(padded, "base64").toString("utf-8"));
  } catch {
    return null;
  }
}

function verifyJwtClaims(token: string): Record<string, any> | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2] || parts[2].length < 16) {
    return null;
  }

  const header = decodeBase64UrlJson(parts[0]);
  const payload = decodeBase64UrlJson(parts[1]);
  if (!header || !payload || header.alg !== "HS256") {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === "number" && payload.exp < nowSec) {
    return null;
  }
  if (typeof payload.nbf === "number" && payload.nbf > nowSec + 30) {
    return null;
  }

  const secrets = getLocalSessionSecrets();
  if (secrets.length > 0) {
    const signingInput = `${parts[0]}.${parts[1]}`;
    let sigValid = false;
    for (const secret of secrets) {
      const expected = crypto
        .createHmac("sha256", secret)
        .update(signingInput, "utf-8")
        .digest();
      const actual = Buffer.from(
        parts[2].replace(/-/g, "+").replace(/_/g, "/") +
          "=".repeat((4 - (parts[2].length % 4)) % 4),
        "base64"
      );
      if (actual.length === expected.length && crypto.timingSafeEqual(actual, expected)) {
        sigValid = true;
        break;
      }
    }
    if (!sigValid) {
      return null;
    }
  }

  return payload;
}

export function requireProxyRole(
  request: Request,
  allowedRoles: string[]
): NextResponse | null {
  const authHeader =
    request.headers.get("authorization") || request.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return NextResponse.json(
      { success: false, detail: "Authentication required." },
      { status: 401 }
    );
  }
  const token = authHeader.slice(7).trim();
  const claims = verifyJwtClaims(token);
  if (!claims) {
    return NextResponse.json(
      { success: false, detail: "Invalid or expired authentication token." },
      { status: 401 }
    );
  }

  const role = String(
    claims.role ||
      claims.app_metadata?.role ||
      claims.user_metadata?.role ||
      "student"
  ).toLowerCase();

  if (!allowedRoles.includes(role)) {
    return NextResponse.json(
      { success: false, detail: "Forbidden: insufficient role permissions." },
      { status: 403 }
    );
  }

  return null;
}

export function isBackendAuthOrClientError(status: number): boolean {
  return (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    status === 404 ||
    status === 409 ||
    status === 422 ||
    status === 429
  );
}

export async function propagateBackendError(
  res: Response,
  fallbackDetail = "Request could not be authorized or validated."
): Promise<NextResponse> {
  const payload = await res.json().catch(() => null);
  return NextResponse.json(
    payload || { success: false, detail: fallbackDetail },
    { status: res.status }
  );
}

export function getClientRateLimitKey(request: Request, prefix = "api"): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const ip =
    (forwarded ? forwarded.split(",")[0]?.trim() : "") ||
    (realIp ? realIp.trim() : "") ||
    "local-client";
  return `${prefix}:${ip}`;
}
