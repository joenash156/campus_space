import { Suspense } from "react";
import { RoomDetailsClient, RoomDetailsSkeleton } from "./room-details-client";

export default function RoomDetailsPage() {
  return (
    <Suspense fallback={<RoomDetailsSkeleton />}>
      <RoomDetailsClient />
    </Suspense>
  );
}
