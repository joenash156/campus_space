import { fail, getClientIp, ok } from "@/lib/api-response";
import { listRooms } from "@/lib/queries/rooms";
import { rateLimit } from "@/lib/rate-limit";
import { recommend } from "@/lib/recommend/ai";
import { recommendBodySchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = recommendBodySchema.safeParse(body);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Describe the space you need.", 400);
  }

  const ip = getClientIp(request);
  if (!rateLimit(`ai:${ip}`, 10, 60_000)) {
    return fail("RATE_LIMITED", "Too many searches. Wait a minute and try again.", 429);
  }

  try {
    const rooms = await listRooms();
    return ok(await recommend(parsed.data.query, rooms));
  } catch (err) {
    console.error("POST /api/recommend", err);
    return fail("SERVER_ERROR", "Couldn't find recommendations right now.", 500);
  }
}
