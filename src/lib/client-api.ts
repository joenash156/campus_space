export type RoomType = "study_room" | "classroom" | "computer_lab";
export type AvailabilityStatus = "available" | "occupied" | "unavailable" | "unknown";
export type Facility = "wifi" | "computers" | "air_conditioning" | "power_outlets";

export interface Building {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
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
  status: AvailabilityStatus; // effective status AFTER the freshness rule (stale -> "unknown")
  rawStatus: AvailabilityStatus; // last stored status, before the freshness rule
  isStale: boolean; // true if lastReportedAt is null or older than 15 minutes
  source: "student_report" | "official" | "none";
  lastReportedAt: string | null; // ISO string
}

export interface AvailabilityReport {
  id: string;
  roomId: string;
  reportedStatus: Exclude<AvailabilityStatus, "unknown">;
  reportedAt: string; // ISO string
}

export interface DashboardStats {
  total: number;
  available: number;
  occupied: number;
  recentlyReported: number; // reports in the last 15 minutes
}

export interface Recommendation {
  room: Room;
  reason: string;
  score: number;
}

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string } };

export interface RoomFilters {
  q?: string;
  buildingId?: string;
  roomType?: RoomType | "";
  minCapacity?: number | "";
  facilities?: Facility[];
  status?: AvailabilityStatus | "";
}

export interface RoomDetailsPayload {
  room: Room;
  reports: AvailabilityReport[];
}

export const FRESH_MINUTES = 15;

export function applyFreshness(
  rawStatus: AvailabilityStatus,
  lastReportedAt: string | null
): { status: AvailabilityStatus; isStale: boolean } {
  if (!lastReportedAt || rawStatus === "unknown") {
    return { status: "unknown", isStale: true };
  }
  const reportedMs = Date.parse(lastReportedAt);
  if (Number.isNaN(reportedMs)) {
    return { status: "unknown", isStale: true };
  }
  const ageMs = Date.now() - reportedMs;
  const isStale = ageMs > FRESH_MINUTES * 60 * 1000;
  return {
    status: isStale ? "unknown" : rawStatus,
    isStale,
  };
}

// Local demo fallback used ONLY when backend API routes are not yet present on the server (non-JSON 404).
const DEMO_BUILDINGS: Building[] = [
  {
    id: "bld-library",
    name: "Main Library",
    description: "Central quiet study floors, collaborative pods, and group rooms.",
    location: "Central Quad",
  },
  {
    id: "bld-engineering",
    name: "Engineering Block",
    description: "Seminar rooms, project studios, and CAD computer laboratories.",
    location: "North Campus",
  },
  {
    id: "bld-science",
    name: "Science Complex",
    description: "Lecture halls, quiet reading corners, and research labs.",
    location: "East Wing",
  },
];

