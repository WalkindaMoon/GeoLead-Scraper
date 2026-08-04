"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/apiFetch";
import { playCompletionTick, unlockAudio } from "@/lib/completionSound";

type JobSnapshot = {
  _id: string;
  status: "pending" | "processing" | "done" | "failed" | "cancelled";
  resultCount: number;
  search: { category: string; subCategory?: string };
};

type Toast = {
  id: string;
  jobId: string;
  kind: "done" | "failed";
  message: string;
};

const POLL_INTERVAL_MS = 8000;
const TOAST_LIFETIME_MS = 7000;
const NON_TERMINAL = new Set(["pending", "processing"]);

function jobLabel(job: JobSnapshot): string {
  return job.search.subCategory ? `${job.search.category} / ${job.search.subCategory}` : job.search.category;
}

/**
 * Mounted once per authenticated layout. Polls the current user's own jobs
 * (the same /api/jobs a customer already owns — no new endpoint) and, on
 * detecting a pending/processing -> done|failed transition, surfaces a
 * browser notification, an in-app toast, and (for "done" only) a short
 * synthesized tick sound.
 */
export default function JobCompletionNotifier() {
  const router = useRouter();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const prevStatuses = useRef<Map<string, JobSnapshot["status"]>>(new Map());
  const seeded = useRef(false);

  useEffect(() => {
    const unlock = () => {
      unlockAudio();
      window.removeEventListener("click", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchstart", unlock);
    };
    window.addEventListener("click", unlock);
    window.addEventListener("keydown", unlock);
    window.addEventListener("touchstart", unlock);

    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((cur) => cur.filter((t) => t.id !== id));
  }, []);

  const poll = useCallback(async () => {
    const res = await apiFetch("/api/jobs").catch(() => null);
    if (!res || !res.ok) return;
    const data = await res.json().catch(() => null);
    const jobs: JobSnapshot[] = data?.jobs ?? [];

    if (!seeded.current) {
      // First load: record current statuses without notifying, so jobs that
      // finished before this page was ever opened don't fire a false alert.
      jobs.forEach((j) => prevStatuses.current.set(j._id, j.status));
      seeded.current = true;
      return;
    }

    for (const job of jobs) {
      const prev = prevStatuses.current.get(job._id);
      prevStatuses.current.set(job._id, job.status);

      if (!(prev === undefined || NON_TERMINAL.has(prev)) || prev === job.status) continue;
      if (job.status !== "done" && job.status !== "failed") continue;
      const kind = job.status;

      const label = jobLabel(job);
      const message =
        kind === "done"
          ? `"${label}" finished — ${job.resultCount} result${job.resultCount === 1 ? "" : "s"} ready.`
          : `"${label}" failed to complete.`;

      setToasts((cur) => [...cur, { id: `${job._id}-${Date.now()}`, jobId: job._id, kind, message }]);

      if (kind === "done") {
        playCompletionTick();
      }

      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        new Notification(kind === "done" ? "GeoLead: job complete" : "GeoLead: job failed", {
          body: message,
        });
      }
    }
  }, []);

  useEffect(() => {
    poll();
    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [poll]);

  useEffect(() => {
    const timers = toasts.map((t) => setTimeout(() => dismissToast(t.id), TOAST_LIFETIME_MS));
    return () => timers.forEach(clearTimeout);
  }, [toasts, dismissToast]);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast toast-${t.kind}`}
          onClick={() => {
            router.push(`/dashboard/jobs/${t.jobId}`);
            dismissToast(t.id);
          }}
        >
          <span>{t.message}</span>
          <button
            type="button"
            className="toast-close"
            aria-label="Dismiss"
            onClick={(e) => {
              e.stopPropagation();
              dismissToast(t.id);
            }}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
