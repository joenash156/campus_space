import "server-only";

import { createPool, type Pool, type RowDataPacket } from "mysql2/promise";
import type { AvailabilityStatus, CampusRoom, Facility } from "./types";

let pool: Pool | null | undefined;

export function getDatabasePool(): Pool | null {
  if (pool !== undefined) return pool;
  const url = process.env.DATABASE_URL;
  pool = url ? createPool({ uri: url, waitForConnections: true, connectionLimit: 5, maxIdle: 2 }) : null;
  return pool;
}

type RoomRow = RowDataPacket & {
  id: string;
  buildingId: string;
  buildingName: string;
  name: string;
  roomType: string;
  floor: number;
  capacity: number;
  facilities: unknown;
  rawStatus: string;
  lastReportedAt: Date | string | null;
};

const VALID_FACILITIES = new Set<Facility>(["wifi", "computers", "air_conditioning", "power_outlets"]);
const VALID_STATUSES = new Set<AvailabilityStatus>(["available", "occupied", "unavailable", "unknown"]);

function parseFacilities(value: unknown): Facility[] {
  let parsed = value;
  if (typeof parsed === "string") {
    try { parsed = JSON.parse(parsed) as unknown; } catch { return []; }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((facility): facility is Facility => typeof facility === "string" && VALID_FACILITIES.has(facility as Facility));
}

export async function listRoomsForRecommendations(): Promise<CampusRoom[] | null> {
  const database = getDatabasePool();
  if (!database) return null;

  const [rows] = await database.query<RoomRow[]>(`
    SELECT r.id, r.building_id AS buildingId, b.name AS buildingName,
      r.name, r.room_type AS roomType, r.floor, r.capacity,
      r.facilities, r.availability_status AS rawStatus,
      r.last_reported_at AS lastReportedAt
    FROM rooms r
    INNER JOIN buildings b ON b.id = r.building_id
  `);

  const now = Date.now();
  return rows.map((row) => {
    const lastReportedAt = row.lastReportedAt ? new Date(row.lastReportedAt).toISOString() : null;
    const rawStatus = VALID_STATUSES.has(row.rawStatus as AvailabilityStatus)
      ? row.rawStatus as AvailabilityStatus
      : "unknown";
    const isStale = !lastReportedAt || now - new Date(lastReportedAt).getTime() > 15 * 60_000;
    const roomType = row.roomType === "study_room" || row.roomType === "classroom" || row.roomType === "computer_lab"
      ? row.roomType
      : "study_room";
    return {
      id: String(row.id),
      buildingId: String(row.buildingId),
      buildingName: String(row.buildingName),
      name: String(row.name),
      roomType,
      floor: Number(row.floor),
      capacity: Number(row.capacity),
      facilities: parseFacilities(row.facilities),
      rawStatus,
      status: isStale ? "unknown" : rawStatus,
      isStale,
      source: lastReportedAt ? "student_report" : "none",
      lastReportedAt,
    } satisfies CampusRoom;
  });
}
