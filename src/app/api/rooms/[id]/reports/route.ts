import { z } from "zod";
import { fail, getClientIp, ok } from "@/lib/api-response";
import { createReport } from "@/lib/queries/rooms";
import { REPORTABLE_STATUSES } from "@/types";
import { createHash } from "node:crypto";

const reportSchema = z.object({
  status: z.enum(REPORTABLE_STATUSES),
  turnstileToken: z.string().trim().min(1),
});

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

async function verifyTurnstile(_token: string, _ip: string): Promise<boolean> {
  return !process.env.TURNSTILE_SECRET_KEY;
}

function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count++;
  return true;
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/rooms/[id]/reports">,
) {
  try {
    const { id } = await context.params;
    const parsedBody = reportSchema.safeParse(await request.json());
    if (!parsedBody.success) {
      return fail("VALIDATION_ERROR", "Invalid report", 400);
    }
    const ip = getClientIp(request);
    if (!await verifyTurnstile(parsedBody.data.turnstileToken, ip)) {
      return fail("TURNSTILE_FAILED", "Turnstile verification failed", 403);
    }
    if (!rateLimit(`report:${ip}`, 5, 60_000)) {
      return fail("RATE_LIMITED", "Too many reports", 429);
    }
    const reporterHash = createHash("sha256").update(ip).digest("hex");
    const room = await createReport(id, parsedBody.data.status, reporterHash);
    if (!room) return fail("NOT_FOUND", "Room not found", 404);
    return ok({ room });
  } catch (error) {
    if (error instanceof Error && error.message === "DUPLICATE_REPORT") {
      return fail("DUPLICATE_REPORT", "Duplicate report submitted too recently", 409);
    }
    return fail("SERVER_ERROR", "Something went wrong", 500);
  }
}
