/**
 * Resolves the optional FastAPI backend base URL safely across local dev and live deployments.
 * In production (Netlify/Vercel), returns an empty string unless NEXT_PUBLIC_BACKEND_URL or
 * NEXT_PUBLIC_API_URL is configured, preventing browser requests to http://127.0.0.1:8000.
 */
export function getBackendUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "";

  if (configured) {
    return configured.replace(/\/$/, "");
  }

  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://127.0.0.1:8000";
    }
    return "";
  }

  return process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "";
}
