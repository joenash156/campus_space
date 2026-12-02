"use client";

import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ApiClientError, submitRoomReport } from "@/lib/client-api";
import type { AvailabilityStatus, ReportableStatus, Room } from "@/types";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

interface ReportFormProps {
  roomId: string;
  currentStatus: AvailabilityStatus;
  onReported?: (updatedRoom: Room) => void;
}

const REPORT_ACTIONS: Array<{
  status: ReportableStatus;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  buttonClass: string;
}> = [
  {
    status: "available",
    label: "Available",
    description: "Seats are open right now",
    icon: CheckCircle2,
    buttonClass:
      "border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100 hover:border-emerald-300",
  },
  {
    status: "occupied",
    label: "Occupied",
    description: "Full or class in session",
    icon: AlertCircle,
    buttonClass:
      "border-rose-200 bg-rose-50/70 text-rose-900 hover:bg-rose-100 hover:border-rose-300",
  },
  {
    status: "unavailable",
    label: "Temporarily unavailable",
    description: "Locked, cleaning, or maintenance",
    icon: AlertTriangle,
    buttonClass:
      "border-amber-200 bg-amber-50/70 text-amber-900 hover:bg-amber-100 hover:border-amber-300",
  },
];

export function ReportForm({ roomId, currentStatus, onReported }: ReportFormProps) {
  const [submittingStatus, setSubmittingStatus] = useState<ReportableStatus | null>(null);
  const [turnstileToken] = useState("dev");

  async function handleReport(status: ReportableStatus) {
    if (submittingStatus) return;
    setSubmittingStatus(status);
    try {
      const { room } = await submitRoomReport(roomId, status, turnstileToken);
      toast.success("Availability updated", {
        description: `Marked as ${status === "unavailable" ? "temporarily unavailable" : status}.`,
      });
      onReported?.(room);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Could not submit your report. Please try again.";
      toast.error("Report failed", { description: message });
    } finally {
      setSubmittingStatus(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Report Current Availability</CardTitle>
        <CardDescription>
          Are you near this room? Help fellow students by confirming its live status. Reports
          stay fresh for 15 minutes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {REPORT_ACTIONS.map((action) => {
            const Icon = action.icon;
            const isSubmitting = submittingStatus === action.status;
            const isActive = currentStatus === action.status;
            return (
              <Button
                key={action.status}
                type="button"
                variant="outline"
                disabled={submittingStatus !== null}
                onClick={() => handleReport(action.status)}
                className={`h-auto flex-col items-start justify-start gap-1 rounded-xl border p-3.5 text-left ${
                  action.buttonClass
                } ${isActive ? "ring-2 ring-blue-500/40" : ""}`}
              >
                <span className="flex w-full items-center justify-between gap-2 text-sm font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    {isSubmitting ? "Submitting..." : action.label}
                  </span>
                </span>
                <span className="text-xs font-normal opacity-80">{action.description}</span>
              </Button>
            );
          })}
        </div>

        {/* TODO: TurnstileWidget (Amy) — render <TurnstileWidget onToken={setTurnstileToken} /> once feat/ai-integrations merges */}
        <p className="text-xs text-slate-500">
          Student reports are labeled as student-reported and verified against abuse checks.
        </p>
      </CardContent>
    </Card>
  );
}
