import { readFileSync } from "node:fs";

/**
 * TLS options for managed MySQL (Aiven, TiDB, PlanetScale).
 * - DATABASE_SSL=true turns TLS on with full certificate verification.
 * - Providers with a private CA (Aiven) also need the CA certificate, from either
 *   DATABASE_CA_CERT (PEM text; "\n" escapes allowed, handy for Vercel) or
 *   DATABASE_CA_CERT_PATH (path to ca.pem, handy locally).
 */
export function mysqlSsl(env: NodeJS.ProcessEnv = process.env): { ca?: string; rejectUnauthorized: true } | undefined {
  if (env.DATABASE_SSL !== "true") return undefined;
  let ca: string | undefined;
  if (env.DATABASE_CA_CERT) ca = env.DATABASE_CA_CERT.replace(/\\n/g, "\n");
  else if (env.DATABASE_CA_CERT_PATH) ca = readFileSync(env.DATABASE_CA_CERT_PATH, "utf8");
  return ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: true };
}
