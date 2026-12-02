"use client";
import { Search, X } from "lucide-react";
import { FACILITY_LABEL, ROOM_TYPE_LABEL, STATUS_LABEL } from "@/lib/format";
import { AVAILABILITY_STATUSES, FACILITIES, ROOM_TYPES, type BuildingSummary, type Facility, type RoomFilters } from "@/types";
import { FACILITY_ICON } from "./facility-icons";

const CAPACITY_OPTIONS = [2, 4, 6, 10, 20, 40];

const selectClass =
  "h-10 w-full appearance-none rounded-[var(--radius-control)] border border-line-strong bg-placard bg-[length:16px] bg-[right_10px_center] bg-no-repeat pl-3 pr-9 text-[15px] text-ink hover:border-ink-soft";
const chevron = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%234f5d57' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
};

interface Props {
  filters: RoomFilters;
  search: string;
  onSearch: (q: string) => void;
  onChange: (next: RoomFilters) => void;
  buildings: BuildingSummary[];
}

export function Filters({ filters, search, onSearch, onChange, buildings }: Props) {
  const set = (patch: Partial<RoomFilters>) => onChange({ ...filters, ...patch });
  const toggleFacility = (f: Facility) => {
    const current = filters.facilities ?? [];
    set({ facilities: current.includes(f) ? current.filter((x) => x !== f) : [...current, f] });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
        <label className="relative block sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Search rooms or buildings</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Room name or building, e.g. E204"
            className="h-10 w-full rounded-[var(--radius-control)] border border-line-strong bg-placard pl-9 pr-9 text-[15px] placeholder:text-ink-faint hover:border-ink-soft"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearch("")}
              className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-ink-faint hover:text-ink"
              aria-label="Clear search"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </label>

        <label className="block">
          <span className="sr-only">Building</span>
          <select
            value={filters.buildingId ?? ""}
            onChange={(e) => set({ buildingId: e.target.value || undefined })}
            className={selectClass}
            style={chevron}
          >
            <option value="">All buildings</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="sr-only">Minimum seats</span>
          <select
            value={filters.minCapacity ?? ""}
            onChange={(e) => set({ minCapacity: e.target.value ? Number(e.target.value) : undefined })}
            className={selectClass}
            style={chevron}
          >
            <option value="">Any group size</option>
            {CAPACITY_OPTIONS.map((n) => (
              <option key={n} value={n}>
                Seats {n} or more
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="sr-only">Status</span>
          <select
            value={filters.status ?? ""}
            onChange={(e) => set({ status: (e.target.value || undefined) as RoomFilters["status"] })}
            className={selectClass}
            style={chevron}
          >
            <option value="">Any status</option>
            {AVAILABILITY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Room type" className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-line/45 p-1 sm:flex sm:flex-wrap">
          {[undefined, ...ROOM_TYPES].map((t) => {
            const active = filters.roomType === t;
            return (
              <button
                key={t ?? "all"}
                type="button"
                aria-pressed={active}
                onClick={() => set({ roomType: t })}
                className={`h-8 rounded-md px-3 text-sm font-semibold transition-colors ${
                  active ? "bg-placard text-ink shadow-[0_1px_2px_rgb(23_33_29/0.12)]" : "text-ink-soft hover:text-ink"
                }`}
              >
                {t ? `${ROOM_TYPE_LABEL[t]}s` : "All rooms"}
              </button>
            );
          })}
        </div>

        <div role="group" aria-label="Facilities" className="flex flex-wrap gap-2">
          {FACILITIES.map((f) => {
            const Icon = FACILITY_ICON[f];
            const active = filters.facilities?.includes(f) ?? false;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={active}
                onClick={() => toggleFacility(f)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors ${
                  active
                    ? "border-sign bg-sign-tint text-sign"
                    : "border-line-strong bg-placard text-ink-soft hover:border-ink-soft hover:text-ink"
                }`}
              >
                <Icon className="size-3.5" strokeWidth={2} aria-hidden />
                {FACILITY_LABEL[f]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
