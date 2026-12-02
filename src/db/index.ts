import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { campusSpacePool?: mysql.Pool };

export const pool = process.env.DATABASE_URL
  ? globalForDb.campusSpacePool ??
    (globalForDb.campusSpacePool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      connectionLimit: 10,
      enableKeepAlive: true,
    }))
  : null;

export const db = pool ? drizzle(pool, { schema, mode: "default" }) : null;
