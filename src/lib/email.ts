import "server-only";

import { Resend } from "resend";
import type { RowDataPacket } from "mysql2/promise";
import { getDatabasePool } from "@/lib/recommend/room-source";

type EmailRoom = Pick<import("@/lib/recommend/types").CampusRoom, "name" | "buildingName" | "floor" | "capacity">;

let resend: Resend | null | undefined;
function getResend(): Resend | null {
  if (resend !== undefined) return resend;
  const key = process.env.RESEND_API_KEY;
  resend = key ? new Resend(key) : null;
  return resend;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? char);
}

export async function sendRoomAvailableEmail(to: string, room: EmailRoom): Promise<boolean> {
  const client = getResend();
  const from = process.env.RESEND_FROM_EMAIL;
  if (!client || !from) return false;

  const safeName = escapeHtml(room.name);
  const safeBuilding = escapeHtml(room.buildingName);
  const { error } = await client.emails.send({
    from,
    to,
    subject: `${room.name} is available`,
    text: `${room.name} in ${room.buildingName}, floor ${room.floor}, is now reported available. Capacity: ${room.capacity}.`,
    html: `<p><strong>${safeName}</strong> in ${safeBuilding}, floor ${room.floor}, is now reported available.</p><p>Capacity: ${room.capacity}.</p><p>Availability is based on a recent campus report.</p>`,
  });
  return !error;
}

export async function createRoomSubscription(roomId: string, email: string): Promise<`created:${string}` | "duplicate" | "not_found" | "unavailable"> {
  const database = getDatabasePool();
  if (!database) return "unavailable";

  try {
    const [rooms] = await database.execute("SELECT id FROM rooms WHERE id = ? LIMIT 1", [roomId]);
    if (!Array.isArray(rooms) || rooms.length === 0) return "not_found";
    const [existing] = await database.execute(
      "SELECT id FROM notification_subscriptions WHERE room_id = ? AND LOWER(email) = LOWER(?) LIMIT 1",
      [roomId, email],
    );
    if (Array.isArray(existing) && existing.length > 0) return "duplicate";
    const id = crypto.randomUUID();
    await database.execute(
      "INSERT INTO notification_subscriptions (id, room_id, email, created_at, notified_at) VALUES (?, ?, ?, NOW(), NULL)",
      [id, roomId, email],
    );
    return `created:${id}`;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "ER_DUP_ENTRY") return "duplicate";
    return "unavailable";
  }
}

export async function notifySubscribers(roomId: string): Promise<void> {
  const database = getDatabasePool();
  if (!database || !getResend() || !process.env.RESEND_FROM_EMAIL) return;

  type SubscriberRow = RowDataPacket & { id: string; email: string; name: string; buildingName: string; floor: number; capacity: number };
  const [rows] = await database.execute<SubscriberRow[]>(
    `SELECT s.id, s.email, r.name, b.name AS buildingName, r.floor, r.capacity
     FROM notification_subscriptions s
     INNER JOIN rooms r ON r.id = s.room_id
     INNER JOIN buildings b ON b.id = r.building_id
     WHERE s.room_id = ? AND s.notified_at IS NULL`,
    [roomId],
  );

  for (const subscriber of rows) {
    try {
      const sent = await sendRoomAvailableEmail(subscriber.email, subscriber);
      if (sent) {
        await database.execute(
          "UPDATE notification_subscriptions SET notified_at = NOW() WHERE id = ? AND notified_at IS NULL",
          [subscriber.id],
        );
      }
    } catch {
      // Leave failed sends unnotified so a later availability report can retry them.
    }
  }
}
