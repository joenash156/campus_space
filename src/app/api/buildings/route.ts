import { fail, ok } from "@/lib/api-response";
import { listBuildingSummaries } from "@/lib/queries/rooms";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return ok(await listBuildingSummaries());
  } catch (err) {
    console.error("GET /api/buildings", err);
    return fail("SERVER_ERROR", "Couldn't load buildings. Try again in a moment.", 500);
  }
}
