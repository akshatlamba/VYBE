// ==============================================================================
// VYBE Centralized Typed API Client
// Connects Next.js Frontend to FastAPI Backend with Type Safety & Graceful Fallbacks
// ==============================================================================

import { INITIAL_SIGNALS, INITIAL_OPPORTUNITIES, PERSONAS, OUTCOMES_STORE } from "../data/mock-db";
import { getBackendUrl } from "./backend-url";
import { ensureAuthToken, getAuthHeaders } from "../auth/auth-context";

const FASTAPI_BASE_URL = getBackendUrl();

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs: number = 6000): Promise<Response> {
  if (!url || url.startsWith("/")) {
    throw new Error("Live FastAPI backend URL is not configured for this environment.");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  await ensureAuthToken();
  const authHeaders = getAuthHeaders();

  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        ...authHeaders,
        ...(options.headers as Record<string, string> | undefined),
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

export const api = {
  // ==========================================
  // STUDENT DNA & PROFILE
  // ==========================================
  students: {
    async getStudent(studentId: number = 1): Promise<{ success: boolean; data: any; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/students/${studentId}`, {
          headers: { "Content-Type": "application/json" },
        });
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json.profile || json, is_live: true };
        }
      } catch {
        // Fallback to persona
      }
      const personaFallback =
        studentId === 2 ? PERSONAS.startup : studentId === 3 ? PERSONAS.research : PERSONAS.beginner;
      return { success: true, data: personaFallback, is_live: false };
    },

    async updateStudent(
      studentId: number = 1,
      updates: { name?: string; interest?: string; skill_level?: string; goal?: string }
    ): Promise<{ success: boolean; data: any; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/students/${studentId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json.profile || json, is_live: true };
        }
      } catch {
        // Offline fallback
      }
      const personaTarget =
        studentId === 2 ? PERSONAS.startup : studentId === 3 ? PERSONAS.research : PERSONAS.beginner;
      if (updates.name) personaTarget.name = updates.name;
      if (
        updates.goal === "internship" ||
        updates.goal === "startup" ||
        updates.goal === "research" ||
        updates.goal === "hackathon"
      ) {
        personaTarget.primary_goal = updates.goal;
      }
      return { success: true, data: { ...personaTarget, ...updates }, is_live: false };
    },

    async getProfile(studentId: number = 1): Promise<{ success: boolean; data: any; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/students/${studentId}/profile`, {
          headers: { "Content-Type": "application/json" },
        });
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json.profile || json, is_live: true };
        }
      } catch {
        // Fallback to active persona
      }
      const personaFallback =
        studentId === 2 ? PERSONAS.startup : studentId === 3 ? PERSONAS.research : PERSONAS.beginner;
      return { success: true, data: personaFallback, is_live: false };
    },

    async updateProfile(studentId: number = 1, profileData: any): Promise<{ success: boolean; data: any; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/students/${studentId}/profile`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(profileData),
        });
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json.profile || json, is_live: true };
        }
      } catch {
        // Fallback update in-memory
      }
      Object.assign(PERSONAS.beginner, profileData);
      return { success: true, data: PERSONAS.beginner, is_live: false };
    },
  },

  // ==========================================
  // PULSE CONVERSATIONAL INTELLIGENCE
  // ==========================================
  pulse: {
    async ask(params: {
      student_id?: number | string;
      question: string;
      signal_id?: string;
      persona_id?: string;
      language?: string;
    }): Promise<{ success: boolean; data: any; is_live: boolean }> {
      // 1. Try FastAPI backend directly
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/pulse/ask`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            student_id: params.student_id || 1,
            question: params.question,
            signal_id: params.signal_id,
            persona_id: params.persona_id,
            language: params.language || "en",
          }),
        }, 8000);

        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json, is_live: true };
        }
      } catch {
        // Fallback to Next.js API route proxy / mock AI provider
      }

      try {
        const res = await fetch("/api/pulse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: params.question,
            persona_id: params.persona_id || "beginner",
            signal_id: params.signal_id,
            language: params.language || "en",
          }),
        });
        const json = await res.json();
        return { success: json.success, data: json.data, is_live: false };
      } catch (err: any) {
        return {
          success: false,
          data: {
            content: "PULSE is momentarily reconnecting. Please check backend status.",
            why_this: "Connection temporary pause.",
            action_proposals: [],
            opportunity_ids: [],
          },
          is_live: false,
        };
      }
    },
  },

  // ==========================================
  // WORLD PULSE & WORLD-TO-ACTION
  // ==========================================
  worldPulse: {
    async getSignals(): Promise<{ success: boolean; data: any[]; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/world-to-action/signals`);
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json.data || json, is_live: true };
        }
      } catch {
        // Fallback
      }
      return { success: true, data: INITIAL_SIGNALS, is_live: false };
    },

    async getWorldToAction(studentId: number = 1): Promise<{ success: boolean; data: any; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/world-to-action/${studentId}`);
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json, is_live: true };
        }
      } catch {
        // Fallback
      }
      const personaTarget =
        studentId === 2 ? PERSONAS.startup : studentId === 3 ? PERSONAS.research : PERSONAS.beginner;
      return {
        success: true,
        data: {
          student: personaTarget,
          world_pulse: {
            recommended_trends: INITIAL_SIGNALS.slice(0, 3).map((sig, i) => ({
              ...sig,
              match_score: 94 - i * 6,
              match_reasons: [
                `Aligned with your ${personaTarget.department} focus`,
                `Matches ${personaTarget.primary_goal} trajectory`,
              ],
            })),
            live_signals: INITIAL_SIGNALS,
          },
          personalized_recommendation: {
            top_trend: INITIAL_SIGNALS[0]?.title,
            category: INITIAL_SIGNALS[0]?.category || "AI",
            reason: [
              `Matched to your ${personaTarget.academic_year} ${personaTarget.department} DNA profile`,
              `Reinforces your ${personaTarget.primary_goal} readiness goal`,
            ],
            match_score: 94,
          },
          action_plan: [
            {
              kind: "learn",
              title: "Learn Python Async & Agent Tool Calling",
              description: "Complete core async HTTP patterns and typed schemas.",
            },
            {
              kind: "build",
              title: "Build & Ship Prototype in Growth Passport",
              description: "Create a documented repo with 3 reproducible test cases.",
            },
            {
              kind: "apply",
              title: "Apply to Smart India Hackathon 2026",
              description: "Submit verified team prototype before deadline.",
            },
          ],
          project_roadmap: {
            project_title: "AI Study & Opportunity Copilot",
            level: personaTarget.academic_year,
            skills_to_learn: ["Python", "FastAPI", "AI Agents", "System Design"],
            milestones: [
              { step: 1, title: "Learn the fundamentals & async APIs", status: "not_started" },
              { step: 2, title: "Plan your system architecture", status: "not_started" },
              { step: 3, title: "Build the working MVP prototype", status: "not_started" },
              { step: 4, title: "Test accuracy and latency benchmarks", status: "not_started" },
              { step: 5, title: "Document repo and publish proof in Passport", status: "not_started" },
            ],
          },
          opportunity_radar: {
            recommended_opportunities: INITIAL_OPPORTUNITIES.slice(0, 3).map((opp, i) => ({
              ...opp,
              match_score: 92 - i * 5,
              match_reasons: [`Strong fit for ${personaTarget.department}`],
            })),
          },
        },
        is_live: false,
      };
    },
  },

  // ==========================================
  // EVENTS & WATCHLIST & CALENDAR
  // ==========================================
  events: {
    async getAll(category?: string): Promise<{ success: boolean; data: any[]; is_live: boolean }> {
      try {
        const qs = category ? `?category=${encodeURIComponent(category)}` : "";
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/events/${qs}`);
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json, is_live: true };
        }
      } catch {}
      return { success: true, data: [], is_live: false };
    },

    async getOne(eventId: number): Promise<{ success: boolean; data: any; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/events/${eventId}`);
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json, is_live: true };
        }
      } catch {}
      return { success: false, data: null, is_live: false };
    },

    async createEvent(payload: {
      title: string;
      description?: string;
      organizer?: string;
      category?: string;
      start_at: string;
      end_at?: string;
      registration_deadline?: string;
      venue?: string;
      registration_url?: string;
      source_url?: string;
    }): Promise<{ success: boolean; data: any; error?: string; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/events/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json, is_live: true };
        }
        const err = await res.json().catch(() => ({}));
        return { success: false, data: null, error: err.detail || "Could not create event", is_live: true };
      } catch {
        return {
          success: true,
          data: { id: Date.now(), ...payload, created_at: new Date().toISOString() },
          is_live: false,
        };
      }
    },

    async getWatchlist(studentId: number = 1): Promise<{ success: boolean; data: any[]; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/events/watchlist/${studentId}`);
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json, is_live: true };
        }
      } catch {}
      return { success: true, data: [], is_live: false };
    },

    async addToWatchlist(studentId: number, eventId: number, prefs?: any): Promise<{ success: boolean; data: any; error?: string }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/events/watchlist`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            student_id: studentId,
            event_id: eventId,
            ...(prefs || {}),
          }),
        });
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json };
        }
        const err = await res.json().catch(() => ({}));
        return { success: false, data: null, error: err.detail || "Failed to add to watchlist" };
      } catch {}
      return { success: false, data: null };
    },

    async updateWatchlist(studentId: number, eventId: number, updates: any): Promise<{ success: boolean; data: any; error?: string }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/events/watchlist/${studentId}/${eventId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json };
        }
        const err = await res.json().catch(() => ({}));
        return { success: false, data: null, error: err.detail || "Failed to update preferences" };
      } catch {}
      return { success: false, data: null };
    },

    async removeFromWatchlist(studentId: number, eventId: number): Promise<boolean> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/events/watchlist/${studentId}/${eventId}`, {
          method: "DELETE",
        });
        return res.ok;
      } catch {
        return false;
      }
    },

    getCalendarExportUrl(studentId: number = 1): string {
      const base = getBackendUrl();
      return base ? `${base}/events/calendar/${studentId}/export.ics` : "";
    },
  },

  // ==========================================
  // COMMUNITY POSTS & THREADED REPLIES
  // ==========================================
  community: {
    async getPosts(signalId?: string): Promise<{ success: boolean; data: any[]; is_live: boolean }> {
      try {
        const qs = signalId ? `?signal_id=${encodeURIComponent(signalId)}` : "";
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/community/posts${qs}`);
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json.data || [], is_live: true };
        }
      } catch {}
      return { success: false, data: [], is_live: false };
    },

    async createPost(payload: {
      student_id: number;
      signal_id?: string;
      post_type?: string;
      content: string;
      source_url?: string;
    }): Promise<{ success: boolean; data: any; error?: string; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/community/posts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok) {
          return { success: true, data: json.data, is_live: true };
        }
        return { success: false, data: null, error: json.detail || "Could not create post", is_live: true };
      } catch {
        return { success: false, data: null, is_live: false };
      }
    },

    async getComments(postId: number): Promise<{ success: boolean; data: any[]; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/community/posts/${postId}/comments`);
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json.data || [], is_live: true };
        }
      } catch {}
      return { success: false, data: [], is_live: false };
    },

    async createComment(
      postId: number,
      payload: { student_id: number; content: string; parent_comment_id?: number | null }
    ): Promise<{ success: boolean; data: any; error?: string; status?: number; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/community/posts/${postId}/comments`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok) {
          return { success: true, data: json.data, is_live: true };
        }
        return {
          success: false,
          data: null,
          error: json.detail || "Could not add reply",
          status: res.status,
          is_live: true,
        };
      } catch {
        return { success: false, data: null, is_live: false };
      }
    },

    async toggleVote(postId: number, studentId: number): Promise<{ success: boolean; helpful_count?: number }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/community/posts/${postId}/vote`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ student_id: studentId }),
        });
        if (res.ok) {
          const json = await res.json();
          return { success: true, helpful_count: json.helpful_count };
        }
      } catch {}
      return { success: false };
    },

    async reportTarget(payload: {
      reporter_student_id: number;
      target_type: "post" | "comment";
      target_id: number;
      reason: string;
      details?: string;
    }): Promise<{ success: boolean; error?: string }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/community/reports`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) return { success: true };
        const json = await res.json().catch(() => ({}));
        return { success: false, error: json.detail || "Could not submit report" };
      } catch {
        return { success: true };
      }
    },
  },

  // ==========================================
  // GROWTH PASSPORT (PROJECTS, EVIDENCE)
  // ==========================================
  passport: {
    async getProjects(studentId: number = 1): Promise<{ success: boolean; data: any[]; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/growth-passport/projects/student/${studentId}`);
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json.projects || json, is_live: true };
        }
      } catch {}
      return { success: true, data: OUTCOMES_STORE as any, is_live: false };
    },

    async getSummary(studentId: number = 1): Promise<{ success: boolean; data: any; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/growth-passport/summary/${studentId}`);
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json, is_live: true };
        }
      } catch {}
      return {
        success: true,
        data: {
          total_records: OUTCOMES_STORE.length,
          verified_count: OUTCOMES_STORE.filter((o) => o.verification === "verified").length,
          link_supported_count: OUTCOMES_STORE.filter((o) => o.verification === "link_supported").length,
          self_reported_count: OUTCOMES_STORE.filter((o) => o.verification === "self_reported").length,
          skills_gained: Array.from(new Set(OUTCOMES_STORE.flatMap((o) => o.skills_gained))),
        },
        is_live: false,
      };
    },

    async createProject(studentId: number, title: string, description?: string, category?: string): Promise<any> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/growth-passport/projects`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ student_id: studentId, title, description, category }),
        });
        if (res.ok) {
          return await res.json();
        }
      } catch {}
      return null;
    },

    async getProject(projectId: number): Promise<any> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/growth-passport/projects/${projectId}`);
        if (res.ok) {
          return await res.json();
        }
      } catch {}
      return null;
    },

    async updateProject(
      projectId: number,
      updates: { title?: string; description?: string; category?: string; status?: "not_started" | "in_progress" | "completed" }
    ): Promise<any> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/growth-passport/projects/${projectId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        if (res.ok) {
          return await res.json();
        }
      } catch {}
      return null;
    },

    async addMilestone(projectId: number, title: string, description?: string): Promise<any> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/growth-passport/projects/${projectId}/milestones`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, description }),
        });
        if (res.ok) {
          return await res.json();
        }
      } catch {}
      return null;
    },

    async updateMilestone(
      milestoneId: number,
      updates: { title?: string; description?: string; status?: "not_started" | "in_progress" | "completed" }
    ): Promise<any> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/growth-passport/milestones/${milestoneId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });
        if (res.ok) {
          return await res.json();
        }
      } catch {}
      return null;
    },

    async addEvidence(projectId: number, title: string, url: string, evidenceType: string = "github"): Promise<any> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/growth-passport/projects/${projectId}/evidence`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, url, evidence_type: evidenceType }),
        });
        if (res.ok) {
          return await res.json();
        }
      } catch {}
      return null;
    },
  },

  // ==========================================
  // NOTIFICATIONS
  // ==========================================
  notifications: {
    async getNotifications(studentId: number = 1): Promise<{ success: boolean; data: any[]; unread: number; is_live: boolean }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/notifications/${studentId}`);
        if (res.ok) {
          const json = await res.json();
          return {
            success: true,
            data: json.notifications || [],
            unread: json.unread || 0,
            is_live: true,
          };
        }
      } catch {}
      return {
        success: true,
        data: [
          {
            id: 1,
            title: "Deadline Approaching",
            message: "Smart India Hackathon 2026 registration closes in 4 days.",
            is_read: false,
            created_at: new Date().toISOString(),
          },
          {
            id: 2,
            title: "Global Signal Aligned",
            message: "Autonomous Coding Agents signal aligns with your Python & AI skills.",
            is_read: false,
            created_at: new Date(Date.now() - 86400000).toISOString(),
          },
        ],
        unread: 2,
        is_live: false,
      };
    },

    async markAsRead(notificationId: number, studentId: number = 1): Promise<boolean> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/notifications/${notificationId}/read?student_id=${studentId}`, {
          method: "PATCH",
        });
        return res.ok;
      } catch {
        return false;
      }
    },

    async markAllAsRead(studentId: number = 1): Promise<boolean> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/notifications/${studentId}/read-all`, {
          method: "PATCH",
        });
        return res.ok;
      } catch {
        return false;
      }
    },

    async getUnreadCount(studentId: number = 1): Promise<{ success: boolean; unread_count: number }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/notifications/${studentId}/unread-count`);
        if (res.ok) {
          const json = await res.json();
          return { success: true, unread_count: Number(json.unread_count) || 0 };
        }
      } catch {}
      return { success: false, unread_count: 0 };
    },

    async getReminders(studentId: number = 1): Promise<{
      success: boolean;
      data: {
        email?: string | null;
        resend_configured: boolean;
        worker_poll_interval_seconds: number;
        reminders: any[];
      };
      is_live: boolean;
    }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/notifications/${studentId}/reminders`);
        if (res.ok) {
          const json = await res.json();
          return { success: true, data: json, is_live: true };
        }
      } catch {}
      return {
        success: true,
        data: {
          email: null,
          resend_configured: false,
          worker_poll_interval_seconds: 15,
          reminders: [],
        },
        is_live: false,
      };
    },

    async processDueReminders(studentId: number = 1): Promise<{
      success: boolean;
      claimed_count: number;
      resend_configured: boolean;
      message: string;
    }> {
      try {
        const res = await fetchWithTimeout(`${FASTAPI_BASE_URL}/notifications/${studentId}/reminders/process-due`, {
          method: "POST",
        });
        if (res.ok) {
          return await res.json();
        }
      } catch {}
      return {
        success: false,
        claimed_count: 0,
        resend_configured: false,
        message: "Reminder worker is offline in static fallback mode.",
      };
    },
  },
};
