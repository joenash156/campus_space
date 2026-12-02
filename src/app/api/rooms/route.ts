import { z } from "zod";
import { fail, ok } from "@/lib/api-response";
import { listRooms } from "@/lib/queries/rooms";
import { FACILITIES, ROOM_TYPES, AVAILABILITY_STATUSES } from "@/types";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  q: z.string().trim().optional(),
  buildingId: z.string().trim().optional(),
  roomType: z.enum(ROOM_TYPES).optional(),
  minCapacity: z.coerce.number().int().nonnegative().optional(),
  facilities: z.string().optional(),
  status: z.enum(AVAILABILITY_STATUSES).optional(),
});

export async function GET(request: Request) {
  try {
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const parsed = querySchema.safeParse(params);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid room filters", 400);
    }
    const facilities = parsed.data.facilities
      ?.split(",")
      .map((value) => value.trim())
      .filter((value): value is typeof FACILITIES[number] =>
        FACILITIES.some((facility) => facility === value));
    return ok(await listRooms({
      ...parsed.data,
      facilities: facilities?.length ? facilities : undefined,
    }));
  } catch {
    return fail("SERVER_ERROR", "Something went wrong", 500);
  }
}
