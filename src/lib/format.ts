import type { AvailabilityStatus, Facility, Room, RoomType } from "@/types";

export const ROOM_TYPE_LABEL: Record<RoomType, string> = {
  study_room: "Study room",
  classroom: "Classroom",
  computer_lab: "Computer lab",
};

export const FACILITY_LABEL: Record<Facility, string> = {
  wifi: "Wi-Fi",
  computers: "Computers",
  air_conditioning: "Air conditioning",
  power_outlets: "Power outlets",
};

export const STATUS_LABEL: Record<AvailabilityStatus, string> = {
  available: "Free now",
  occupied: "In use",
  unavailable: "Closed for now",
  unknown: "Unverified",
};

/** Label for the report buttons: what the student is telling us. */
export const REPORT_LABEL: Record<Exclude<AvailabilityStatus, "unknown">, string> = {
  available: "It's free",
  occupied: "It's in use",
  unavailable: "It's closed",
};

export function floorLabel(floor: number): string {
  if (floor === 0) return "Ground floor";
  if (floor < 0) return `Basement ${Math.abs(floor)}`;
  return `Floor ${floor}`;
}

/** One line explaining where the status comes from and how old it is. */
export function statusProvenance(room: Room, ago: string): string {
  if (!room.lastReportedAt) return "No one has reported this room yet";
  if (room.isStale) return `Last report ${ago}, too old to trust`;
  return room.source === "official" ? `Confirmed by staff ${ago}` : `Reported by a student ${ago}`;
}
