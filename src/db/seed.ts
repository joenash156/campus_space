import { sql } from "drizzle-orm";
import { db } from "./index";
import { availabilityReports, buildings, notificationSubscriptions, rooms } from "./schema";
import type { Facility, RoomType } from "@/types";

if (!db) throw new Error("DATABASE_URL is required to seed the database");

const buildingSeeds = [
  ["Main Library", "Central library with quiet floors and group rooms", "North Campus"],
  ["Engineering Block", "Labs and study spaces for engineering students", "West Campus"],
  ["Science Complex", "Lecture halls and computer-equipped rooms", "East Campus"],
  ["Business School", "Classrooms and collaborative study areas", "South Campus"],
] as const;

const roomNames = ["Study A", "Study B", "Classroom 101", "Computer Lab 1", "Seminar 204", "Quiet Room"];
const roomTypes: RoomType[] = ["study_room", "study_room", "classroom", "computer_lab", "classroom", "study_room"];
const facilities: Facility[][] = [
  ["wifi", "power_outlets"],
  ["wifi", "air_conditioning", "power_outlets"],
  ["wifi", "air_conditioning"],
  ["wifi", "computers", "power_outlets"],
  ["wifi", "air_conditioning", "power_outlets"],
  ["wifi", "power_outlets", "air_conditioning"],
];

await db.transaction(async (tx) => {
  await tx.delete(notificationSubscriptions);
  await tx.delete(availabilityReports);
  await tx.delete(rooms);
  await tx.delete(buildings);

  for (const [index, [name, description, location]] of buildingSeeds.entries()) {
    const [building] = await tx.insert(buildings).values({ name, description, location }).$returningId();
    for (let offset = 0; offset < 6; offset++) {
      const [room] = await tx.insert(rooms).values({
        buildingId: building.id,
        name: `${name} ${roomNames[offset]}`,
        roomType: roomTypes[offset],
        floor: (offset % 4) + 1,
        capacity: 4 + offset * 6 + index * 2,
        facilities: facilities[offset],
        availabilityStatus: offset % 5 === 0 ? "available" : offset % 5 === 2 ? "occupied" : "unknown",
        statusSource: offset % 5 === 0 || offset % 5 === 2 ? "student_report" : "none",
        lastReportedAt: offset % 5 === 0
          ? new Date(Date.now() - 5 * 60 * 1000)
          : offset % 5 === 2
            ? new Date(Date.now() - 30 * 60 * 1000)
            : null,
      }).$returningId();
      if (offset % 5 === 0 || offset % 5 === 2) {
        await tx.insert(availabilityReports).values({
          roomId: room.id,
          reportedStatus: offset % 5 === 0 ? "available" : "occupied",
          reporterHash: `seed-${building.id}-${room.id}`,
          reportedAt: offset % 5 === 0
            ? new Date(Date.now() - 5 * 60 * 1000)
            : new Date(Date.now() - 30 * 60 * 1000),
        });
      }
    }
  }
});

console.log("Seeded 4 buildings and 24 rooms.");
