import { fail, ok } from "@/lib/api-response";
import { getStats } from "@/lib/queries/rooms";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return ok(await getStats());
  } catch {
    return fail("SERVER_ERROR", "Something went wrong", 500);
  }
}
