import { Users } from "lucide-react";
import Link from "next/link";
import { floorLabel, ROOM_TYPE_LABEL, statusProvenance } from "@/lib/format";
import { timeAgo } from "@/lib/freshness";
import type { Room } from "@/types";
import { FacilityIcons } from "./facility-icons";
import { DoorLight, StatusBadge } from "./status";

export function RoomCard({ room, now }: { room: Room; now: Date }) {
  return (
    <Link
      href={`/rooms/${room.id}`}
      className="group flex gap-4 rounded-[var(--radius-placard)] border border-line bg-placard p-4 pr-4 transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-[0_10px_28px_-16px_rgb(23_33_29/0.28)]"
    >
      <DoorLight status={room.status} className="w-1.5 self-stretch" />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-[19px] font-extrabold leading-tight tracking-[-0.01em] transition-colors group-hover:text-sign">
              {room.name}
            </h3>
            <p className="mt-0.5 truncate text-sm text-ink-soft">
              {room.buildingName}, {floorLabel(room.floor).toLowerCase()}
            </p>
          </div>
          <StatusBadge status={room.status} />
        </div>
        <p className="text-[13px] text-ink-faint" suppressHydrationWarning>
          {statusProvenance(room, timeAgo(room.lastReportedAt, now))}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-2.5">
          <div className="flex items-center gap-3 text-sm text-ink-soft">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <Users className="size-4 text-ink-soft" strokeWidth={1.75} aria-hidden />
              <span className="tabular">{room.capacity}</span>
              <span className="sr-only">seats</span>
            </span>
            <span>{ROOM_TYPE_LABEL[room.roomType]}</span>
          </div>
          <FacilityIcons facilities={room.facilities} />
        </div>
      </div>
    </Link>
  );
}

export function RoomCardSkeleton() {
  return (
    <div aria-hidden className="flex gap-4 rounded-[var(--radius-placard)] border border-line bg-placard p-4">
      <div className="w-1.5 self-stretch rounded-full bg-line" />
      <div className="flex flex-1 flex-col gap-3">
        <div className="flex justify-between gap-3">
          <div className="space-y-2">
            <div className="h-5 w-40 animate-pulse rounded bg-line/70" />
            <div className="h-4 w-28 animate-pulse rounded bg-line/50" />
          </div>
          <div className="h-6 w-20 animate-pulse rounded-full bg-line/60" />
        </div>
        <div className="h-3.5 w-48 animate-pulse rounded bg-line/50" />
        <div className="flex justify-between border-t border-line pt-3">
          <div className="h-5 w-32 animate-pulse rounded bg-line/50" />
          <div className="h-5 w-20 animate-pulse rounded bg-line/50" />
        </div>
      </div>
    </div>
  );
}
