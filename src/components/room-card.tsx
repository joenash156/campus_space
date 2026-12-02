import Link from "next/link";
import {
  formatFacility,
  formatRelativeTime,
  formatRoomType,
  type Facility,
  type Room,
} from "@/lib/client-api";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import { StatusBadge } from "./ui/status-badge";
import {
  ArrowRightIcon,
  Building2Icon,
  ClockIcon,
  LayersIcon,
  MonitorIcon,
  PlugZapIcon,
  ShieldCheckIcon,
  UsersIcon,
  WifiIcon,
  WindIcon,
} from "./ui/icons";

interface RoomCardProps {
  room: Room;
}

const FACILITY_ICONS: Record<Facility, React.ComponentType<{ className?: string }>> = {
  wifi: WifiIcon,
  computers: MonitorIcon,
  air_conditioning: WindIcon,
  power_outlets: PlugZapIcon,
};

export function RoomCard({ room }: RoomCardProps) {
  return (
    <Link
      href={`/rooms/${room.id}`}
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
    >
      <Card className="flex h-full flex-col justify-between p-5 transition-all duration-150 group-hover:border-blue-300 group-hover:shadow-md">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-slate-900 transition-colors group-hover:text-blue-700">
                {room.name}
              </h3>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                <Building2Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{room.buildingName}</span>
                <span aria-hidden="true">&middot;</span>
                <span className="inline-flex shrink-0 items-center gap-1">
                  <LayersIcon className="h-3 w-3 text-slate-400" />
                  Floor {room.floor}
                </span>
              </p>
            </div>
            <StatusBadge status={room.status} isStale={room.isStale} className="shrink-0" />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge variant="outline">{formatRoomType(room.roomType)}</Badge>
            <Badge variant="subtle">
              <UsersIcon className="h-3 w-3 text-slate-500" />
              {room.capacity} seats
            </Badge>
            {room.isStale ? (
              <Badge variant="subtle" className="text-slate-600">
                Unverified
              </Badge>
            ) : room.source === "student_report" ? (
              <Badge variant="info">Student-reported</Badge>
            ) : room.source === "official" ? (
              <Badge variant="outline" className="border-emerald-200 bg-emerald-50/70 text-emerald-700">
                <ShieldCheckIcon className="h-3 w-3" />
                Verified
              </Badge>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {room.facilities.map((facility) => {
              const Icon = FACILITY_ICONS[facility];
              return (
                <span
                  key={facility}
                  title={formatFacility(facility)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600"
                >
                  <Icon className="h-3 w-3 text-slate-500" />
                  <span>{formatFacility(facility)}</span>
                </span>
              );
            })}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <ClockIcon className="h-3.5 w-3.5 text-slate-400" />
            {formatRelativeTime(room.lastReportedAt)}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-blue-600 transition-transform group-hover:translate-x-0.5">
            View details
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </span>
        </div>
      </Card>
    </Link>
  );
}
