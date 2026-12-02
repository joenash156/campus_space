import { z } from "zod";
import { AVAILABILITY_STATUSES, FACILITIES, REPORTABLE_STATUSES, ROOM_TYPES } from "@/types";

export const uuidSchema = z.uuid();

export const roomFiltersSchema = z.object({
  q: z.string().trim().max(100).optional(),
  buildingId: z.uuid().optional(),
  roomType: z.enum(ROOM_TYPES).optional(),
  minCapacity: z.coerce.number().int().min(1).max(1000).optional(),
  facilities: z
    .string()
    .optional()
    .transform((v) => (v ? v.split(",").filter(Boolean) : undefined))
    .pipe(z.array(z.enum(FACILITIES)).optional()),
  status: z.enum(AVAILABILITY_STATUSES).optional(),
});

export const reportBodySchema = z.object({
  status: z.enum(REPORTABLE_STATUSES),
  turnstileToken: z.string().max(4096).default(""),
});

export const recommendBodySchema = z.object({
  query: z.string().trim().min(3, "Describe the space you need").max(500),
});

export const subscriptionBodySchema = z.object({
  roomId: z.uuid(),
  email: z.email().max(254),
  turnstileToken: z.string().max(4096).default(""),
});

/** Turns empty query-string values into undefined so optional fields validate. */
export function searchParamsToObject(params: URLSearchParams): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of params) if (v.trim() !== "") out[k] = v;
  return out;
}
