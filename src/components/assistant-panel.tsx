"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { MapPin, Search, Sparkles, Users } from "lucide-react";
import type { Recommendation } from "@/lib/recommend/types";

const EXAMPLE = "Find me a quiet study room for six people with Wi-Fi and power outlets";

export function AssistantPanel() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState<"ai" | "fallback" | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setRecommendations([]);
    setLoading(true);
    try {
      const response = await fetch("/api/recommend", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const result: unknown = await response.json();
      if (!response.ok || !result || typeof result !== "object" || !("ok" in result) || result.ok !== true || !("data" in result)) {
        const message = result && typeof result === "object" && "error" in result && result.error && typeof result.error === "object" && "message" in result.error
          ? String(result.error.message)
          : "Could not find recommendations right now.";
        throw new Error(message);
      }
      const data = result.data as { recommendations?: Recommendation[]; source?: "ai" | "fallback" };
      setRecommendations(Array.isArray(data.recommendations) ? data.recommendations : []);
      setSource(data.source === "ai" ? "ai" : "fallback");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not find recommendations right now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" aria-labelledby="assistant-title">
      <div className="mb-5 flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl bg-indigo-50 text-indigo-700"><Sparkles size={21} aria-hidden="true" /></span>
        <div>
          <h2 id="assistant-title" className="text-xl font-semibold tracking-tight text-slate-950">Study space assistant</h2>
          <p className="mt-1 text-sm text-slate-500">Describe what you need and we’ll match it to campus rooms.</p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-3">
        <label htmlFor="room-query" className="sr-only">Describe the study space you need</label>
        <textarea
          id="room-query"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={EXAMPLE}
          maxLength={500}
          minLength={3}
          required
          rows={3}
          className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
        />
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">Recommendations use current campus room records.</p>
          <button type="submit" disabled={loading || query.trim().length < 3} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
            <Search size={16} aria-hidden="true" />{loading ? "Finding spaces…" : "Find my space"}
          </button>
        </div>
      </form>

      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {source && !error && recommendations.length === 0 && <p role="status" className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">No matching rooms are available in the current room records.</p>}
      {recommendations.length > 0 && (
        <div className="mt-6 space-y-3" aria-live="polite">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-700"><span>{source === "ai" ? "AI recommendations" : "Smart matches"}</span><span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">{source === "ai" ? "AI" : "Smart match"}</span></div>
          {recommendations.map(({ room, reason }) => (
            <Link key={room.id} href={`/rooms/${room.id}`} className="block rounded-2xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/40 focus:outline-none focus:ring-4 focus:ring-indigo-100">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-950">{room.name}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><MapPin size={14} aria-hidden="true" />{room.buildingName} · Floor {room.floor}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${room.status === "available" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{room.status === "unknown" ? "Unverified" : room.status}</span>
              </div>
              <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-slate-600"><Users size={15} className="mt-1 shrink-0" aria-hidden="true" />Capacity {room.capacity} · {reason}</p>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
