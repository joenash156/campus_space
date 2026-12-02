import { Dashboard } from "@/components/dashboard";
import { getStats, listBuildingSummaries, listRooms } from "@/lib/queries/rooms";

export const dynamic = "force-dynamic";

async function loadInitial() {
  try {
    const [rooms, stats, buildings] = await Promise.all([listRooms(), getStats(), listBuildingSummaries()]);
    return { rooms, stats, buildings, error: null };
  } catch (err) {
    console.error("Home page data load failed", err);
    return {
      rooms: null,
      stats: null,
      buildings: [],
      error: "We couldn't reach the room database. Check your connection and try again.",
    };
  }
}

export default async function HomePage() {
  const data = await loadInitial();
  return (
    <Dashboard
      initialRooms={data.rooms}
      initialStats={data.stats}
      initialBuildings={data.buildings}
      initialError={data.error}
    />
  );
}