function minsAgoIso(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

const DEMO_ROOMS_SEED: Array<Omit<Room, "status" | "isStale">> = [
  {
    id: "rm-lib-101",
    buildingId: "bld-library",
    buildingName: "Main Library",
    name: "Quiet Pod 101",
    roomType: "study_room",
    floor: 1,
    capacity: 4,
    facilities: ["wifi", "air_conditioning", "power_outlets"],
    rawStatus: "available",
    source: "student_report",
    lastReportedAt: minsAgoIso(3),
  },
  {
    id: "rm-lib-204",
    buildingId: "bld-library",
    buildingName: "Main Library",
    name: "Group Study 204",
    roomType: "study_room",
    floor: 2,
    capacity: 8,
    facilities: ["wifi", "air_conditioning", "power_outlets"],
    rawStatus: "occupied",
    source: "student_report",
    lastReportedAt: minsAgoIso(6),
  },
  {
    id: "rm-lib-302",
    buildingId: "bld-library",
    buildingName: "Main Library",
    name: "Reading Room 302",
    roomType: "study_room",
    floor: 3,
    capacity: 12,
    facilities: ["wifi", "power_outlets"],
    rawStatus: "available",
    source: "official",
    lastReportedAt: minsAgoIso(11),
  },
  {
    id: "rm-eng-105",
    buildingId: "bld-engineering",
    buildingName: "Engineering Block",
    name: "CAD Lab 105",
    roomType: "computer_lab",
    floor: 1,
    capacity: 28,
    facilities: ["wifi", "computers", "air_conditioning", "power_outlets"],
    rawStatus: "available",
    source: "student_report",
    lastReportedAt: minsAgoIso(4),
  },
  {
    id: "rm-eng-210",
    buildingId: "bld-engineering",
    buildingName: "Engineering Block",
    name: "Seminar Room 210",
    roomType: "classroom",
    floor: 2,
    capacity: 24,
    facilities: ["wifi", "air_conditioning", "power_outlets"],
    rawStatus: "unavailable",
    source: "official",
    lastReportedAt: minsAgoIso(9),
  },
  {
    id: "rm-eng-308",
    buildingId: "bld-engineering",
    buildingName: "Engineering Block",
    name: "Systems Lab 308",
    roomType: "computer_lab",
    floor: 3,
    capacity: 20,
    facilities: ["wifi", "computers", "power_outlets"],
    rawStatus: "occupied",
    source: "student_report",
    lastReportedAt: minsAgoIso(2),
  },
  {
    id: "rm-sci-102",
    buildingId: "bld-science",
    buildingName: "Science Complex",
    name: "Lecture Room 102",
    roomType: "classroom",
    floor: 1,
    capacity: 40,
    facilities: ["wifi", "air_conditioning"],
    rawStatus: "available",
    source: "student_report",
    lastReportedAt: minsAgoIso(28), // stale -> unverified
  },
  {
    id: "rm-sci-205",
    buildingId: "bld-science",
    buildingName: "Science Complex",
    name: "Bioinformatics Lab 205",
    roomType: "computer_lab",
    floor: 2,
    capacity: 18,
    facilities: ["wifi", "computers", "air_conditioning", "power_outlets"],
    rawStatus: "unknown",
    source: "none",
    lastReportedAt: null,
  },
  {
    id: "rm-sci-301",
    buildingId: "bld-science",
    buildingName: "Science Complex",
    name: "Study Alcove 301",
    roomType: "study_room",
    floor: 3,
    capacity: 6,
    facilities: ["wifi", "power_outlets"],
    rawStatus: "available",
    source: "student_report",
    lastReportedAt: minsAgoIso(5),
  },
];

let demoRoomsState: Array<Omit<Room, "status" | "isStale">> = DEMO_ROOMS_SEED.map((r) => ({
  ...r,
  facilities: [...r.facilities],
}));

const demoReportsState: Record<string, AvailabilityReport[]> = {
  "rm-lib-101": [
    { id: "rep-1", roomId: "rm-lib-101", reportedStatus: "available", reportedAt: minsAgoIso(3) },
    { id: "rep-2", roomId: "rm-lib-101", reportedStatus: "occupied", reportedAt: minsAgoIso(45) },
  ],
  "rm-lib-204": [
    { id: "rep-3", roomId: "rm-lib-204", reportedStatus: "occupied", reportedAt: minsAgoIso(6) },
  ],
  "rm-eng-105": [
    { id: "rep-4", roomId: "rm-eng-105", reportedStatus: "available", reportedAt: minsAgoIso(4) },
  ],
};

function hydrateDemoRoom(raw: Omit<Room, "status" | "isStale">): Room {
  const freshness = applyFreshness(raw.rawStatus, raw.lastReportedAt);
  return {
    ...raw,
    status: freshness.status,
    isStale: freshness.isStale,
  };
}

export class ApiClientError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 500) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
  }
}

