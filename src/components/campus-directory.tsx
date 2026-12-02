"use client";
import type { BuildingSummary, DashboardStats } from "@/types";

interface Props {
  buildings: BuildingSummary[];
  stats: DashboardStats | null;
  selectedId?: string;
  onSelect: (id: string | undefined) => void;
}

/** Lobby-style building directory with a free-room meter per building. */
export function CampusDirectory({ buildings, stats, selectedId, onSelect }: Props) {
  return (
    <section aria-labelledby="directory-heading" className="rounded-[var(--radius-placard)] bg-ink p-5 text-placard sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="directory-heading" className="text-lg font-extrabold tracking-[-0.01em]">
          Campus right now
        </h2>
        <span className="flex items-center gap-2 text-[13px] text-placard/65">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-free opacity-60 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-[#3ccf8e]" />
          </span>
          Live from student reports
        </span>
      </div>

      {stats && (
        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-b border-placard/15 pb-5 sm:grid-cols-4">
          {[
            { label: "Spaces listed", value: stats.total },
            { label: "Free now", value: stats.available, tone: "text-[#5fe0a6]" },
            { label: "In use", value: stats.occupied, tone: "text-[#ff8f86]" },
            { label: "Reports in 15 min", value: stats.recentlyReported },
          ].map((s) => (
            <div key={s.label}>
              <dt className="text-[13px] text-placard/65">{s.label}</dt>
              <dd className={`tabular text-[30px] font-extrabold leading-none tracking-[-0.02em] ${s.tone ?? ""}`}>{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <ul className="mt-2">
        {buildings.map((b) => {
          const active = selectedId === b.id;
          return (
            <li key={b.id}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(active ? undefined : b.id)}
                className={`group -mx-2 flex w-[calc(100%+1rem)] items-center gap-4 rounded-md px-2 py-2.5 text-left transition-colors ${
                  active ? "bg-placard/12" : "hover:bg-placard/7"
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{b.name}</span>
                  <span className="block truncate text-[13px] text-placard/55">{b.location}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="tabular text-sm">
                    <span className="font-extrabold text-[#5fe0a6]">{b.availableRooms}</span>
                    <span className="text-placard/55"> of {b.totalRooms} free</span>
                  </span>
                  <span className="flex gap-[3px]" aria-hidden>
                    {Array.from({ length: b.totalRooms }, (_, i) => (
                      <span
                        key={i}
                        className={`h-1.5 w-3 rounded-full ${i < b.availableRooms ? "bg-[#3ccf8e]" : "bg-placard/20"}`}
                      />
                    ))}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[13px] text-placard/55">Select a building to see only its rooms.</p>
    </section>
  );
}
