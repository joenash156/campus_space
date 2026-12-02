import { and, asc, desc, eq, gte, inArray, like, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { availabilityReports, buildings, rooms } from "@/db/schema";
import { applyFreshness, FRESH_MS } from "@/lib/freshness";
import type {
  AvailabilityReport,
  Building,
  DashboardStats,
  Facility,
  ReportableStatus,
  Room,
  RoomFilters,
  RoomType,
  AvailabilityStatus,
} from "@/types";

function requireDb() {
  if (!db) throw new Error("DATABASE_URL is not configured");
  return db;
}

function toRoom(row: typeof rooms.$inferSelect & { buildingName: string }): Room {
  const freshness = applyFreshness(row.availabilityStatus, row.lastReportedAt);
  return {
    id: row.id,
    buildingId: row.buildingId,
    buildingName: row.buildingName,
    name: row.name,
    roomType: row.roomType as RoomType,
    floor: row.floor,
    capacity: row.capacity,
    facilities: row.facilities as Facility[],
    status: freshness.status,
    rawStatus: row.availabilityStatus as AvailabilityStatus,
    isStale: freshness.isStale,
    source: row.statusSource,
    lastReportedAt: row.lastReportedAt?.toISOString() ?? null,
  };
}

export async function listBuildings(): Promise<Building[]> {
  const rows = await requireDb().select().from(buildings).orderBy(asc(buildings.name));
  return rows.map(({ id, name, description, location }) => ({ id, name, description, location }));
}

export async function listRooms(filters: RoomFilters = {}): Promise<Room[]> {
  const conditions = [];
  if (filters.q) conditions.push(or(like(rooms.name, `%${filters.q}%`), like(buildings.name, `%${filters.q}%`)));
  if (filters.buildingId) conditions.push(eq(rooms.buildingId, filters.buildingId));
  if (filters.roomType) conditions.push(eq(rooms.roomType, filters.roomType));
  if (filters.minCapacity) conditions.push(gte(rooms.capacity, filters.minCapacity));
  if (filters.facilities?.length) {
    for (const facility of filters.facilities) {
      conditions.push(sql`JSON_CONTAINS(${rooms.facilities}, ${JSON.stringify(facility)}, '$')`);
    }
  }

  const rows = await requireDb()
    .select({ room: rooms, buildingName: buildings.name })
    .from(rooms)
    .innerJoin(buildings, eq(rooms.buildingId, buildings.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(buildings.name), asc(rooms.name));

  const mapped = rows.map(({ room, buildingName }) => toRoom({ ...room, buildingName }));
  if (filters.status) return mapped.filter((room) => room.status === filters.status);
  return mapped;
}

export async function getRoom(id: string): Promise<{ room: Room; reports: AvailabilityReport[] } | null> {
  const row = await requireDb()
    .select({ room: rooms, buildingName: buildings.name })
    .from(rooms)
    .innerJoin(buildings, eq(rooms.buildingId, buildings.id))
    .where(eq(rooms.id, id))
    .limit(1);
  if (!row[0]) return null;

  const reportRows = await requireDb()
    .select()
    .from(availabilityReports)
    .where(eq(availabilityReports.roomId, id))
    .orderBy(desc(availabilityReports.reportedAt))
    .limit(10);
  return {
    room: toRoom({ ...row[0].room, buildingName: row[0].buildingName }),
    reports: reportRows.map((report) => ({
      id: report.id,
      roomId: report.roomId,
      reportedStatus: report.reportedStatus,
      reportedAt: report.reportedAt.toISOString(),
    })),
  };
}

export async function getStats(): Promise<DashboardStats> {
  const recentCutoff = new Date(Date.now() - FRESH_MS);
  const [totals, recent] = await Promise.all([
    requireDb().select({
      total: sql<number>`COUNT(*)`,
      available: sql<number>`SUM(CASE WHEN ${rooms.availabilityStatus} = 'available' THEN 1 ELSE 0 END)`,
      occupied: sql<number>`SUM(CASE WHEN ${rooms.availabilityStatus} = 'occupied' THEN 1 ELSE 0 END)`,
    }).from(rooms),
    requireDb().select({ count: sql<number>`COUNT(*)` })
      .from(availabilityReports)
      .where(gte(availabilityReports.reportedAt, recentCutoff)),
  ]);
  return {
    total: Number(totals[0]?.total ?? 0),
    available: Number(totals[0]?.available ?? 0),
    occupied: Number(totals[0]?.occupied ?? 0),
    recentlyReported: Number(recent[0]?.count ?? 0),
  };
}

export async function createReport(
  roomId: string,
  status: ReportableStatus,
  reporterHash: string,
): Promise<Room | null> {
  const database = requireDb();
  const existingRoom = await database.select().from(rooms).where(eq(rooms.id, roomId)).limit(1);
  if (!existingRoom[0]) return null;

  const cutoff = new Date(Date.now() - 2 * 60 * 1000);
  const duplicate = await database.select({ id: availabilityReports.id })
    .from(availabilityReports)
    .where(and(
      eq(availabilityReports.roomId, roomId),
      eq(availabilityReports.reporterHash, reporterHash),
      gte(availabilityReports.reportedAt, cutoff),
    ))
    .limit(1);
  if (duplicate[0]) throw new Error("DUPLICATE_REPORT");

  await database.transaction(async (tx) => {
    await tx.insert(availabilityReports).values({ roomId, reportedStatus: status, reporterHash });
    await tx.update(rooms).set({
      availabilityStatus: status,
      statusSource: "student_report",
      lastReportedAt: new Date(),
    }).where(eq(rooms.id, roomId));
  });

  const details = await getRoom(roomId);
  return details?.room ?? null;
}
