"use client";

import {
  Monitor,
  PlugZap,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Wifi,
  Wind,
} from "lucide-react";
import type {
  AvailabilityStatus,
  Building,
  Facility,
  RoomFilters,
  RoomType,
} from "@/types";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Select } from "./ui/select";

interface FiltersProps {
  filters: RoomFilters;
  buildings: Building[];
  onChange: (next: RoomFilters) => void;
  onReset: () => void;
}

const FACILITY_OPTIONS: Array<{
  id: Facility;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "wifi", label: "Wi-Fi", icon: Wifi },
  { id: "computers", label: "Computers", icon: Monitor },
  { id: "air_conditioning", label: "Air Conditioning", icon: Wind },
  { id: "power_outlets", label: "Power Outlets", icon: PlugZap },
];

export function Filters({ filters, buildings, onChange, onReset }: FiltersProps) {
  const selectedFacilities = filters.facilities ?? [];

  const activeFilterCount =
    (filters.q?.trim() ? 1 : 0) +
    (filters.buildingId ? 1 : 0) +
    (filters.roomType ? 1 : 0) +
    (filters.minCapacity ? 1 : 0) +
    (filters.status ? 1 : 0) +
    selectedFacilities.length;

  function toggleFacility(facility: Facility) {
    const exists = selectedFacilities.includes(facility);
    const nextFacilities = exists
      ? selectedFacilities.filter((f) => f !== facility)
      : [...selectedFacilities, facility];
    onChange({ ...filters, facilities: nextFacilities });
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">Search &amp; Filter Spaces</h2>
            {activeFilterCount > 0 ? (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                {activeFilterCount} active
              </span>
            ) : null}
          </div>
          {activeFilterCount > 0 ? (
            <Button variant="ghost" size="sm" onClick={onReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </Button>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative sm:col-span-2 lg:col-span-2">
            <label htmlFor="room-search" className="sr-only">
              Search rooms or buildings
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="room-search"
              type="search"
              value={filters.q ?? ""}
              onChange={(e) => onChange({ ...filters, q: e.target.value })}
              placeholder="Search room name or building..."
              className="pl-9"
            />
          </div>

          <div>
            <label htmlFor="filter-building" className="sr-only">
              Building
            </label>
            <Select
              id="filter-building"
              value={filters.buildingId ?? ""}
              onChange={(e) => onChange({ ...filters, buildingId: e.target.value })}
            >
              <option value="">All buildings</option>
              {buildings.map((building) => (
                <option key={building.id} value={building.id}>
                  {building.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor="filter-type" className="sr-only">
              Room type
            </label>
            <Select
              id="filter-type"
              value={filters.roomType ?? ""}
              onChange={(e) =>
                onChange({
                  ...filters,
                  roomType: e.target.value ? (e.target.value as RoomType) : undefined,
                })
              }
            >
              <option value="">All room types</option>
              <option value="study_room">Study Room</option>
              <option value="classroom">Classroom</option>
              <option value="computer_lab">Computer Lab</option>
            </Select>
          </div>

          <div>
            <label htmlFor="filter-capacity" className="sr-only">
              Minimum capacity
            </label>
            <Input
              id="filter-capacity"
              type="number"
              min={1}
              max={500}
              inputMode="numeric"
              value={filters.minCapacity ?? ""}
              onChange={(e) => {
                const raw = e.target.value;
                onChange({
                  ...filters,
                  minCapacity: raw === "" ? undefined : Math.max(1, Number(raw)),
                });
              }}
              placeholder="Min seats"
            />
          </div>

          <div>
            <label htmlFor="filter-status" className="sr-only">
              Availability status
            </label>
            <Select
              id="filter-status"
              value={filters.status ?? ""}
              onChange={(e) =>
                onChange({
                  ...filters,
                  status: e.target.value ? (e.target.value as AvailabilityStatus) : undefined,
                })
              }
            >
              <option value="">All statuses</option>
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="unavailable">Temporarily unavailable</option>
              <option value="unknown">Unverified / stale</option>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="mr-1 text-xs font-medium text-slate-500">Facilities:</span>
          {FACILITY_OPTIONS.map((facility) => {
            const Icon = facility.icon;
            const checked = selectedFacilities.includes(facility.id);
            return (
              <label
                key={facility.id}
                className={`inline-flex cursor-pointer select-none items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  checked
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  onChange={() => toggleFacility(facility.id)}
                />
                <Icon className="h-3.5 w-3.5" />
                <span>{facility.label}</span>
              </label>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
