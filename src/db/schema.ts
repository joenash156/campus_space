import { sql } from "drizzle-orm";
import {
  mysqlTable,
  varchar,
  text,
  int,
  timestamp,
  mysqlEnum,
  json,
  index,
  unique,
} from "drizzle-orm/mysql-core";
import type { Facility } from "@/types";

export const buildings = mysqlTable("buildings", {
  id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  location: varchar("location", { length: 255 }),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const rooms = mysqlTable(
  "rooms",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    buildingId: varchar("building_id", { length: 36 }).notNull().references(() => buildings.id),
    name: varchar("name", { length: 255 }).notNull(),
    roomType: mysqlEnum("room_type", ["study_room", "classroom", "computer_lab"]).notNull(),
    floor: int("floor").notNull(),
    capacity: int("capacity").notNull(),
    facilities: json("facilities").$type<Facility[]>().notNull(),
    availabilityStatus: mysqlEnum("availability_status", ["available", "occupied", "unavailable", "unknown"])
      .notNull().default("unknown"),
    statusSource: mysqlEnum("status_source", ["student_report", "official", "none"])
      .notNull().default("none"),
    lastReportedAt: timestamp("last_reported_at"),
    createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: timestamp("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`).onUpdateNow(),
  },
  (table) => [
    index("rooms_building_id_idx").on(table.buildingId),
    index("rooms_availability_status_idx").on(table.availabilityStatus),
    index("rooms_room_type_idx").on(table.roomType),
  ],
);

export const availabilityReports = mysqlTable(
  "availability_reports",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    roomId: varchar("room_id", { length: 36 }).notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    reportedStatus: mysqlEnum("reported_status", ["available", "occupied", "unavailable"]).notNull(),
    reportedAt: timestamp("reported_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    reporterHash: varchar("reporter_hash", { length: 128 }).notNull(),
  },
  (table) => [index("reports_room_reported_at_idx").on(table.roomId, table.reportedAt)],
);

export const notificationSubscriptions = mysqlTable(
  "notification_subscriptions",
  {
    id: varchar("id", { length: 36 }).primaryKey().$defaultFn(() => crypto.randomUUID()),
    roomId: varchar("room_id", { length: 36 }).notNull().references(() => rooms.id),
    email: varchar("email", { length: 255 }).notNull(),
    createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    notifiedAt: timestamp("notified_at"),
  },
  (table) => [unique("notification_room_email_unique").on(table.roomId, table.email)],
);
