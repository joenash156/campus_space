import type {
  ApiResponse,
  AvailabilityReport,
  BuildingSummary,
  DashboardStats,
  Recommendation,
  ReportableStatus,
  Room,
  RoomFilters,
} from "@/types";

export class ApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
  ) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { "content-type": "application/json", ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiError("You seem to be offline. Check your connection and try again.", "NETWORK", 0);
  }
  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (!body) throw new ApiError("The server sent an unexpected response.", "SERVER_ERROR", res.status);
  if (!body.ok) throw new ApiError(body.error.message, body.error.code, res.status);
  return body.data;
}

export function filtersToQuery(f: RoomFilters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.buildingId) p.set("buildingId", f.buildingId);
  if (f.roomType) p.set("roomType", f.roomType);
  if (f.minCapacity) p.set("minCapacity", String(f.minCapacity));
  if (f.facilities?.length) p.set("facilities", f.facilities.join(","));
  if (f.status) p.set("status", f.status);
  return p.toString();
}

export const api = {
  rooms: (f: RoomFilters, signal?: AbortSignal) => request<Room[]>(`/api/rooms?${filtersToQuery(f)}`, { signal }),
  room: (id: string) => request<{ room: Room; reports: AvailabilityReport[] }>(`/api/rooms/${id}`),
  buildings: () => request<BuildingSummary[]>("/api/buildings"),
  stats: () => request<DashboardStats>("/api/stats"),
  report: (id: string, status: ReportableStatus, turnstileToken: string) =>
    request<{ room: Room }>(`/api/rooms/${id}/reports`, {
      method: "POST",
      body: JSON.stringify({ status, turnstileToken }),
    }),
  recommend: (query: string) =>
    request<{ recommendations: Recommendation[]; source: "ai" | "fallback" }>("/api/recommend", {
      method: "POST",
      body: JSON.stringify({ query }),
    }),
  subscribe: (roomId: string, email: string, turnstileToken: string) =>
    request<{ id: string }>("/api/subscriptions", {
      method: "POST",
      body: JSON.stringify({ roomId, email, turnstileToken }),
    }),
};
