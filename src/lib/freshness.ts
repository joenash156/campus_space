import type { AvailabilityStatus } from "@/types";

/** Student reports are considered fresh for this many minutes. */
export const FRESH_MINUTES = 15;
export const FRESH_MS = FRESH_MINUTES * 60 * 1000;

export function isFresh(lastReportedAt: Date | string | null, now: Date = new Date()): boolean {
  if (!lastReportedAt) return false;
  const t = typeof lastReportedAt === "string" ? new Date(lastReportedAt) : lastReportedAt;
  return now.getTime() - t.getTime() <= FRESH_MS;
}

/**
 * Applies the freshness rule: a stale or missing report means we no longer
 * claim to know the status, so the effective status becomes "unknown".
 */
export function applyFreshness(
  rawStatus: AvailabilityStatus,
  lastReportedAt: Date | string | null,
  now: Date = new Date(),
): { status: AvailabilityStatus; isStale: boolean } {
  const fresh = isFresh(lastReportedAt, now);
  return { status: fresh ? rawStatus : "unknown", isStale: !fresh };
}

/** "just now", "4 min ago", "2 h ago", "3 d ago" */
export function timeAgo(iso: string | null, now: Date = new Date()): string {
  if (!iso) return "never";
  const diff = Math.max(0, now.getTime() - new Date(iso).getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.floor(h / 24)} d ago`;
}
