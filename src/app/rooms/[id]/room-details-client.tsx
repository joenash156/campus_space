"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ReportForm } from "@/components/report-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  Building2Icon,
  ClockIcon,
  LayersIcon,
  MonitorIcon,
  PlugZapIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  UsersIcon,
  WifiIcon,
  WindIcon,
} from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  ApiClientError,
  fetchRoomDetails,
  formatFacility,
  formatRelativeTime,
  formatRoomType,
  type AvailabilityReport,
  type Facility,
  type Room,
} from "@/lib/client-api";

const FACILITY_ICONS: Record<Facility, React.ComponentType<{ className?: string }>> = {
  wifi: WifiIcon,
  computers: MonitorIcon,
  air_conditioning: WindIcon,
  power_outlets: PlugZapIcon,
};

function formatTimestamp(iso: string | null): string {
  if (!iso) return "No reports recorded";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function RoomDetailsSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-5 w-36" />
      <Card className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-44" />
          </div>
          <Skeleton className="h-7 w-28 rounded-full" />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      </Card>
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

export function RoomDetailsClient() {
  const params = useParams<{ id: string }>();
  const roomId = params?.id ?? "";

  const [room, setRoom] = useState<Room | null>(null);
  const [reports, setReports] = useState<AvailabilityReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!roomId) return;
    let active = true;

    async function load() {
      try {
        const data = await fetchRoomDetails(roomId);
        if (!active) return;
        setRoom(data.room);
        setReports(data.reports);
        setError(null);
      } catch (err) {
        if (!active) return;
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Unable to load room details.";
        setError(message);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [roomId, reloadNonce]);

  function handleRetry() {
    setLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }

  function handleReported(updatedRoom: Room) {
    setRoom(updatedRoom);
    setReloadNonce((n) => n + 1);
  }

  if (loading) {
    return <RoomDetailsSkeleton />;
  }

  if (error || !room) {
    return (
      <div className="space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to all spaces
        </Link>
        <Card className="flex flex-col items-center justify-center p-10 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertCircleIcon className="h-5 w-5" />
          </div>
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            {error ?? "Room not found"}
          </h1>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            This space may have been removed or could not be fetched right now.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button variant="outline" onClick={handleRetry}>
              <RotateCcwIcon className="h-4 w-4" />
              Retry
            </Button>
            <Link
              href="/"
              className="inline-flex h-9.5 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              Return to dashboard
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to all spaces
        </Link>
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {room.name}
              </h1>
              <StatusBadge status={room.status} isStale={room.isStale} />
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Building2Icon className="h-4 w-4 text-slate-400" />
                {room.buildingName}
              </span>
              <span aria-hidden="true">&middot;</span>
              <span className="inline-flex items-center gap-1">
                <LayersIcon className="h-4 w-4 text-slate-400" />
                Floor {room.floor}
              </span>
            </p>
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            {room.isStale ? (
              <Badge variant="subtle">Unverified (stale &gt; 15 min)</Badge>
            ) : room.source === "student_report" ? (
              <Badge variant="info">Student-reported</Badge>
            ) : room.source === "official" ? (
              <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                <ShieldCheckIcon className="h-3.5 w-3.5" />
                Officially verified
              </Badge>
            ) : (
              <Badge variant="subtle">No reports yet</Badge>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <ClockIcon className="h-3.5 w-3.5 text-slate-400" />
              {formatRelativeTime(room.lastReportedAt)} ({formatTimestamp(room.lastReportedAt)})
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Room Type
            </p>
            <p className="mt-1 text-base font-semibold text-slate-900">
              {formatRoomType(room.roomType)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Maximum Capacity
            </p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-base font-semibold text-slate-900">
              <UsersIcon className="h-4 w-4 text-slate-500" />
              {room.capacity} seats
            </p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Last Stored Status
            </p>
            <p className="mt-1 text-base font-semibold capitalize text-slate-900">
              {room.rawStatus === "unavailable"
                ? "Temporarily unavailable"
                : room.rawStatus}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <h2 className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Available Facilities
          </h2>
          {room.facilities.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">No special facilities listed.</p>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {room.facilities.map((facility) => {
                const Icon = FACILITY_ICONS[facility];
                return (
                  <span
                    key={facility}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700"
                  >
                    <Icon className="h-4 w-4 text-blue-600" />
                    {formatFacility(facility)}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <ReportForm
            roomId={room.id}
            currentStatus={room.status}
            onReported={handleReported}
          />

          {/* TODO: NotifyForm (Amy) — render <NotifyForm roomId={room.id} /> here once feat/ai-integrations merges */}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Reports</CardTitle>
            <CardDescription>Latest availability updates submitted for this room.</CardDescription>
          </CardHeader>
          <CardContent>
            {reports.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                <p className="text-sm font-medium text-slate-700">No recent reports</p>
                <p className="mt-1 text-xs text-slate-500">
                  Be the first student to report whether this room is open.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {reports.map((report) => (
                  <li
                    key={report.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <StatusBadge status={report.reportedStatus} />
                    <span className="text-right text-xs text-slate-500">
                      {formatTimestamp(report.reportedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