async function requestApi<T>(
  url: string,
  options?: RequestInit
): Promise<{ ok: true; data: T } | { ok: false; missingEndpoint: true }> {
  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      ...options,
      headers: {
        ...(options?.body ? { "Content-Type": "application/json" } : {}),
        ...(options?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError("NETWORK_ERROR", "Unable to reach CampusSpace servers. Please try again.");
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (response.status === 404 && !contentType.includes("application/json")) {
    return { ok: false, missingEndpoint: true };
  }

  let payload: ApiResponse<T>;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiClientError(
      "SERVER_ERROR",
      `Unexpected server response (${response.status}).`,
      response.status
    );
  }

  if (!response.ok || !payload.ok) {
    const code = !payload.ok ? payload.error.code : "SERVER_ERROR";
    const message = !payload.ok ? payload.error.message : "Request failed.";
    throw new ApiClientError(code, message, response.status);
  }

  return { ok: true, data: payload.data };
}

export async function fetchBuildings(): Promise<Building[]> {
  const res = await requestApi<Building[]>("/api/buildings");
  if (!res.ok) {
    return DEMO_BUILDINGS;
  }
  return res.data;
}

export async function fetchStats(): Promise<DashboardStats> {
  const res = await requestApi<DashboardStats>("/api/stats");
  if (!res.ok) {
    const rooms = demoRoomsState.map(hydrateDemoRoom);
    return {
      total: rooms.length,
      available: rooms.filter((r) => r.status === "available").length,
      occupied: rooms.filter((r) => r.status === "occupied").length,
      recentlyReported: rooms.filter((r) => !r.isStale).length,
    };
  }
  return res.data;
}

export async function fetchRooms(filters: RoomFilters = {}): Promise<Room[]> {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.buildingId) params.set("buildingId", filters.buildingId);
  if (filters.roomType) params.set("roomType", filters.roomType);
  if (filters.minCapacity && Number(filters.minCapacity) > 0) {
    params.set("minCapacity", String(filters.minCapacity));
  }
  if (filters.facilities && filters.facilities.length > 0) {
    params.set("facilities", filters.facilities.join(","));
  }
  if (filters.status) params.set("status", filters.status);

  const queryString = params.toString();
  const url = queryString ? `/api/rooms?${queryString}` : "/api/rooms";
  const res = await requestApi<Room[]>(url);

  if (!res.ok) {
    let rooms = demoRoomsState.map(hydrateDemoRoom);
    if (filters.q?.trim()) {
      const q = filters.q.trim().toLowerCase();
      rooms = rooms.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.buildingName.toLowerCase().includes(q)
      );
    }
    if (filters.buildingId) {
      rooms = rooms.filter((r) => r.buildingId === filters.buildingId);
    }
    if (filters.roomType) {
      rooms = rooms.filter((r) => r.roomType === filters.roomType);
    }
    if (filters.minCapacity && Number(filters.minCapacity) > 0) {
      rooms = rooms.filter((r) => r.capacity >= Number(filters.minCapacity));
    }
    if (filters.facilities && filters.facilities.length > 0) {
      rooms = rooms.filter((r) =>
        filters.facilities!.every((f) => r.facilities.includes(f))
      );
    }
    if (filters.status) {
      rooms = rooms.filter((r) => r.status === filters.status);
    }
    return rooms;
  }

  return res.data;
}

export async function fetchRoomDetails(id: string): Promise<RoomDetailsPayload> {
  const res = await requestApi<RoomDetailsPayload>(`/api/rooms/${encodeURIComponent(id)}`);
  if (!res.ok) {
    const found = demoRoomsState.find((r) => r.id === id);
    if (!found) {
      throw new ApiClientError("NOT_FOUND", "Room not found.", 404);
    }
    return {
      room: hydrateDemoRoom(found),
      reports: (demoReportsState[id] ?? []).slice(0, 10),
    };
  }
  return res.data;
}

export async function submitRoomReport(
  roomId: string,
  status: Exclude<AvailabilityStatus, "unknown">,
  turnstileToken = "dev"
): Promise<{ room: Room }> {
  const res = await requestApi<{ room: Room }>(
    `/api/rooms/${encodeURIComponent(roomId)}/reports`,
    {
      method: "POST",
      body: JSON.stringify({ status, turnstileToken }),
    }
  );

  if (!res.ok) {
    const idx = demoRoomsState.findIndex((r) => r.id === roomId);
    if (idx === -1) {
      throw new ApiClientError("NOT_FOUND", "Room not found.", 404);
    }
    const now = new Date().toISOString();
    demoRoomsState = demoRoomsState.map((r, i) =>
      i === idx
        ? {
            ...r,
            rawStatus: status,
            source: "student_report",
            lastReportedAt: now,
          }
        : r
    );
    const newReport: AvailabilityReport = {
      id: `rep-${Date.now()}`,
      roomId,
      reportedStatus: status,
      reportedAt: now,
    };
    demoReportsState[roomId] = [newReport, ...(demoReportsState[roomId] ?? [])].slice(0, 10);
    return { room: hydrateDemoRoom(demoRoomsState[idx]) };
  }

  return res.data;
}

export function formatRelativeTime(iso: string | null): string {
  if (!iso) return "Never reported";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "Unknown time";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Updated just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Updated ${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Updated ${diffHr} hr ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `Updated ${diffDays}d ago`;
}

export function formatRoomType(roomType: RoomType): string {
  switch (roomType) {
    case "study_room":
      return "Study Room";
    case "classroom":
      return "Classroom";
    case "computer_lab":
      return "Computer Lab";
  }
}

export function formatFacility(facility: Facility): string {
  switch (facility) {
    case "wifi":
      return "Wi-Fi";
    case "computers":
      return "Computers";
    case "air_conditioning":
      return "Air Conditioning";
    case "power_outlets":
      return "Power Outlets";
  }
}
