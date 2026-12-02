export type Facility = "wifi" | "computers" | "air_conditioning" | "power_outlets";
export type RoomType = "study_room" | "classroom" | "computer_lab";
export type AvailabilityStatus = "available" | "occupied" | "unavailable" | "unknown";

export type CampusRoom = {
  id: string;
  buildingId: string;
  buildingName: string;
  name: string;
  roomType: RoomType;
  floor: number;
  capacity: number;
  facilities: Facility[];
  status: AvailabilityStatus;
  rawStatus: AvailabilityStatus;
  isStale: boolean;
  source: "student_report" | "official" | "none";
  lastReportedAt: string | null;
};

export type Recommendation = {
  room: CampusRoom;
  reason: string;
  score: number;
};
