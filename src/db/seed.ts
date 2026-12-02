/* Idempotent seed: clears all tables, then inserts demo campus data.
 * Run: npm run db:push && npm run db:seed
 * Statuses are SIMULATED student reports with timestamps relative to "now". */
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import type { Facility, ReportableStatus, RoomType } from "../types";
import { availabilityReports, buildings, notificationSubscriptions, rooms } from "./schema";

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    /* not present */
  }
}

type RoomSeed = {
  name: string;
  type: RoomType;
  floor: number;
  capacity: number;
  facilities: Facility[];
  /** Simulated report history, minutes ago (newest first). Empty = never reported. */
  reports?: [ReportableStatus, number][];
  official?: boolean;
};

const W: Facility = "wifi";
const PC: Facility = "computers";
const AC: Facility = "air_conditioning";
const PW: Facility = "power_outlets";

const campus: { name: string; description: string; location: string; rooms: RoomSeed[] }[] = [
  {
    name: "Main Library",
    description: "Silent floors, bookable group rooms and late opening during exams.",
    location: "Central Campus, next to the Great Hall",
    rooms: [
      { name: "Group Room L1.02", type: "study_room", floor: 1, capacity: 6, facilities: [W, PW], reports: [["available", 3], ["occupied", 48]] },
      { name: "Group Room L1.05", type: "study_room", floor: 1, capacity: 4, facilities: [W, PW, AC], reports: [["occupied", 7], ["occupied", 35]] },
      { name: "Silent Reading Hall", type: "study_room", floor: 2, capacity: 120, facilities: [W, PW, AC], reports: [["available", 11]], official: true },
      { name: "Group Room L3.10", type: "study_room", floor: 3, capacity: 10, facilities: [W], reports: [["unavailable", 5]] },
      { name: "Research Commons", type: "computer_lab", floor: 3, capacity: 36, facilities: [W, PC, PW, AC], reports: [["available", 2], ["available", 20]] },
      { name: "Carrel Room L4.01", type: "study_room", floor: 4, capacity: 2, facilities: [W, PW], reports: [["available", 90]] },
    ],
  },
  {
    name: "Engineering Block",
    description: "Lecture theatres, tutorial rooms and the main CAD labs.",
    location: "North Campus, Faculty Road",
    rooms: [
      { name: "Lecture Theatre E101", type: "classroom", floor: 1, capacity: 180, facilities: [W, AC], reports: [["occupied", 4]] },
      { name: "Computer Lab E204", type: "computer_lab", floor: 2, capacity: 40, facilities: [W, PC, PW, AC], reports: [["available", 1], ["occupied", 30]] },
      { name: "Tutorial Room E210", type: "classroom", floor: 2, capacity: 24, facilities: [W, PW] },
      { name: "Design Studio E305", type: "study_room", floor: 3, capacity: 12, facilities: [W, PW, PC], reports: [["available", 9]] },
      { name: "CAD Lab E310", type: "computer_lab", floor: 3, capacity: 30, facilities: [W, PC, AC], reports: [["occupied", 13]] },
    ],
  },
  {
    name: "Science Complex",
    description: "Teaching labs and quiet study pods between the Physics and Chemistry wings.",
    location: "West Campus, Science Avenue",
    rooms: [
      { name: "Study Pod S0.12", type: "study_room", floor: 0, capacity: 4, facilities: [W, PW], reports: [["available", 6]] },
      { name: "Study Pod S0.14", type: "study_room", floor: 0, capacity: 4, facilities: [W, PW], reports: [["occupied", 2]] },
      { name: "Seminar Room S1.20", type: "classroom", floor: 1, capacity: 35, facilities: [W, AC, PW], reports: [["available", 14]] },
      { name: "Data Lab S2.08", type: "computer_lab", floor: 2, capacity: 28, facilities: [W, PC, PW, AC], reports: [["unavailable", 22]] },
      { name: "Lecture Hall S1.01", type: "classroom", floor: 1, capacity: 150, facilities: [W, AC] },
    ],
  },
  {
    name: "Business School",
    description: "Case rooms, breakout spaces and the trading lab.",
    location: "East Campus, Commerce Way",
    rooms: [
      { name: "Seminar Room B1.01", type: "classroom", floor: 1, capacity: 25, facilities: [W, AC], reports: [["available", 8]] },
      { name: "Trading Lab B2.03", type: "computer_lab", floor: 2, capacity: 24, facilities: [W, PC, AC, PW], reports: [["occupied", 1]] },
      { name: "Breakout Room B2.07", type: "study_room", floor: 2, capacity: 6, facilities: [W, PW], reports: [["available", 4], ["occupied", 25]] },
      { name: "Breakout Room B2.08", type: "study_room", floor: 2, capacity: 8, facilities: [W, PW, AC], reports: [["occupied", 10]] },
      { name: "Case Room B3.01", type: "classroom", floor: 3, capacity: 60, facilities: [W, AC, PW] },
    ],
  },
  {
    name: "Student Learning Centre",
    description: "Open-plan study floors with long opening hours.",
    location: "Central Campus, beside the Student Union",
    rooms: [
      { name: "Open Study Floor G", type: "study_room", floor: 0, capacity: 80, facilities: [W, PW], reports: [["available", 5]] },
      { name: "Quiet Room 1.04", type: "study_room", floor: 1, capacity: 8, facilities: [W, PW, AC], reports: [["available", 12]] },
      { name: "Quiet Room 1.06", type: "study_room", floor: 1, capacity: 6, facilities: [W, PW, AC], reports: [["occupied", 6]] },
      { name: "IT Suite 2.01", type: "computer_lab", floor: 2, capacity: 50, facilities: [W, PC, PW, AC], reports: [["available", 3]] },
      { name: "Workshop Room 2.10", type: "classroom", floor: 2, capacity: 30, facilities: [W, PW], reports: [["unavailable", 40]] },
    ],
  },
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const conn = await mysql.createConnection({
    uri: url,
    timezone: "Z",
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  });
  const db = drizzle(conn);
  const now = Date.now();
  const ago = (min: number) => new Date(now - min * 60_000);

  await db.delete(notificationSubscriptions);
  await db.delete(availabilityReports);
  await db.delete(rooms);
  await db.delete(buildings);

  let roomCount = 0;
  let reportCount = 0;
  for (const b of campus) {
    const buildingId = crypto.randomUUID();
    await db.insert(buildings).values({ id: buildingId, name: b.name, description: b.description, location: b.location });
    for (const r of b.rooms) {
      const roomId = crypto.randomUUID();
      const latest = r.reports?.[0];
      await db.insert(rooms).values({
        id: roomId,
        buildingId,
        name: r.name,
        roomType: r.type,
        floor: r.floor,
        capacity: r.capacity,
        facilities: r.facilities,
        availabilityStatus: latest ? latest[0] : "unknown",
        statusSource: latest ? (r.official ? "official" : "student_report") : "none",
        lastReportedAt: latest ? ago(latest[1]) : null,
      });
      roomCount++;
      if (r.reports?.length) {
        await db.insert(availabilityReports).values(
          r.reports.map(([status, min]) => ({
            roomId,
            reportedStatus: status,
            reportedAt: ago(min),
            reporterHash: "seed",
          })),
        );
        reportCount += r.reports.length;
      }
    }
  }

  console.log(`Seeded ${campus.length} buildings, ${roomCount} rooms, ${reportCount} reports.`);
  await conn.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
