import { z } from "zod";
import { createRoomSubscription } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";

const requestSchema = z.object({
  roomId: z.string().uuid(),
  email: z.string().trim().email().max(254),
  turnstileToken: z.string().min(1).max(2048),
});

function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Request body must be valid JSON." } }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(payload);
  if (!parsed.success) {
    return Response.json({ ok: false, error: { code: "VALIDATION_ERROR", message: "A valid room ID, email, and verification token are required." } }, { status: 400 });
  }

  const ip = clientIp(request);
  if (!await verifyTurnstile(parsed.data.turnstileToken, ip)) {
    return Response.json({ ok: false, error: { code: "TURNSTILE_FAILED", message: "Verification failed. Please try again." } }, { status: 403 });
  }
  if (!rateLimit(`subscriptions:${ip}`, 5, 60_000)) {
    return Response.json({ ok: false, error: { code: "RATE_LIMITED", message: "Too many requests. Please try again shortly." } }, { status: 429 });
  }

  const result = await createRoomSubscription(parsed.data.roomId, parsed.data.email);
  if (result === "duplicate") {
    return Response.json({ ok: false, error: { code: "DUPLICATE_SUBSCRIPTION", message: "This email is already subscribed for the room." } }, { status: 409 });
  }
  if (result === "not_found") {
    return Response.json({ ok: false, error: { code: "NOT_FOUND", message: "Room not found." } }, { status: 404 });
  }
  if (result === "unavailable") {
    return Response.json({ ok: false, error: { code: "SERVER_ERROR", message: "Could not save your subscription right now." } }, { status: 503 });
  }

  return Response.json({ ok: true, data: { id: result.slice("created:".length) } }, { status: 201 });
}
