import { fail, getClientIp, ok } from "@/lib/api-response";
import { createSubscription } from "@/lib/email";
import { roomExists } from "@/lib/queries/rooms";
import { rateLimit } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";
import { subscriptionBodySchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = subscriptionBodySchema.safeParse(body);
  if (!parsed.success) return fail("VALIDATION_ERROR", "Enter a valid email address.", 400);

  const ip = getClientIp(request);
  if (!rateLimit(`subscribe:${ip}`, 5, 10 * 60_000)) {
    return fail("RATE_LIMITED", "Too many requests. Wait a few minutes and try again.", 429);
  }
  if (!(await verifyTurnstile(parsed.data.turnstileToken, ip))) {
    return fail("TURNSTILE_FAILED", "Verification failed. Complete the check and try again.", 403);
  }

  try {
    if (!(await roomExists(parsed.data.roomId))) return fail("NOT_FOUND", "Room not found.", 404);
    const result = await createSubscription(parsed.data.roomId, parsed.data.email.toLowerCase());
    if (result === "duplicate") {
      return fail("DUPLICATE_REPORT", "You're already on the list for this room.", 409);
    }
    return ok({ id: result }, { status: 201 });
  } catch (err) {
    console.error("POST /api/subscriptions", err);
    return fail("SERVER_ERROR", "Couldn't save your alert. Try again in a moment.", 500);
  }
}
