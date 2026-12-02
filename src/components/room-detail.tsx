"use client";
import { ArrowLeft, Building2, Layers, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FACILITY_LABEL, floorLabel, ROOM_TYPE_LABEL, STATUS_LABEL, statusProvenance } from "@/lib/format";
import { FRESH_MINUTES, timeAgo } from "@/lib/freshness";
import { FACILITIES, type AvailabilityReport, type Building, type Room } from "@/types";
import { FACILITY_ICON } from "./facility-icons";
import { NotifyForm } from "./notify-form";
import { ReportForm } from "./report-form";
import { DoorLight, StatusBadge, StatusDot } from "./status";
import { useNow } from "./use-now";

interface Props {
  initialRoom: Room;
  initialReports: AvailabilityReport[];
  building: Building | null;
}

const HEADLINE: Record<Room["status"], string> = {
  available: "Free right now",
  occupied: "In use right now",
  unavailable: "Closed for now",
  unknown: "Status unverified",
};

export function RoomDetail({ initialRoom, initialReports, building }: Props) {
  const now = useNow(15_000);
  const [room, setRoom] = useState(initialRoom);
  const [reports, setReports] = useState(initialReports);
  const [pulse, setPulse] = useState(0);

  function onReported(updated: Room) {
    setRoom(updated);
    setReports((r) =>
      [
        {
          id: `local-${Date.now()}`,
          roomId: updated.id,
          reportedStatus: updated.rawStatus as AvailabilityReport["reportedStatus"],
          reportedAt: updated.lastReportedAt ?? new Date().toISOString(),
        },
        ...r,
      ].slice(0, 10),
    );
    setPulse((p) => p + 1);
  }

  const ago = timeAgo(room.lastReportedAt, now);

  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-16 pt-6 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All spaces
      </Link>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
        <div className="flex flex-col gap-6">
          {/* The placard */}
          <section
            key={pulse}
            className={`flex gap-5 rounded-[var(--radius-placard)] border border-line-strong bg-placard p-5 sm:p-7 ${pulse ? "report-landed" : ""}`}
          >
            <DoorLight status={room.status} className="w-2 self-stretch" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-soft">{ROOM_TYPE_LABEL[room.roomType]}</p>
              <h1 className="mt-1 text-[34px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-[46px]">{room.name}</h1>
              <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
                <div className="flex items-center gap-2">
                  <dt>
                    <Building2 className="size-4 text-ink-faint" aria-hidden />
                    <span className="sr-only">Building</span>
                  </dt>
                  <dd>{room.buildingName}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt>
                    <Layers className="size-4 text-ink-faint" aria-hidden />
                    <span className="sr-only">Floor</span>
                  </dt>
                  <dd>{floorLabel(room.floor)}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt>
                    <Users className="size-4 text-ink-faint" aria-hidden />
                    <span className="sr-only">Capacity</span>
                  </dt>
                  <dd>
                    <span className="tabular font-bold">{room.capacity}</span> seats
                  </dd>
                </div>
              </dl>

              <div className="mt-6 border-t border-line pt-5" aria-live="polite">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-xl font-extrabold tracking-[-0.01em]">{HEADLINE[room.status]}</p>
                  <StatusBadge status={room.status} size="lg" />
                </div>
                <p className="mt-1.5 text-[15px] text-ink-soft" suppressHydrationWarning>
                  {statusProvenance(room, ago)}.
                  {room.isStale && room.lastReportedAt && (
                    <> It said {STATUS_LABEL[room.rawStatus].toLowerCase()}, but reports older than {FRESH_MINUTES} minutes aren&apos;t reliable.</>
                  )}
                </p>
                <p className="mt-3 inline-flex rounded-md bg-paper px-2.5 py-1 text-[13px] text-ink-soft">
                  {room.source === "official"
                    ? "Verified by building staff"
                    : "Student-reported, not verified by the university"}
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="report-heading" className="rounded-[var(--radius-placard)] border border-line bg-placard p-5 sm:p-6">
            <h2 id="report-heading" className="text-lg font-extrabold tracking-[-0.01em]">
              Are you at {room.name}?
            </h2>
            <p className="mb-4 mt-1 text-[15px] text-ink-soft">
              Tell other students what it&apos;s like right now. Your report counts for {FRESH_MINUTES} minutes.
            </p>
            <ReportForm roomId={room.id} onReported={onReported} />
          </section>

          <section aria-labelledby="notify-heading" className="rounded-[var(--radius-placard)] border border-line bg-placard p-5 sm:p-6">
            <h2 id="notify-heading" className="text-lg font-extrabold tracking-[-0.01em]">
              Get an email when it&apos;s free
            </h2>
            <p className="mb-4 mt-1 text-[15px] text-ink-soft">
              We&apos;ll send one email the next time a student reports this room as free.
            </p>
            <NotifyForm roomId={room.id} roomName={room.name} />
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <section aria-labelledby="facilities-heading" className="rounded-[var(--radius-placard)] border border-line bg-placard p-5 sm:p-6">
            <h2 id="facilities-heading" className="text-lg font-extrabold tracking-[-0.01em]">
              In this room
            </h2>
            <ul className="mt-3 grid grid-cols-2 gap-2">
              {FACILITIES.map((f) => {
                const Icon = FACILITY_ICON[f];
                const has = room.facilities.includes(f);
                return (
                  <li
                    key={f}
                    className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm ${
                      has ? "bg-paper font-semibold text-ink" : "text-ink-faint line-through decoration-ink-faint/50"
                    }`}
                  >
                    <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                    {FACILITY_LABEL[f]}
                    <span className="sr-only">{has ? "(available)" : "(not available)"}</span>
                  </li>
                );
              })}
            </ul>
            {building && (
              <div className="mt-5 border-t border-line pt-4 text-sm">
                <p className="font-bold">{building.name}</p>
                {building.location && <p className="text-ink-soft">{building.location}</p>}
                {building.description && <p className="mt-1.5 text-ink-soft">{building.description}</p>}
              </div>
            )}
          </section>

          <section aria-labelledby="history-heading" className="rounded-[var(--radius-placard)] border border-line bg-placard p-5 sm:p-6">
            <h2 id="history-heading" className="text-lg font-extrabold tracking-[-0.01em]">
              Recent reports
            </h2>
            {reports.length === 0 ? (
              <p className="mt-2 text-[15px] text-ink-soft">
                No one has reported this room yet. If you&apos;re there, be the first.
              </p>
            ) : (
              <ol className="relative mt-4 space-y-4 before:absolute before:bottom-1 before:left-[3px] before:top-1 before:w-px before:bg-line">
                {reports.map((r) => (
                  <li key={r.id} className="relative flex items-baseline justify-between gap-4 pl-6">
                    <StatusDot status={r.reportedStatus} className="absolute left-0 top-1.5 ring-4 ring-placard" />
                    <span className="font-semibold">{STATUS_LABEL[r.reportedStatus]}</span>
                    <time dateTime={r.reportedAt} className="tabular shrink-0 text-sm text-ink-faint" suppressHydrationWarning>
                      {timeAgo(r.reportedAt, now)}
                    </time>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
