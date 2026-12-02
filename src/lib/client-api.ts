import { demoBuildings, demoRooms } from "@/lib/demo-data";
import { applyFreshness } from "@/lib/freshness";
import type {
  ApiResponse,
  AvailabilityReport,
  Building,
  DashboardStats,
  Facility,
  ReportableStatus,
  Room,
  RoomFilters,
  RoomType,
} from "@/types";

export interface RoomDetailsPayload {
  room: Room;
  reports: AvailabilityReport[];
}

// Local state seeded from Joshua's demoData for when backend API routes are not yet present (non-JSON 404).
let demoRoomsState: Room[] = demoRooms.map((r) => ({ ...r, facilities: [...r.facilities] }));
const demoReportsState: Record<string, AvailabilityReport[]> = {};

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
    return demoBuildings;
  }
  return res.data;
}

export async function fetchStats(): Promise<DashboardStats> {
  const res = await requestApi<DashboardStats>("/api/stats");
  if (!res.ok) {
    return {
      total: demoRoomsState.length,
      available: demoRoomsState.filter((r) => r.status === "available").length,
      occupied: demoRoomsState.filter((r) => r.status === "occupied").length,
      recentlyReported: demoRoomsState.filter((r) => !r.isStale).length,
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
    let rooms = demoRoomsState;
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
      room: found,
      reports: (demoReportsState[id] ?? []).slice(0, 10),
    };
  }
  return res.data;
}

export async function submitRoomReport(
  roomId: string,
  status: ReportableStatus,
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
    const freshness = applyFreshness(status, now);
    const updated: Room = {
      ...demoRoomsState[idx],
      rawStatus: status,
      status: freshness.status,
      isStale: freshness.isStale,
      source: "student_report",
      lastReportedAt: now,
    };
    demoRoomsState = demoRoomsState.map((r, i) => (i === idx ? updated : r));
    const newReport: AvailabilityReport = {
      id: `rep-${Date.now()}`,
      roomId,
      reportedStatus: status,
      reportedAt: now,
    };
    demoReportsState[roomId] = [newReport, ...(demoReportsState[roomId] ?? [])].slice(0, 10);
    return { room: updated };
  }

  return res.data;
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
