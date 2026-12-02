import type { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api-response";
import { listRooms } from "@/lib/queries/rooms";
import { roomFiltersSchema, searchParamsToObject } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const parsed = roomFiltersSchema.safeParse(searchParamsToObject(request.nextUrl.searchParams));
  if (!parsed.success) return fail("VALIDATION_ERROR", "Some filters are invalid.", 400);
  try {
    return ok(await listRooms(parsed.data));
  } catch (err) {
    console.error("GET /api/rooms", err);
    return fail("SERVER_ERROR", "Couldn't load rooms. Try again in a moment.", 500);
  }
}
