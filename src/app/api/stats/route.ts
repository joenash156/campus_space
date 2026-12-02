import { fail, ok } from "@/lib/api-response";
import { getStats } from "@/lib/queries/rooms";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return ok(await getStats());
  } catch (err) {
    console.error("GET /api/stats", err);
    return fail("SERVER_ERROR", "Couldn't load campus stats.", 500);
  }
}
