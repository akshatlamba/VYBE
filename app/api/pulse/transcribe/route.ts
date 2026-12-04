import { NextRequest, NextResponse } from "next/server";
import {
  forwardAuthHeaders,
  isBackendAuthOrClientError,
  propagateBackendError,
  requireProxyRole,
  resolveServerBackendUrl,
} from "@/lib/api/proxy-auth";

export async function POST(request: NextRequest) {
  const roleError = requireProxyRole(request, ["student", "staff", "admin"]);
  if (roleError) return roleError;

  const headers = forwardAuthHeaders(request, { "Content-Type": "application/json" });
  const backendUrl = resolveServerBackendUrl(request);
  if (!backendUrl) {
    return NextResponse.json(
      {
        success: false,
        fallback_required: true,
        detail: "Backend server offline; use browser speech recognition.",
      },
      { status: 503 }
    );
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    let payload: { audio_base64: string; mime_type: string; language: string };

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      const language = String(formData.get("language") || "en");
      if (!(file instanceof Blob)) {
        return NextResponse.json(
          { success: false, detail: "Missing audio file." },
          { status: 400 }
        );
      }
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { success: false, detail: "Audio recording exceeds 5 MB limit." },
          { status: 413 }
        );
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      payload = {
        audio_base64: buffer.toString("base64"),
        mime_type: (file.type || "audio/webm").split(";")[0].trim(),
        language,
      };
    } else {
      const body = await request.json();
      payload = {
        audio_base64: String(body?.audio_base64 || ""),
        mime_type: String(body?.mime_type || "audio/webm"),
        language: String(body?.language || "en"),
      };
    }

    const res = await fetch(`${backendUrl}/pulse/transcribe`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      return NextResponse.json(await res.json());
    }
    if (isBackendAuthOrClientError(res.status)) {
      return propagateBackendError(res);
    }
    return NextResponse.json(
      {
        success: false,
        fallback_required: true,
        detail: "Transcription service unavailable.",
      },
      { status: 502 }
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        fallback_required: true,
        detail: "Could not reach transcription service.",
      },
      { status: 502 }
    );
  }
}
