import { z } from "zod";
import { fail, ok } from "@/lib/api-response";
import { getRoom } from "@/lib/queries/rooms";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/rooms/[id]">,
) {
  try {
    const { id } = await context.params;
    const parsed = z.string().trim().min(1).safeParse(id);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid room id", 400);
    const result = await getRoom(parsed.data);
    if (!result) return fail("NOT_FOUND", "Room not found", 404);
    return ok(result);
  } catch {
    return fail("SERVER_ERROR", "Something went wrong", 500);
  }
}
