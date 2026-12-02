import { fail, ok } from "@/lib/api-response";
import { listBuildings } from "@/lib/queries/rooms";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return ok(await listBuildings());
  } catch {
    return fail("SERVER_ERROR", "Something went wrong", 500);
  }
}
