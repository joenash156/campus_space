import { fail, ok } from "@/lib/api-response";
import { getRoom } from "@/lib/queries/rooms";
import { uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) return fail("NOT_FOUND", "Room not found.", 404);
  try {
    const result = await getRoom(id);
    if (!result) return fail("NOT_FOUND", "Room not found.", 404);
    return ok(result);
  } catch (err) {
    console.error("GET /api/rooms/[id]", err);
    return fail("SERVER_ERROR", "Couldn't load this room. Try again in a moment.", 500);
  }
}
