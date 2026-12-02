import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { Resend } from "resend";
import { db } from "@/db";
import { notificationSubscriptions } from "@/db/schema";
import { getRoom } from "@/lib/queries/rooms";

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  return key ? new Resend(key) : null;
}

/** Returns the new subscription id, or "duplicate" if this email already waits on this room. */
export async function createSubscription(roomId: string, email: string): Promise<string | "duplicate"> {
  const [existing] = await db
    .select({ id: notificationSubscriptions.id })
    .from(notificationSubscriptions)
    .where(
      and(
        eq(notificationSubscriptions.roomId, roomId),
        eq(notificationSubscriptions.email, email),
        isNull(notificationSubscriptions.notifiedAt),
      ),
    )
    .limit(1);
  if (existing) return "duplicate";

  // A previous, already-notified subscription can be re-armed.
  await db
    .delete(notificationSubscriptions)
    .where(and(eq(notificationSubscriptions.roomId, roomId), eq(notificationSubscriptions.email, email)));

  const id = crypto.randomUUID();
  await db.insert(notificationSubscriptions).values({ id, roomId, email });
  return id;
}

/** Emails everyone waiting on a room that was just reported available. No-op without RESEND_API_KEY. */
export async function notifySubscribers(roomId: string): Promise<void> {
  const resend = getResend();
  const from = process.env.RESEND_FROM_EMAIL || "CampusSpace <onboarding@resend.dev>";

  const pending = await db
    .select({ id: notificationSubscriptions.id, email: notificationSubscriptions.email })
    .from(notificationSubscriptions)
    .where(and(eq(notificationSubscriptions.roomId, roomId), isNull(notificationSubscriptions.notifiedAt)));
  if (!pending.length || !resend) return;

  const result = await getRoom(roomId);
  if (!result) return;
  const { room } = result;

  for (const sub of pending) {
    const { error } = await resend.emails.send({
      from,
      to: sub.email,
      subject: `${room.name} is free now`,
      text: [
        `A student just reported ${room.name} (${room.buildingName}, floor ${room.floor}) as available.`,
        "",
        "Reports are from other students and can change quickly, so head over soon.",
        "",
        "You won't get more emails about this room unless you sign up again.",
      ].join("\n"),
    });
    if (!error) {
      await db
        .update(notificationSubscriptions)
        .set({ notifiedAt: new Date() })
        .where(eq(notificationSubscriptions.id, sub.id));
    }
  }
}
