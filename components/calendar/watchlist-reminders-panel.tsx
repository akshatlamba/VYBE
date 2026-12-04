"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bell,
  BellOff,
  Calendar,
  CalendarCheck,
  Clock,
  ExternalLink,
  Eye,
  Mail,
  MapPin,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { api } from "@/lib/api/client";
import { INITIAL_OPPORTUNITIES } from "@/lib/data/mock-db";

interface WatchlistPanelProps {
  studentId: number;
  onCalendarSyncChange?: () => void;
}

const LEAD_TIME_OPTIONS = [
  { value: 15, label: "15 mins before" },
  { value: 60, label: "1 hour before" },
  { value: 360, label: "6 hours before" },
  { value: 1440, label: "1 day before" },
  { value: 4320, label: "3 days before" },
];

export function WatchlistRemindersPanel({
  studentId,
  onCalendarSyncChange,
}: WatchlistPanelProps) {
  const [events, setEvents] = useState<any[]>([]);
  const [watchlist, setWatchlist] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [resendConfigured, setResendConfigured] = useState(false);
  const [studentEmail, setStudentEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ text: string; tone: "ok" | "err" } | null>(null);
  const [runningWorker, setRunningWorker] = useState(false);

  // View Event Detail Modal (GET /events/{event_id})
  const [selectedEventDetail, setSelectedEventDetail] = useState<any | null>(null);

  // Create Platform Event Modal (POST /events/)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newEventForm, setNewEventForm] = useState({
    title: "",
    organizer: "SRM Innovation Hub",
    category: "Hackathons",
    venue: "Main Auditorium & Hybrid",
    start_at: "2026-12-10T10:00",
    end_at: "2026-12-10T17:00",
    registration_deadline: "2026-12-08T18:00",
    registration_url: "",
    source_url: "",
    description: "",
  });

  const showToast = useCallback((text: string, tone: "ok" | "err" = "ok") => {
    setNotice({ text, tone });
    setTimeout(() => setNotice(null), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [evRes, wlRes, remRes] = await Promise.all([
        api.events.getAll(),
        api.events.getWatchlist(studentId),
        api.notifications.getReminders(studentId),
      ]);

      if (evRes.is_live && evRes.data.length > 0) {
        setEvents(evRes.data);
      } else {
        setEvents(
          INITIAL_OPPORTUNITIES.slice(0, 4).map((opp, idx) => ({
            id: idx + 1,
            title: opp.title,
            organizer: opp.organizer,
            category: opp.type,
            start_at: opp.deadline,
            end_at: null,
            registration_deadline: opp.deadline,
            venue: opp.location || "Virtual",
            registration_url: opp.source_url,
            source_url: opp.source_url,
            description: opp.description,
          }))
        );
      }

      if (wlRes.success) {
        setWatchlist(wlRes.data || []);
      }

      if (remRes.success && remRes.data) {
        setReminders(remRes.data.reminders || []);
        setResendConfigured(Boolean(remRes.data.resend_configured));
        setStudentEmail(remRes.data.email || null);
      }
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const isEventWatchlisted = (eventId: number) =>
    watchlist.some((w) => w.event_id === eventId);

  const handleInspectEvent = async (eventObj: any) => {
    setSelectedEventDetail(eventObj);
    const live = await api.events.getOne(eventObj.id);
    if (live.is_live && live.data) {
      setSelectedEventDetail(live.data);
    }
  };

  const handleSaveToWatchlist = async (eventObj: any) => {
    let defaultEmail = true;
    try {
      const pref = localStorage.getItem("vybe-email-reminder-opt-in");
      if (pref !== null) defaultEmail = pref === "true";
    } catch {}

    const res = await api.events.addToWatchlist(studentId, eventObj.id, {
      reminder_enabled: true,
      reminder_minutes_before: 1440,
      notify_email: defaultEmail,
      notify_in_app: true,
      sync_to_google_calendar: true,
    });

    if (res.success && res.data) {
      setWatchlist((prev) => [...prev, res.data]);
      showToast(`Saved "${eventObj.title}" to Watchlist & Calendar sync!`);
      loadAll();
      onCalendarSyncChange?.();
    } else if (res.error) {
      showToast(res.error, "err");
    } else {
      const fallbackEntry = {
        id: Date.now(),
        student_id: studentId,
        event_id: eventObj.id,
        reminder_enabled: true,
        reminder_minutes_before: 1440,
        notify_email: defaultEmail,
        notify_in_app: true,
        sync_to_google_calendar: true,
        created_at: new Date().toISOString(),
        event: eventObj,
      };
      setWatchlist((prev) => [...prev, fallbackEntry]);
      showToast(`Saved "${eventObj.title}" locally.`);
    }
  };

  const handleTogglePreference = async (
    eventId: number,
    patch: Record<string, any>
  ) => {
    setWatchlist((prev) =>
      prev.map((w) => (w.event_id === eventId ? { ...w, ...patch } : w))
    );
    const res = await api.events.updateWatchlist(studentId, eventId, patch);
    if (res.success && res.data) {
      setWatchlist((prev) =>
        prev.map((w) => (w.event_id === eventId ? res.data : w))
      );
      showToast("Watchlist reminder preferences updated.");
      loadAll();
      onCalendarSyncChange?.();
    }
  };

  const handleRemoveWatchlist = async (eventId: number, title: string) => {
    setWatchlist((prev) => prev.filter((w) => w.event_id !== eventId));
    await api.events.removeFromWatchlist(studentId, eventId);
    showToast(`Removed "${title}" from Watchlist.`);
    loadAll();
    onCalendarSyncChange?.();
  };

  const handleCreatePlatformEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventForm.title.trim() || creating) return;
    setCreating(true);
    try {
      const res = await api.events.createEvent({
        title: newEventForm.title.trim(),
        organizer: newEventForm.organizer.trim() || undefined,
        category: newEventForm.category,
        venue: newEventForm.venue.trim() || undefined,
        description: newEventForm.description.trim() || undefined,
        start_at: new Date(newEventForm.start_at).toISOString(),
        end_at: newEventForm.end_at
          ? new Date(newEventForm.end_at).toISOString()
          : undefined,
        registration_deadline: newEventForm.registration_deadline
          ? new Date(newEventForm.registration_deadline).toISOString()
          : undefined,
        registration_url: newEventForm.registration_url.trim() || undefined,
        source_url: newEventForm.source_url.trim() || undefined,
      });
      if (res.success && res.data) {
        setEvents((prev) => [...prev, res.data]);
        setShowCreateModal(false);
        setNewEventForm((f) => ({ ...f, title: "", description: "" }));
        showToast(`Published platform event "${res.data.title}"!`);
      } else {
        showToast(res.error || "Please verify event dates and URLs.", "err");
      }
    } finally {
      setCreating(false);
    }
  };

  const handleRunReminderCheck = async () => {
    setRunningWorker(true);
    try {
      const res = await api.notifications.processDueReminders(studentId);
      showToast(res.message, res.success ? "ok" : "err");
      await loadAll();
    } finally {
      setRunningWorker(false);
    }
  };

  return (
    <section className="glass-card rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col gap-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-lime-700 dark:text-[#D3E57A]">
            <Bell className="w-3.5 h-3.5" />
            Platform Events, Watchlist &amp; Reminder Worker
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
            Deadline Watchlist &amp; Automated Resend Alerts
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            Subscribe to institutional events, customize lead times &amp; email/Google Calendar `.ics` sync, and monitor background delivery.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold glass-pill text-slate-700 dark:text-slate-200 hover:text-black dark:hover:text-white"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Sync
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-black bg-[#D3E57A] text-[#1A2E05] shadow-glow-lime hover:brightness-105 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Publish Event
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center justify-between border ${
            notice.tone === "err"
              ? "bg-rose-500/[0.12] border-rose-500/25 text-rose-700 dark:text-rose-300"
              : "bg-emerald-500/[0.12] border-emerald-500/25 text-emerald-800 dark:text-emerald-300"
          }`}
        >
          <span className="flex items-center gap-1.5">
            {notice.tone === "err" ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            {notice.text}
          </span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Platform Events Feed */}
        <div className="xl:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Platform Events ({events.length})
            </h3>
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Click Save to schedule alerts
            </span>
          </div>

          <div className="flex flex-col gap-2.5 max-h-[380px] overflow-y-auto pr-1">
            {events.map((ev) => {
              const saved = isEventWatchlisted(ev.id);
              return (
                <div
                  key={ev.id}
                  className="p-3.5 rounded-2xl bg-white/[0.46] dark:bg-white/[0.05] backdrop-blur-md border border-white/60 dark:border-white/[0.12] flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
                        {ev.category || "Event"}
                      </span>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-1 line-clamp-1">
                        {ev.title}
                      </h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{ev.venue || ev.organizer || "Online"}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-white/10">
                    <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                      {new Date(ev.start_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleInspectEvent(ev)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/5 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:text-black dark:hover:text-white inline-flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        View
                      </button>
                      {saved ? (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#D3E57A]/25 text-[#425008] dark:text-[#D3E57A]">
                          In Watchlist
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSaveToWatchlist(ev)}
                          className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#1E1E22] text-white dark:bg-[#D3E57A] dark:text-[#1E1E22] cursor-pointer"
                        >
                          + Watchlist
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Saved Watchlist & Reminder Preferences + Worker Status */}
        <div className="xl:col-span-7 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              My Watchlist &amp; Reminder Preferences ({watchlist.length})
            </h3>
            <span className="text-[11px] text-slate-600 dark:text-slate-300">
              Recipient: <strong className="text-slate-900 dark:text-white">{studentEmail || "student@vybe.app"}</strong>
            </span>
          </div>

          {watchlist.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 text-center text-xs text-slate-600 dark:text-slate-300">
              No saved events in your watchlist yet. Click <strong>+ Watchlist</strong> on any event on the left to configure reminders and `.ics` export.
            </div>
          ) : (
            <div className="flex flex-col gap-3 max-h-[260px] overflow-y-auto pr-1">
              {watchlist.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3.5 rounded-2xl bg-white/[0.48] dark:bg-white/[0.05] backdrop-blur-md border border-white/60 dark:border-white/[0.12] flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        {entry.event?.title || `Event #${entry.event_id}`}
                      </h4>
                      <span className="text-[11px] text-slate-600 dark:text-slate-300">
                        Starts {entry.event?.start_at ? new Date(entry.event.start_at).toLocaleString() : "Upcoming"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleRemoveWatchlist(
                          entry.event_id,
                          entry.event?.title || "Event"
                        )
                      }
                      className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                      title="Remove from watchlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        handleTogglePreference(entry.event_id, {
                          reminder_enabled: !entry.reminder_enabled,
                        })
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold border transition-colors cursor-pointer ${
                        entry.reminder_enabled
                          ? "bg-[#D3E57A]/25 border-[#D3E57A]/50 text-[#425008] dark:text-[#D3E57A]"
                          : "bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {entry.reminder_enabled ? (
                        <Bell className="w-3 h-3" />
                      ) : (
                        <BellOff className="w-3 h-3" />
                      )}
                      {entry.reminder_enabled ? "Reminder On" : "Muted"}
                    </button>

                    <select
                      aria-label="Reminder lead time"
                      value={entry.reminder_minutes_before}
                      onChange={(e) =>
                        handleTogglePreference(entry.event_id, {
                          reminder_minutes_before: Number(e.target.value),
                        })
                      }
                      className="px-2.5 py-1 rounded-full bg-white dark:bg-[#1C1C22] border border-slate-300 dark:border-white/15 text-[11px] font-semibold text-slate-800 dark:text-white"
                    >
                      {LEAD_TIME_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        handleTogglePreference(entry.event_id, {
                          notify_email: !entry.notify_email,
                        })
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold border cursor-pointer ${
                        entry.notify_email
                          ? "bg-sky-500/15 border-sky-500/35 text-sky-800 dark:text-sky-300"
                          : "bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <Mail className="w-3 h-3" />
                      Email {entry.notify_email ? "On" : "Off"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleTogglePreference(entry.event_id, {
                          notify_in_app: !entry.notify_in_app,
                        })
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold border cursor-pointer ${
                        entry.notify_in_app
                          ? "bg-purple-500/15 border-purple-500/35 text-purple-800 dark:text-purple-300"
                          : "bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      In-App {entry.notify_in_app ? "On" : "Off"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleTogglePreference(entry.event_id, {
                          sync_to_google_calendar: !entry.sync_to_google_calendar,
                        })
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold border cursor-pointer ${
                        entry.sync_to_google_calendar
                          ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-800 dark:text-emerald-300"
                          : "bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <CalendarCheck className="w-3 h-3" />
                      .ICS Sync {entry.sync_to_google_calendar ? "On" : "Off"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Background Reminder Worker & Resend Pipeline Status */}
          <div className="p-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#2F6BFF] dark:text-[#D3E57A]" />
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  Reminder Delivery Pipeline (15s poll)
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    resendConfigured
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  {resendConfigured ? "Resend Email Live" : "In-App Ready (RESEND_API_KEY optional)"}
                </span>
              </div>

              <button
                type="button"
                onClick={handleRunReminderCheck}
                disabled={runningWorker}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#1E1E22] text-white dark:bg-white dark:text-[#1E1E22] disabled:opacity-50 cursor-pointer"
              >
                <Play className="w-3 h-3" />
                {runningWorker ? "Running..." : "Process Due Now"}
              </button>
            </div>

            {reminders.length === 0 ? (
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                No queued reminders yet. Upcoming watchlisted events schedule reminders automatically.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto">
                {reminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px] px-2.5 py-1.5 rounded-xl bg-white/70 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/5"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[200px]">
                      {rem.event_title}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 font-mono">
                      Due: {rem.scheduled_for ? new Date(rem.scheduled_for).toLocaleString() : "N/A"}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                        rem.status === "sent"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : rem.status === "failed"
                          ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                          : rem.status === "cancelled"
                          ? "bg-slate-500/15 text-slate-600 dark:text-slate-300"
                          : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {rem.status} ({rem.attempts}/{rem.max_attempts})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* View Event Detail Modal (GET /events/{event_id}) */}
      {selectedEventDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setSelectedEventDetail(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#16161C]/95 border border-slate-200 dark:border-white/15 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
                  {selectedEventDetail.category || "Platform Event"}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-1.5">
                  {selectedEventDetail.title}
                </h3>
                {selectedEventDetail.organizer && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Organized by {selectedEventDetail.organizer}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedEventDetail(null)}
                className="p-1.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedEventDetail.description && (
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {selectedEventDetail.description}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-white/[0.04] p-3.5 rounded-2xl border border-slate-200 dark:border-white/10">
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                  Starts At
                </div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(selectedEventDetail.start_at).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400">
                  Venue / Location
                </div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {selectedEventDetail.venue || "Online / Virtual"}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {selectedEventDetail.registration_url || selectedEventDetail.source_url ? (
                <a
                  href={selectedEventDetail.registration_url || selectedEventDetail.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2F6BFF] dark:text-[#D3E57A] hover:underline"
                >
                  Open Event Portal <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <div />
              )}
              {!isEventWatchlisted(selectedEventDetail.id) && (
                <button
                  type="button"
                  onClick={() => {
                    handleSaveToWatchlist(selectedEventDetail);
                    setSelectedEventDetail(null);
                  }}
                  className="px-4 py-2 rounded-full text-xs font-black bg-[#D3E57A] text-[#1A2E05]"
                >
                  + Save to Watchlist
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Platform Event Modal (POST /events/) */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#16161C]/95 border border-slate-200 dark:border-white/15 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Publish Platform / Campus Event
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-full text-slate-500 dark:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePlatformEvent} className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                  Event Title
                </label>
                <input
                  type="text"
                  required
                  value={newEventForm.title}
                  onChange={(e) => setNewEventForm({ ...newEventForm, title: e.target.value })}
                  placeholder="e.g. Campus GenAI Buildathon 2026"
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Organizer
                  </label>
                  <input
                    type="text"
                    value={newEventForm.organizer}
                    onChange={(e) => setNewEventForm({ ...newEventForm, organizer: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    value={newEventForm.category}
                    onChange={(e) => setNewEventForm({ ...newEventForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Start Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={newEventForm.start_at}
                    onChange={(e) => setNewEventForm({ ...newEventForm, start_at: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    End Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={newEventForm.end_at}
                    onChange={(e) => setNewEventForm({ ...newEventForm, end_at: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                  Venue &amp; Registration Link (optional)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newEventForm.venue}
                    onChange={(e) => setNewEventForm({ ...newEventForm, venue: e.target.value })}
                    placeholder="Venue"
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white"
                  />
                  <input
                    type="url"
                    value={newEventForm.registration_url}
                    onChange={(e) => setNewEventForm({ ...newEventForm, registration_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newEventForm.description}
                  onChange={(e) => setNewEventForm({ ...newEventForm, description: e.target.value })}
                  placeholder="Schedule highlights or eligibility criteria..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-full text-xs font-bold glass-pill text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newEventForm.title.trim()}
                  className="px-5 py-2 rounded-full text-xs font-black bg-[#D3E57A] text-[#1A2E05] disabled:opacity-40"
                >
                  {creating ? "Publishing..." : "Publish Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
