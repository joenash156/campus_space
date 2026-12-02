import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RoomDetail } from "@/components/room-detail";
import { getRoom, listBuildings } from "@/lib/queries/rooms";
import { uuidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function load(id: string) {
  if (!uuidSchema.safeParse(id).success) return null;
  return getRoom(id);
}

export async function generateMetadata({ params }: PageProps<"/rooms/[id]">): Promise<Metadata> {
  const { id } = await params;
  const result = await load(id).catch(() => null);
  return { title: result ? `${result.room.name}, ${result.room.buildingName} | CampusSpace` : "Room | CampusSpace" };
}

export default async function RoomPage({ params }: PageProps<"/rooms/[id]">) {
  const { id } = await params;
  const result = await load(id);
  if (!result) notFound();
  const building = (await listBuildings()).find((b) => b.id === result.room.buildingId) ?? null;
  return <RoomDetail initialRoom={result.room} initialReports={result.reports} building={building} />;
}
