"use client";
import { RotateCcw, SearchX, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/client-api";
import type { BuildingSummary, DashboardStats, Room, RoomFilters } from "@/types";
import { AssistantPanel } from "./assistant-panel";
import { CampusDirectory } from "./campus-directory";
import { Filters } from "./filters";
import { RoomCard, RoomCardSkeleton } from "./room-card";
import { Button } from "./ui/button";
import { useNow } from "./use-now";

interface Props {
  initialRooms: Room[] | null;
  initialStats: DashboardStats | null;
  initialBuildings: BuildingSummary[];
  initialError: string | null;
}

const REFRESH_MS = 60_000;

function hasFilters(f: RoomFilters) {
  return Boolean(f.q || f.buildingId || f.roomType || f.minCapacity || f.facilities?.length || f.status);
}

export function Dashboard({ initialRooms, initialStats, initialBuildings, initialError }: Props) {
  const now = useNow();
  const [filters, setFilters] = useState<RoomFilters>({});
  const [search, setSearch] = useState("");
  const [rooms, setRooms] = useState<Room[] | null>(initialRooms);
  const [stats, setStats] = useState(initialStats);
  const [buildings, setBuildings] = useState(initialBuildings);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const firstRun = useRef(true);
  const roomsRef = useRef<HTMLElement>(null);

  // Debounce free-text search into the filters.
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.q === (search.trim() || undefined) ? f : { ...f, q: search.trim() || undefined })), 250);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(
    async (f: RoomFilters, opts: { quiet?: boolean; signal?: AbortSignal } = {}) => {
      if (!opts.quiet) setLoading(true);
      try {
        const [r, s, b] = await Promise.all([api.rooms(f, opts.signal), api.stats(), api.buildings()]);
        setRooms(r);
        setStats(s);
        setBuildings(b);
        setError(null);
      } catch (err) {
        if (opts.signal?.aborted) return;
        if (!opts.quiet) setError(err instanceof ApiError ? err.message : "Couldn't load rooms.");
      } finally {
        if (!opts.signal?.aborted) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (firstRun.current && initialRooms) {
      firstRun.current = false;
      return;
    }
    firstRun.current = false;
    const ctrl = new AbortController();
    load(filters, { signal: ctrl.signal });
    return () => ctrl.abort();
  }, [filters, load, initialRooms]);

  // Quiet background refresh so statuses and freshness stay current.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") load(filters, { quiet: true });
    }, REFRESH_MS);
    return () => clearInterval(t);
  }, [filters, load]);

  function reset() {
    setSearch("");
    setFilters({});
  }

  function selectBuilding(id: string | undefined) {
    setFilters((f) => ({ ...f, buildingId: id }));
    roomsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const freeCount = rooms?.filter((r) => r.status === "available").length ?? 0;

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
      <section className="grid grid-cols-1 gap-8 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
        <div className="flex flex-col justify-center">
          <h1 className="max-w-[16ch] text-[40px] font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-[56px]">
            Find a free room before you walk there.
          </h1>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-ink-soft">
            Students report which rooms are free, in use or closed. Tell us what you need and we&apos;ll point you to a room
            that fits.
          </p>
          <div className="mt-7">
            <AssistantPanel />
          </div>
        </div>
        <CampusDirectory buildings={buildings} stats={stats} selectedId={filters.buildingId} onSelect={selectBuilding} />
      </section>

      <section ref={roomsRef} aria-labelledby="rooms-heading" className="scroll-mt-4 pb-16">
        <div className="sticky top-0 z-10 -mx-4 border-b border-line bg-paper/92 px-4 pb-4 pt-4 backdrop-blur-sm sm:-mx-6 sm:px-6">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 id="rooms-heading" className="text-2xl font-extrabold tracking-[-0.02em]">
              All spaces
            </h2>
            <p className="text-sm text-ink-soft" aria-live="polite">
              {rooms && !loading && (
                <>
                  <span className="tabular font-bold text-ink">{rooms.length}</span> {rooms.length === 1 ? "room" : "rooms"}
                  {rooms.length > 0 && (
                    <>
                      , <span className="tabular font-bold text-free">{freeCount}</span> free now
                    </>
                  )}
                </>
              )}
            </p>
          </div>
          <Filters filters={filters} search={search} onSearch={setSearch} onChange={setFilters} buildings={buildings} />
          {hasFilters(filters) && (
            <button
              type="button"
              onClick={reset}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-sign hover:text-sign-hover"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              Clear all filters
            </button>
          )}
        </div>

        <div className="pt-6">
          {error ? (
            <div className="mx-auto flex max-w-md flex-col items-center rounded-[var(--radius-placard)] border border-line bg-placard px-6 py-12 text-center">
              <TriangleAlert className="size-7 text-closed" aria-hidden />
              <h3 className="mt-3 text-lg font-extrabold">Room list didn&apos;t load</h3>
              <p className="mt-1 text-ink-soft">{error}</p>
              <Button className="mt-5" variant="secondary" onClick={() => load(filters)}>
                Try again
              </Button>
            </div>
          ) : loading || !rooms ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading rooms">
              {Array.from({ length: 6 }, (_, i) => (
                <RoomCardSkeleton key={i} />
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <div className="mx-auto flex max-w-md flex-col items-center rounded-[var(--radius-placard)] border border-dashed border-line-strong px-6 py-12 text-center">
              <SearchX className="size-7 text-ink-faint" aria-hidden />
              <h3 className="mt-3 text-lg font-extrabold">No rooms match these filters</h3>
              <p className="mt-1 text-ink-soft">Try a smaller group size, fewer facilities, or another building.</p>
              <Button className="mt-5" variant="secondary" onClick={reset}>
                Clear all filters
              </Button>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {rooms.map((room) => (
                <li key={room.id} className="flex">
                  <div className="flex-1 [&>a]:h-full">
                    <RoomCard room={room} now={now} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
