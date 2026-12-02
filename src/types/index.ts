// Shared contracts for CampusSpace. Owned by Joshua — see team/CONTRACTS.md.
// Do not change shapes without telling the whole team.

export type RoomType = "study_room" | "classroom" | "computer_lab";
export type AvailabilityStatus = "available" | "occupied" | "unavailable" | "unknown";
export type ReportableStatus = Exclude<AvailabilityStatus, "unknown">;
export type Facility = "wifi" | "computers" | "air_conditioning" | "power_outlets";
export type StatusSource = "student_report" | "official" | "none";

export const ROOM_TYPES = ["study_room", "classroom", "computer_lab"] as const;
export const AVAILABILITY_STATUSES = [
  "available",
  "occupied",
  "unavailable",
  "unknown",
] as const;
export const REPORTABLE_STATUSES = ["available", "occupied", "unavailable"] as const;
export const FACILITIES = ["wifi", "computers", "air_conditioning", "power_outlets"] as const;

export interface Building {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
}

export interface BuildingSummary extends Building {
  totalRooms: number;
  availableRooms: number;
}

export interface Room {
  id: string;
  buildingId: string;
  buildingName: string;
  name: string;
  roomType: RoomType;
  floor: number;
  capacity: number;
  facilities: Facility[];
  /** Effective status AFTER the freshness rule (stale → "unknown"). */
  status: AvailabilityStatus;
  /** Last stored status, before the freshness rule. */
  rawStatus: AvailabilityStatus;
  /** True if lastReportedAt is null or older than FRESH_MINUTES. */
  isStale: boolean;
  source: StatusSource;
  /** ISO string. */
  lastReportedAt: string | null;
}

export interface AvailabilityReport {
  id: string;
  roomId: string;
  reportedStatus: ReportableStatus;
  /** ISO string. */
  reportedAt: string;
}

export interface DashboardStats {
  total: number;
  available: number;
  occupied: number;
  /** Reports in the last FRESH_MINUTES. */
  recentlyReported: number;
}

export interface Recommendation {
  room: Room;
  reason: string;
  /** 0..100 */
  score: number;
}

export interface RoomFilters {
  q?: string;
  buildingId?: string;
  roomType?: RoomType;
  minCapacity?: number;
  facilities?: Facility[];
  status?: AvailabilityStatus;
}

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "TURNSTILE_FAILED"
  | "RATE_LIMITED"
  | "DUPLICATE_REPORT"
  | "SERVER_ERROR";

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ApiErrorCode; message: string } };
