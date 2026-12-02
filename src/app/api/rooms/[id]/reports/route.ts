import { createHash } from "node:crypto";
import { fail, getClientIp, ok } from "@/lib/api-response";
import { notifySubscribers } from "@/lib/email";
import { createReport, getRoom, isDuplicateReport, roomExists } from "@/lib/queries/rooms";
import { rateLimit } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";
import { reportBodySchema, uuidSchema } from "@/lib/validation";

const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return fail("NOT_FOUND", "Room not found.", 404);

  const body = await request.json().catch(() => null);
  const parsed = reportBodySchema.safeParse(body);
  if (!parsed.success) return fail("VALIDATION_ERROR", "Choose available, occupied or unavailable.", 400);

  const ip = getClientIp(request);
  if (!rateLimit(`report:${ip}`, 5, 60_000)) {
    return fail("RATE_LIMITED", "Too many reports. Wait a minute and try again.", 429);
  }
  if (!(await verifyTurnstile(parsed.data.turnstileToken, ip))) {
    return fail("TURNSTILE_FAILED", "Verification failed. Complete the check and try again.", 403);
  }

  try {
    if (!(await roomExists(id))) return fail("NOT_FOUND", "Room not found.", 404);

    const reporterHash = createHash("sha256")
      .update(`${ip}|${process.env.TURNSTILE_SECRET_KEY ?? "campusspace"}`)
      .digest("hex");
    if (await isDuplicateReport(id, reporterHash, DUPLICATE_WINDOW_MS)) {
      return fail("DUPLICATE_REPORT", "You reported this room in the last 2 minutes.", 409);
    }

    await createReport(id, parsed.data.status, reporterHash);
    if (parsed.data.status === "available") {
      notifySubscribers(id).catch((err) => console.error("notifySubscribers", err));
    }

    const result = await getRoom(id);
    return ok({ room: result!.room }, { status: 201 });
  } catch (err) {
    console.error("POST /api/rooms/[id]/reports", err);
    return fail("SERVER_ERROR", "Couldn't save your report. Try again in a moment.", 500);
  }
}
