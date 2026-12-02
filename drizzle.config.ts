import { defineConfig } from "drizzle-kit";
import { mysqlSsl } from "./src/db/ssl";

// Load .env / .env.local for CLI usage (Next.js loads them itself at runtime).
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    /* file not present */
  }
}

const url = new URL(process.env.DATABASE_URL!);
const ssl = mysqlSsl();

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "mysql",
  dbCredentials: ssl
    ? {
        host: url.hostname,
        port: Number(url.port || 3306),
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: url.pathname.replace(/^\//, ""),
        ssl,
      }
    : { url: url.toString() },
});
