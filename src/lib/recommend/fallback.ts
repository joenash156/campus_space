import type { CampusRoom, Facility, Recommendation } from "./types";

export type RecommendationFacility = Facility;
export type RecommendationRoom = CampusRoom;
export type RoomRecommendation = Recommendation;

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};

function requestedCapacity(query: string): number | undefined {
  const match = query.match(/\b(?:for\s+)?(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*(?:people|persons|students|seats|capacity)?\b/i);
  if (!match) return undefined;
  return Number(match[1]) || NUMBER_WORDS[match[1].toLowerCase()];
}

function requestedFacilities(query: string): Facility[] {
  const normalized = query.toLowerCase();
  const facilities: Facility[] = [];
  if (/\bwi[\s-]?fi\b|\binternet\b/.test(normalized)) facilities.push("wifi");
  if (/\bcomputers?\b|\bpc\b/.test(normalized)) facilities.push("computers");
  if (/\b(?:air\s*conditioning|air\s*conditioned|a\s*\/\s*c|ac)\b/.test(normalized)) facilities.push("air_conditioning");
  if (/\b(?:power\s*outlets?|electrical\s*outlets?|outlets?|plugs?)\b/.test(normalized)) facilities.push("power_outlets");
  return facilities;
}

function requestedType(query: string): CampusRoom["roomType"] | undefined {
  const normalized = query.toLowerCase();
  if (/\bquiet\b|\bstudy\s*rooms?\b|\bstudy\s*spaces?\b/.test(normalized)) return "study_room";
  if (/\bcomputer\s*(?:lab|laborator(?:y|ies))\b/.test(normalized)) return "computer_lab";
  if (/\bclassrooms?\b|\blecture\s*rooms?\b/.test(normalized)) return "classroom";
  return undefined;
}

const AVAILABILITY_SCORE: Record<CampusRoom["status"], number> = {
  available: 3,
  unknown: 2,
  occupied: 1,
  unavailable: 0,
};

export function recommendFallback(query: string, rooms: CampusRoom[]): Recommendation[] {
  const capacity = requestedCapacity(query);
  const facilities = requestedFacilities(query);
  const type = requestedType(query);

  return rooms
    .map((room) => {
      let score = AVAILABILITY_SCORE[room.status] * 20;
      const reasons: string[] = [];
      if (room.status === "available") reasons.push("currently reported available");
      else if (room.status === "unknown") reasons.push("availability is unverified");
      else if (room.status === "occupied") reasons.push("currently reported occupied");
      else reasons.push("currently reported unavailable");

      if (capacity !== undefined) {
        if (room.capacity >= capacity) {
          score += 25 + Math.max(0, 10 - (room.capacity - capacity));
          reasons.push(`fits your group of ${capacity}`);
        } else {
          score -= 25 + Math.min(15, capacity - room.capacity);
          reasons.push(`capacity ${room.capacity} is below your group of ${capacity}`);
        }
      }
      if (type) {
        if (room.roomType === type) {
          score += 15;
          reasons.push(type === "study_room" ? "matches your quiet study request" : `matches your ${type.replaceAll("_", " ")} request`);
        } else {
          score -= 12;
        }
      }
      for (const facility of facilities) {
        if (room.facilities.includes(facility)) {
          score += 8;
          reasons.push(`has ${facility.replaceAll("_", " ")}`);
        } else {
          score -= 4;
        }
      }

      return { room, reason: reasons.join("; ") + ".", score: Math.max(0, Math.min(100, score)) };
    })
    .sort((a, b) => b.score - a.score || a.room.name.localeCompare(b.room.name))
    .slice(0, 3);
}
