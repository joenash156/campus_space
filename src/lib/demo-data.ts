// SIMULATED demo data, used only until the MySQL-backed API is live.
// Do not ship UI that reads from this once /api/rooms works.
import { applyFreshness } from "@/lib/freshness";
import type { AvailabilityStatus, Building, Facility, Room, RoomType, StatusSource } from "@/types";

export const demoBuildings: Building[] = [
  {
    id: "b0000000-0000-4000-8000-000000000001",
    name: "Main Library",
    description: "Quiet study floors and group rooms",
    location: "Central Campus",
  },
  {
    id: "b0000000-0000-4000-8000-000000000002",
    name: "Engineering Block",
    description: "Labs and lecture rooms",
    location: "North Campus",
  },
  {
    id: "b0000000-0000-4000-8000-000000000003",
    name: "Business School",
    description: "Seminar rooms and computer suites",
    location: "East Campus",
  },
];

type Seed = [
  name: string,
  buildingIdx: number,
  type: RoomType,
  floor: number,
  capacity: number,
  facilities: Facility[],
  status: AvailabilityStatus,
  minutesAgo: number | null,
  source: StatusSource,
];

const seeds: Seed[] = [
  ["Study Room L1.02", 0, "study_room", 1, 6, ["wifi", "power_outlets"], "available", 3, "student_report"],
  ["Study Room L1.05", 0, "study_room", 1, 4, ["wifi", "power_outlets", "air_conditioning"], "occupied", 8, "student_report"],
  ["Silent Zone L2", 0, "study_room", 2, 40, ["wifi", "power_outlets", "air_conditioning"], "available", 12, "official"],
  ["Group Room L3.10", 0, "study_room", 3, 10, ["wifi"], "unavailable", 5, "student_report"],
  ["Lecture Room E101", 1, "classroom", 1, 80, ["wifi", "air_conditioning"], "occupied", 40, "student_report"],
  ["Computer Lab E204", 1, "computer_lab", 2, 30, ["wifi", "computers", "power_outlets", "air_conditioning"], "available", 2, "student_report"],
  ["Tutorial Room E210", 1, "classroom", 2, 20, ["wifi", "power_outlets"], "unknown", null, "none"],
  ["Design Studio E305", 1, "study_room", 3, 12, ["wifi", "power_outlets", "computers"], "available", 25, "student_report"],
  ["Seminar Room B1.01", 2, "classroom", 1, 25, ["wifi", "air_conditioning"], "available", 6, "student_report"],
  ["Trading Lab B2.03", 2, "computer_lab", 2, 24, ["wifi", "computers", "air_conditioning", "power_outlets"], "occupied", 1, "student_report"],
  ["Breakout Room B2.07", 2, "study_room", 2, 6, ["wifi", "power_outlets"], "available", 14, "student_report"],
  ["Case Room B3.01", 2, "classroom", 3, 50, ["wifi", "air_conditioning", "power_outlets"], "unknown", null, "none"],
];

const now = Date.now();

export const demoRooms: Room[] = seeds.map(
  ([name, bIdx, roomType, floor, capacity, facilities, rawStatus, minutesAgo, source], i) => {
    const building = demoBuildings[bIdx];
    const lastReportedAt = minutesAgo === null ? null : new Date(now - minutesAgo * 60000).toISOString();
    const { status, isStale } = applyFreshness(rawStatus, lastReportedAt);
    return {
      id: `c0000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
      buildingId: building.id,
      buildingName: building.name,
      name,
      roomType,
      floor,
      capacity,
      facilities,
      status,
      rawStatus,
      isStale,
      source,
      lastReportedAt,
    };
  },
);
