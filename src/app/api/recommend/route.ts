import { z } from "zod";
import { getRecommendations } from "@/lib/recommend/ai";
import { listRoomsForRecommendations } from "@/lib/recommend/room-source";
import { rateLimit } from "@/lib/rate-limit";

const requestSchema = z.object({ query: z.string().trim().min(3).max(500) });

function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";
}

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (!rateLimit(`ai:${ip}`, 10, 60_000)) {
    return Response.json({ ok: false, error: { code: "RATE_LIMITED", message: "Too many requests. Please try again shortly." } }, { status: 429 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Request body must be valid JSON." } }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(payload);
  if (!parsed.success) {
    return Response.json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Query must contain 3 to 500 characters." } }, { status: 400 });
  }

  try {
    const rooms = await listRoomsForRecommendations();
    if (!rooms) {
      return Response.json({ ok: false, error: { code: "SERVER_ERROR", message: "Room recommendations are temporarily unavailable." } }, { status: 503 });
    }
    const data = await getRecommendations(parsed.data.query, rooms);
    return Response.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false, error: { code: "SERVER_ERROR", message: "Room recommendations are temporarily unavailable." } }, { status: 500 });
  }
}
