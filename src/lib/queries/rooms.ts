import "server-only";
import { and, asc, count, desc, eq, gte, like, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { availabilityReports, buildings, rooms } from "@/db/schema";
import { applyFreshness, FRESH_MS } from "@/lib/freshness";
import type {
  AvailabilityReport,
  Building,
  BuildingSummary,
  DashboardStats,
  ReportableStatus,
  Room,
  RoomFilters,
} from "@/types";

const roomSelect = {
  id: rooms.id,
  buildingId: rooms.buildingId,
  buildingName: buildings.name,
  name: rooms.name,
  roomType: rooms.roomType,
  floor: rooms.floor,
  capacity: rooms.capacity,
  facilities: rooms.facilities,
  rawStatus: rooms.availabilityStatus,
  source: rooms.statusSource,
  lastReportedAt: rooms.lastReportedAt,
};

type RoomRow = {
  id: string;
  buildingId: string;
  buildingName: string;
  name: string;
  roomType: Room["roomType"];
  floor: number;
  capacity: number;
  facilities: Room["facilities"] | string;
  rawStatus: Room["rawStatus"];
  source: Room["source"];
  lastReportedAt: Date | null;
};

function toRoom(row: RoomRow, now = new Date()): Room {
  const { status, isStale } = applyFreshness(row.rawStatus, row.lastReportedAt, now);
  const facilities = typeof row.facilities === "string" ? JSON.parse(row.facilities) : row.facilities;
  return {
    id: row.id,
    buildingId: row.buildingId,
    buildingName: row.buildingName,
    name: row.name,
    roomType: row.roomType,
    floor: row.floor,
    capacity: row.capacity,
    facilities: Array.isArray(facilities) ? facilities : [],
    status,
    rawStatus: row.rawStatus,
    isStale,
    source: row.source,
    lastReportedAt: row.lastReportedAt ? row.lastReportedAt.toISOString() : null,
  };
}

/** Status order for sorting: free rooms first, unknown next, busy last. */
const STATUS_RANK: Record<Room["status"], number> = { available: 0, unknown: 1, unavailable: 2, occupied: 3 };

export async function listRooms(filters: RoomFilters = {}): Promise<Room[]> {
  const where: SQL[] = [];
  if (filters.buildingId) where.push(eq(rooms.buildingId, filters.buildingId));
  if (filters.roomType) where.push(eq(rooms.roomType, filters.roomType));
  if (filters.minCapacity) where.push(gte(rooms.capacity, filters.minCapacity));
  if (filters.q) {
    const term = `%${filters.q.replace(/[%_\\]/g, "\\$&")}%`;
    const match = or(like(rooms.name, term), like(buildings.name, term));
    if (match) where.push(match);
  }

  const rows = await db
    .select(roomSelect)
    .from(rooms)
    .innerJoin(buildings, eq(rooms.buildingId, buildings.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(asc(buildings.name), asc(rooms.name));

  const now = new Date();
  // Facilities (JSON) and effective status (freshness rule) are filtered in memory:
  // the room set is small and status depends on the current time.
  return rows
    .map((r) => toRoom(r as RoomRow, now))
    .filter((r) => !filters.facilities?.length || filters.facilities.every((f) => r.facilities.includes(f)))
    .filter((r) => !filters.status || r.status === filters.status)
    .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]);
}

export async function getRoom(id: string): Promise<{ room: Room; reports: AvailabilityReport[] } | null> {
  const [row] = await db
    .select(roomSelect)
    .from(rooms)
    .innerJoin(buildings, eq(rooms.buildingId, buildings.id))
    .where(eq(rooms.id, id))
    .limit(1);
  if (!row) return null;

  const reports = await db
    .select({
      id: availabilityReports.id,
      roomId: availabilityReports.roomId,
      reportedStatus: availabilityReports.reportedStatus,
      reportedAt: availabilityReports.reportedAt,
    })
    .from(availabilityReports)
    .where(eq(availabilityReports.roomId, id))
    .orderBy(desc(availabilityReports.reportedAt))
    .limit(10);

  return {
    room: toRoom(row as RoomRow),
    reports: reports.map((r) => ({ ...r, reportedAt: r.reportedAt.toISOString() })),
  };
}

export async function listBuildings(): Promise<Building[]> {
  return db
    .select({
      id: buildings.id,
      name: buildings.name,
      description: buildings.description,
      location: buildings.location,
    })
    .from(buildings)
    .orderBy(asc(buildings.name));
}

/** Buildings with live counts, for the campus directory. */
export async function listBuildingSummaries(): Promise<BuildingSummary[]> {
  const [all, roomList] = await Promise.all([listBuildings(), listRooms()]);
  return all.map((b) => {
    const inBuilding = roomList.filter((r) => r.buildingId === b.id);
    return {
      ...b,
      totalRooms: inBuilding.length,
      availableRooms: inBuilding.filter((r) => r.status === "available").length,
    };
  });
}

export async function getStats(): Promise<DashboardStats> {
  const [roomList, [recent]] = await Promise.all([
    listRooms(),
    db
      .select({ n: count() })
      .from(availabilityReports)
      .where(gte(availabilityReports.reportedAt, new Date(Date.now() - FRESH_MS))),
  ]);
  return {
    total: roomList.length,
    available: roomList.filter((r) => r.status === "available").length,
    occupied: roomList.filter((r) => r.status === "occupied").length,
    recentlyReported: recent?.n ?? 0,
  };
}

export async function roomExists(id: string): Promise<boolean> {
  const [row] = await db.select({ id: rooms.id }).from(rooms).where(eq(rooms.id, id)).limit(1);
  return Boolean(row);
}

/** Returns true if this reporter already reported this room within `windowMs`. */
export async function isDuplicateReport(roomId: string, reporterHash: string, windowMs: number): Promise<boolean> {
  const [row] = await db
    .select({ id: availabilityReports.id })
    .from(availabilityReports)
    .where(
      and(
        eq(availabilityReports.roomId, roomId),
        eq(availabilityReports.reporterHash, reporterHash),
        gte(availabilityReports.reportedAt, new Date(Date.now() - windowMs)),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function createReport(roomId: string, status: ReportableStatus, reporterHash: string): Promise<void> {
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.insert(availabilityReports).values({ roomId, reportedStatus: status, reportedAt: now, reporterHash });
    await tx
      .update(rooms)
      .set({ availabilityStatus: status, statusSource: "student_report", lastReportedAt: now })
      .where(eq(rooms.id, roomId));
  });
}
