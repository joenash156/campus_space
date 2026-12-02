import "server-only";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

// Reuse a single small pool across hot reloads and warm serverless invocations.
const globalForDb = globalThis as unknown as { __campusPool?: mysql.Pool };

function createPool(): mysql.Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return mysql.createPool({
    uri: url,
    connectionLimit: 5,
    maxIdle: 5,
    idleTimeout: 60_000,
    enableKeepAlive: true,
    timezone: "Z",
    // Managed MySQL (PlanetScale, TiDB, Aiven) requires TLS: set DATABASE_SSL=true in production.
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  });
}

const pool = globalForDb.__campusPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForDb.__campusPool = pool;

export const db = drizzle(pool, { schema, mode: "default" });
export { schema };
