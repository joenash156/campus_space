import "server-only";
import { GoogleGenerativeAI } from "@google/generative-ai";
import OpenAI from "openai";
import { z } from "zod";
import type { Recommendation, Room } from "@/types";
import { recommendFallback } from "./fallback";

const TIMEOUT_MS = 8000;

const picksSchema = z.object({
  picks: z
    .array(z.object({ roomId: z.string(), reason: z.string().min(1).max(300) }))
    .max(5),
});

function buildPrompt(query: string, rooms: Room[]): string {
  const compact = rooms.map((r) => ({
    roomId: r.id,
    name: r.name,
    building: r.buildingName,
    floor: r.floor,
    type: r.roomType,
    capacity: r.capacity,
    facilities: r.facilities,
    status: r.status,
    reportedMinutesAgo: r.lastReportedAt
      ? Math.round((Date.now() - new Date(r.lastReportedAt).getTime()) / 60000)
      : null,
  }));
  return [
    "You help university students find a study space. Recommend up to 3 rooms for the request.",
    "Rules:",
    "- Only use roomId values from the ROOMS list. Never invent rooms, facilities or availability.",
    '- Prefer status "available". "unknown" means no fresh report: say it needs checking.',
    '- Never recommend "occupied" or "unavailable" rooms.',
    "- Respect capacity: the room must seat at least the number of people asked for.",
    "- Each reason is one short sentence (max 25 words) in plain language, based only on the data.",
    'Respond with JSON only: {"picks":[{"roomId":"...","reason":"..."}]}',
    "",
    `REQUEST: ${JSON.stringify(query)}`,
    `ROOMS: ${JSON.stringify(compact)}`,
  ].join("\n");
}

async function callGemini(prompt: string): Promise<string> {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
  });
  const result = await model.generateContent(prompt, { timeout: TIMEOUT_MS });
  return result.response.text();
}

async function callOpenAI(prompt: string): Promise<string> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: TIMEOUT_MS, maxRetries: 0 });
  const res = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [{ role: "user", content: prompt }],
  });
  return res.choices[0]?.message?.content ?? "";
}

export async function recommend(
  query: string,
  rooms: Room[],
): Promise<{ recommendations: Recommendation[]; source: "ai" | "fallback" }> {
  const fallback = () => ({ recommendations: recommendFallback(query, rooms), source: "fallback" as const });
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  if (!hasGemini && !hasOpenAI) return fallback();

  try {
    const prompt = buildPrompt(query, rooms);
    const raw = await Promise.race([
      hasGemini ? callGemini(prompt) : callOpenAI(prompt),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("AI timeout")), TIMEOUT_MS)),
    ]);
    const parsed = picksSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return fallback();

    // Guardrail: drop any room the model invented or any busy room it picked anyway.
    const byId = new Map(rooms.map((r) => [r.id, r]));
    const fallbackScores = new Map(recommendFallback(query, rooms, rooms.length).map((r) => [r.room.id, r.score]));
    const recommendations: Recommendation[] = [];
    for (const pick of parsed.data.picks) {
      const room = byId.get(pick.roomId);
      if (!room || room.status === "occupied" || room.status === "unavailable") continue;
      if (recommendations.some((r) => r.room.id === room.id)) continue;
      recommendations.push({ room, reason: pick.reason, score: fallbackScores.get(room.id) ?? 50 });
      if (recommendations.length === 3) break;
    }
    return recommendations.length ? { recommendations, source: "ai" } : fallback();
  } catch (err) {
    console.warn("AI recommend failed, using fallback:", err instanceof Error ? err.message : err);
    return fallback();
  }
}
