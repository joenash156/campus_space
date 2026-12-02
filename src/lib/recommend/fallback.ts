import type { Facility, Recommendation, Room, RoomType } from "@/types";

export interface ParsedQuery {
  capacity?: number;
  roomType?: RoomType;
  facilities: Facility[];
  quiet: boolean;
  building?: string;
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  couple: 2, pair: 2, few: 3,
};

const FACILITY_PATTERNS: [Facility, RegExp][] = [
  ["wifi", /\b(wi-?fi|internet|wireless)\b/],
  ["computers", /\b(computers?|pcs?|desktops?|machines?)\b/],
  ["air_conditioning", /\b(air[- ]?con(dition(ing|ed)?)?|a\/?c|cool)\b/],
  ["power_outlets", /\b(power|outlets?|sockets?|plugs?|charg(e|ing))\b/],
];

export function parseQuery(text: string, buildingNames: string[] = []): ParsedQuery {
  const q = text.toLowerCase();
  const parsed: ParsedQuery = { facilities: [], quiet: /\b(quiet|silent|calm|focus)\b/.test(q) };

  const num = q.match(/\b(\d{1,3})\s*(people|persons?|students?|of us|seats?|pax|group)?\b/);
  const word = q.match(
    new RegExp(`\\b(${Object.keys(NUMBER_WORDS).join("|")})\\s*(people|persons?|students?|of us|seats?)`),
  );
  if (num && num[2]) parsed.capacity = Number(num[1]);
  else if (word) parsed.capacity = NUMBER_WORDS[word[1]];
  else if (num) parsed.capacity = Number(num[1]);
  else if (/\b(alone|myself|just me|solo)\b/.test(q)) parsed.capacity = 1;

  if (/\b(computer lab|lab|coding|programming)\b/.test(q)) parsed.roomType = "computer_lab";
  else if (/\b(classroom|lecture|seminar|tutorial|present(ation)?)\b/.test(q)) parsed.roomType = "classroom";
  else if (/\b(study room|group room|study|revise|revision)\b/.test(q) || parsed.quiet) parsed.roomType = "study_room";

  for (const [facility, re] of FACILITY_PATTERNS) if (re.test(q)) parsed.facilities.push(facility);
  if (parsed.roomType === "computer_lab" && !parsed.facilities.includes("computers")) parsed.facilities.push("computers");

  parsed.building = buildingNames.find((b) => q.includes(b.toLowerCase()));
  return parsed;
}

const TYPE_LABEL: Record<RoomType, string> = {
  study_room: "study room",
  classroom: "classroom",
  computer_lab: "computer lab",
};

const FACILITY_LABEL: Record<Facility, string> = {
  wifi: "Wi-Fi",
  computers: "computers",
  air_conditioning: "air conditioning",
  power_outlets: "power outlets",
};

function scoreRoom(room: Room, p: ParsedQuery): { score: number; reason: string } {
  let score = 0;
  const why: string[] = [];

  if (room.status === "available") {
    score += 40;
    why.push("students reported it free in the last 15 minutes");
  } else if (room.status === "unknown") {
    score += 15;
    why.push("no recent report, so check it before you settle in");
  } else if (room.status === "unavailable") {
    score -= 30;
  } else {
    score -= 20;
  }

  if (p.capacity) {
    if (room.capacity >= p.capacity) {
      const slack = room.capacity / p.capacity;
      score += slack <= 2 ? 25 : slack <= 5 ? 15 : 5;
      why.push(`fits ${p.capacity} (${room.capacity} seats)`);
    } else {
      score -= 40;
    }
  } else {
    score += 5;
  }

  if (p.roomType) {
    if (room.roomType === p.roomType) {
      score += 15;
      why.push(`it's a ${TYPE_LABEL[room.roomType]}`);
    } else score -= 5;
  }

  if (p.facilities.length) {
    const have = p.facilities.filter((f) => room.facilities.includes(f));
    score += (have.length / p.facilities.length) * 20;
    if (have.length) why.push(`has ${have.map((f) => FACILITY_LABEL[f]).join(" and ")}`);
    const missing = p.facilities.filter((f) => !room.facilities.includes(f));
    if (missing.length) why.push(`no ${missing.map((f) => FACILITY_LABEL[f]).join(" or ")}`);
  }

  if (p.quiet && room.roomType === "study_room" && room.capacity <= 12) {
    score += 5;
    why.push("small study rooms are usually quieter");
  }

  if (p.building && room.buildingName.toLowerCase() === p.building.toLowerCase()) {
    score += 10;
    why.push(`in ${room.buildingName}`);
  }

  const reason = why.length ? why[0][0].toUpperCase() + why.join("; ").slice(1) + "." : "Closest match on campus.";
  return { score: Math.max(0, Math.min(100, Math.round(score))), reason };
}

/** Deterministic recommender: only ever returns rooms from `rooms`. */
export function recommendFallback(query: string, rooms: Room[], limit = 3): Recommendation[] {
  const buildingNames = [...new Set(rooms.map((r) => r.buildingName))];
  const parsed = parseQuery(query, buildingNames);
  return rooms
    .map((room) => ({ room, ...scoreRoom(room, parsed) }))
    .filter((r) => r.room.status !== "occupied" && r.room.status !== "unavailable")
    .filter((r) => !parsed.capacity || r.room.capacity >= parsed.capacity)
    .sort((a, b) => b.score - a.score || a.room.capacity - b.room.capacity)
    .slice(0, limit);
}
