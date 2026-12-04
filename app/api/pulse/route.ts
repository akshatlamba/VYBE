import { NextRequest, NextResponse } from "next/server";
import { getStudentProfile, getWorldSignals, getAllOpportunities } from "@/lib/data/mock-db";
import { PulseMessageSchema } from "@/lib/validations/api-schemas";
import { getAIProvider } from "@/lib/ai/provider";
import {
  forwardAuthHeaders,
  getClientRateLimitKey,
  isBackendAuthOrClientError,
  propagateBackendError,
  requireProxyRole,
  resolveServerBackendUrl,
} from "@/lib/api/proxy-auth";
import { detectLanguageFromTextClient } from "@/lib/bhasha/languages";

// Basic in-memory rate-limiter: max 15 requests per minute per client IP
const requestTimestamps: Map<string, number[]> = new Map();

function checkRateLimit(key: string, limit: number = 15, windowMs: number = 60000): boolean {
  const now = Date.now();
  const timestamps = requestTimestamps.get(key) || [];
  const validTimestamps = timestamps.filter((t) => now - t < windowMs);

  if (validTimestamps.length >= limit) {
    return false;
  }

  validTimestamps.push(now);
  requestTimestamps.set(key, validTimestamps);
  return true;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = PulseMessageSchema.parse(body);

    // Rate-limiting keyed by IP address so attacker cannot bypass by cycling persona_id
    const rateLimitKey = getClientRateLimitKey(request, "pulse");
    if (!checkRateLimit(rateLimitKey)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "RATE_LIMITED",
            message: "PULSE query rate limit exceeded. Please wait a moment before sending another message.",
          },
        },
        { status: 429 }
      );
    }

    const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
    if (roleError) return roleError;

    const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
    const fastApiBaseUrl = resolveServerBackendUrl(request);

    const language = detectLanguageFromTextClient(
      validated.message,
      validated.language || body.language || "en"
    );

    // 1. First attempt: Query real FastAPI backend with Gemini integration
    if (fastApiBaseUrl) {
      try {
        const fastApiRes = await fetch(`${fastApiBaseUrl}/pulse/ask`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            student_id: body.student_id || 1,
            question: validated.message,
            signal_id: validated.signal_id,
            persona_id: validated.persona_id,
            language: language,
          }),
        });

        if (fastApiRes.ok) {
          const fastApiJson = await fastApiRes.json();
          return NextResponse.json({
            success: true,
            data: {
              content: fastApiJson.content,
              why_this: fastApiJson.why_this,
              action_proposals: fastApiJson.action_proposals,
              opportunity_ids: fastApiJson.opportunity_ids,
              response_language: fastApiJson.response_language || language,
              is_live_ai: fastApiJson.is_live_ai,
              model_used: fastApiJson.model_used,
              provider: fastApiJson.provider,
              notice: fastApiJson.notice,
            },
          });
        }
        if (isBackendAuthOrClientError(fastApiRes.status)) {
          return propagateBackendError(fastApiRes);
        }
      } catch {
        // FastAPI is offline, gracefully fall through to structured provider
      }
    }

    // 2. Fallback: Contextual provider with explicit offline indicator & same-language reply
    const student = getStudentProfile(validated.persona_id);
    const signal = validated.signal_id
      ? getWorldSignals().find((s) => s.id === validated.signal_id)
      : undefined;

    const provider = getAIProvider();
    const result = await provider.generatePulseGuidance(
      validated.message,
      student,
      signal,
      getAllOpportunities(),
      language
    );

    return NextResponse.json({
      success: true,
      data: {
        ...result,
        response_language: result.response_language || language,
        is_live_ai: false,
        provider: "Deterministic Student Guidance Engine",
        notice: "Operating in offline guidance mode. Personalization is generated deterministically from your Student DNA without unverified AI hallucinations.",
      },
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
