"use client";
import { Check, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/client-api";
import { REPORT_LABEL, STATUS_LABEL } from "@/lib/format";
import { REPORTABLE_STATUSES, type ReportableStatus, type Room } from "@/types";
import { STATUS_BG } from "./status";
import { TurnstileWidget } from "./turnstile-widget";

const HINT: Record<ReportableStatus, string> = {
  available: "Empty or with space for more",
  occupied: "A class or group is using it",
  unavailable: "Locked, cleaning or booked out",
};

export function ReportForm({ roomId, onReported }: { roomId: string; onReported: (room: Room) => void }) {
  const [token, setToken] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);
  const [sending, setSending] = useState<ReportableStatus | null>(null);
  const [lastSent, setLastSent] = useState<ReportableStatus | null>(null);

  async function send(status: ReportableStatus) {
    if (!token) {
      toast.error("Verification is still running. Wait a second and try again.");
      return;
    }
    setSending(status);
    try {
      const { room } = await api.report(roomId, status, token);
      setLastSent(status);
      onReported(room);
      toast.success(`Reported as ${STATUS_LABEL[status].toLowerCase()}. Thanks for helping other students.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't send your report. Try again.");
    } finally {
      setSending(null);
      setToken(null);
      setWidgetKey((k) => k + 1); // Turnstile tokens are single-use.
    }
  }

  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-3">
        {REPORTABLE_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            disabled={sending !== null}
            onClick={() => send(s)}
            className="group flex items-start gap-3 rounded-[var(--radius-control)] border border-line-strong bg-placard p-3.5 text-left transition-colors hover:border-ink-soft hover:bg-white disabled:cursor-wait disabled:opacity-70"
          >
            <span className={`mt-1 grid size-4 shrink-0 place-items-center rounded-full ${STATUS_BG[s]}`}>
              {sending === s ? (
                <LoaderCircle className="size-3 animate-spin text-white" aria-hidden />
              ) : lastSent === s ? (
                <Check className="size-3 text-white" strokeWidth={3} aria-hidden />
              ) : null}
            </span>
            <span>
              <span className="block font-extrabold">{REPORT_LABEL[s]}</span>
              <span className="block text-[13px] leading-snug text-ink-soft">{HINT[s]}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="mt-3">
        <TurnstileWidget key={widgetKey} onToken={setToken} />
      </div>
    </div>
  );
}
