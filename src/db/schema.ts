import {
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";
import type { Facility } from "@/types";

const uuid = (name: string) => varchar(name, { length: 36 });
const id = () =>
  uuid("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const ROOM_TYPE = ["study_room", "classroom", "computer_lab"] as const;
const STATUS = ["available", "occupied", "unavailable", "unknown"] as const;
const REPORTABLE = ["available", "occupied", "unavailable"] as const;
const SOURCE = ["student_report", "official", "none"] as const;

export const buildings = mysqlTable("buildings", {
  id: id(),
  name: varchar("name", { length: 120 }).notNull().unique(),
  description: text("description"),
  location: varchar("location", { length: 160 }),
  createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
});

export const rooms = mysqlTable(
  "rooms",
  {
    id: id(),
    buildingId: uuid("building_id")
      .notNull()
      .references(() => buildings.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    roomType: mysqlEnum("room_type", ROOM_TYPE).notNull(),
    floor: int("floor").notNull(),
    capacity: int("capacity").notNull(),
    facilities: json("facilities").$type<Facility[]>().notNull(),
    availabilityStatus: mysqlEnum("availability_status", STATUS).notNull().default("unknown"),
    statusSource: mysqlEnum("status_source", SOURCE).notNull().default("none"),
    lastReportedAt: timestamp("last_reported_at", { fsp: 3 }),
    createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => [
    index("rooms_building_idx").on(t.buildingId),
    index("rooms_status_idx").on(t.availabilityStatus),
    index("rooms_type_idx").on(t.roomType),
    uniqueIndex("rooms_building_name_uq").on(t.buildingId, t.name),
  ],
);

export const availabilityReports = mysqlTable(
  "availability_reports",
  {
    id: id(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    reportedStatus: mysqlEnum("reported_status", REPORTABLE).notNull(),
    reportedAt: timestamp("reported_at", { fsp: 3 }).notNull().defaultNow(),
    reporterHash: varchar("reporter_hash", { length: 64 }),
  },
  (t) => [
    index("reports_room_time_idx").on(t.roomId, t.reportedAt),
    index("reports_time_idx").on(t.reportedAt),
  ],
);

export const notificationSubscriptions = mysqlTable(
  "notification_subscriptions",
  {
    id: id(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 254 }).notNull(),
    createdAt: timestamp("created_at", { fsp: 3 }).notNull().defaultNow(),
    notifiedAt: timestamp("notified_at", { fsp: 3 }),
  },
  (t) => [uniqueIndex("subs_room_email_uq").on(t.roomId, t.email)],
);
