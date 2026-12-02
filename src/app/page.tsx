"use client";

import { useEffect, useState } from "react";
import { Filters } from "@/components/filters";
import { RoomCard } from "@/components/room-card";
import { StatsCards } from "@/components/stats-cards";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AlertCircleIcon,
  RotateCcwIcon,
  SearchIcon,
} from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ApiClientError,
  fetchBuildings,
  fetchRooms,
  fetchStats,
  type Building,
  type DashboardStats,
  type Room,
  type RoomFilters,
} from "@/lib/client-api";

const INITIAL_FILTERS: RoomFilters = {
  q: "",
  buildingId: "",
  roomType: "",
  minCapacity: "",
  facilities: [],
  status: "",
};

export default function DashboardPage() {
  const [filters, setFilters] = useState<RoomFilters>(INITIAL_FILTERS);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);

  const [initialLoading, setInitialLoading] = useState(true);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadHeader() {
      try {
        const [buildingsData, statsData] = await Promise.all([
          fetchBuildings(),
          fetchStats(),
        ]);
        if (!active) return;
        setBuildings(buildingsData);
        setStats(statsData);
      } catch (err) {
        if (!active) return;
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Failed to load campus overview.";
        setError(message);
      } finally {
        if (active) {
          setInitialLoading(false);
        }
      }
    }

    loadHeader();
    return () => {
      active = false;
    };
  }, [reloadNonce]);

  useEffect(() => {
    let active = true;

    const timer = setTimeout(async () => {
      setRoomsLoading(true);
      setError(null);
      try {
        const data = await fetchRooms(filters);
        if (active) {
          setRooms(data);
        }
      } catch (err) {
        if (active) {
          const message =
            err instanceof ApiClientError
              ? err.message
              : "Unable to load campus rooms right now.";
          setError(message);
        }
      } finally {
        if (active) {
          setRoomsLoading(false);
        }
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters, reloadNonce]);

  function handleReset() {
    setFilters(INITIAL_FILTERS);
  }

  function handleRetry() {
    setInitialLoading(true);
    setRoomsLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Campus Study Spaces
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Check real-time availability across campus buildings before you walk over.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden="true" />
            Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
            Unavailable
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-400" aria-hidden="true" />
            Unverified
          </span>
        </div>
      </div>

      <StatsCards stats={stats} loading={initialLoading} />

      {/* TODO: AssistantPanel (Amy) — render <AssistantPanel /> here once feat/ai-integrations merges */}

      <Filters
        filters={filters}
        buildings={buildings}
        onChange={setFilters}
        onReset={handleReset}
      />

      <section aria-label="Room results" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            {roomsLoading
              ? "Loading spaces..."
              : `${rooms.length} ${rooms.length === 1 ? "space" : "spaces"} found`}
          </h2>
        </div>

        {error ? (
          <Card className="flex flex-col items-center justify-center p-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertCircleIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              Could not load study spaces
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">{error}</p>
            <Button variant="outline" className="mt-4" onClick={handleRetry}>
              <RotateCcwIcon className="h-4 w-4" />
              Try again
            </Button>
          </Card>
        ) : roomsLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Card key={index} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-36" />
                    <Skeleton className="h-3.5 w-28" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
                <div className="mt-4 flex gap-2">
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
                <div className="mt-4 flex gap-1.5">
                  <Skeleton className="h-6 w-16" />
                  <Skeleton className="h-6 w-20" />
                  <Skeleton className="h-6 w-24" />
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-20" />
                </div>
              </Card>
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <Card className="flex flex-col items-center justify-center p-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <SearchIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              No rooms match your filters
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Try widening your capacity, clearing facility requirements, or switching buildings.
            </p>
            <Button variant="outline" className="mt-4" onClick={handleReset}>
              <RotateCcwIcon className="h-4 w-4" />
              Reset filters
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
