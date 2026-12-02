import "server-only";

import { recommendFallback } from "./fallback";
import type { CampusRoom, Recommendation } from "./types";

type Pick = { roomId: string; reason?: string };

function parsePicks(value: unknown): Pick[] {
  if (!value || typeof value !== "object" || !("picks" in value) || !Array.isArray(value.picks)) return [];
  return value.picks.filter((pick): pick is Pick =>
    typeof pick === "object" && pick !== null && "roomId" in pick && typeof pick.roomId === "string",
  ).slice(0, 3);
}

async function requestOpenAI(query: string, rooms: CampusRoom[], key: string): Promise<Pick[]> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "Choose up to 3 rooms from the provided JSON array only. Never invent a room ID or make claims not supported by that data. Return JSON exactly as {\"picks\":[{\"roomId\":\"...\",\"reason\":\"...\"}]} in best-match order." },
        { role: "user", content: JSON.stringify({ query, rooms }) },
      ],
    }),
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("AI recommendation request failed");
  const payload: unknown = await response.json();
  if (!payload || typeof payload !== "object" || !("choices" in payload) || !Array.isArray(payload.choices)) throw new Error("Invalid AI response");
  const choice = payload.choices[0] as { message?: { content?: unknown } } | undefined;
  if (typeof choice?.message?.content !== "string") throw new Error("Invalid AI content");
  return parsePicks(JSON.parse(choice.message.content) as unknown);
}

async function requestGemini(query: string, rooms: CampusRoom[], key: string): Promise<Pick[]> {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: `Choose up to 3 rooms from this JSON array only. Do not invent IDs or facts. Return JSON exactly as {"picks":[{"roomId":"...","reason":"..."}]} in best-match order.\n${JSON.stringify({ query, rooms })}` }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("AI recommendation request failed");
  const payload: unknown = await response.json();
  if (!payload || typeof payload !== "object" || !("candidates" in payload) || !Array.isArray(payload.candidates)) throw new Error("Invalid AI response");
  const candidate = payload.candidates[0] as { content?: { parts?: Array<{ text?: unknown }> } } | undefined;
  const content = candidate?.content?.parts?.[0]?.text;
  if (typeof content !== "string") throw new Error("Invalid AI content");
  return parsePicks(JSON.parse(content) as unknown);
}

function fallback(query: string, rooms: CampusRoom[]) {
  return { recommendations: recommendFallback(query, rooms), source: "fallback" as const };
}

export async function getRecommendations(query: string, rooms: CampusRoom[]): Promise<{
  recommendations: Recommendation[];
  source: "ai" | "fallback";
}> {
  const openAIKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if ((!openAIKey && !geminiKey) || rooms.length === 0) return fallback(query, rooms);

  try {
    const picks = openAIKey
      ? await requestOpenAI(query, rooms, openAIKey)
      : await requestGemini(query, rooms, geminiKey!);
    const roomsById = new Map(rooms.map((room) => [room.id, room]));
    const seen = new Set<string>();
    const recommendations = picks.flatMap((pick) => {
      const room = roomsById.get(pick.roomId);
      if (!room || seen.has(room.id)) return [];
      seen.add(room.id);
      // Build reasons from room records so the model cannot add unsupported claims.
      const [verified] = recommendFallback(query, [room]);
      return verified ? [verified] : [];
    });
    if (recommendations.length === 0) return fallback(query, rooms);
    return { recommendations, source: "ai" };
  } catch {
    return fallback(query, rooms);
  }
}
