"use client";
import { LoaderCircle, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/client-api";
import { floorLabel } from "@/lib/format";
import type { Recommendation } from "@/types";
import { StatusBadge } from "./status";
import { Button } from "./ui/button";

const EXAMPLES = [
  "Quiet room for six with Wi-Fi and power outlets",
  "Computer lab for 20 in the Engineering Block",
  "Somewhere to revise alone with air conditioning",
];

export function AssistantPanel() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ recommendations: Recommendation[]; source: "ai" | "fallback" } | null>(null);
  const [asked, setAsked] = useState("");

  async function run(text: string) {
    const q = text.trim();
    if (q.length < 3) {
      toast.error("Describe the space you need, for example the group size and what you need in the room.");
      return;
    }
    setLoading(true);
    try {
      setResult(await api.recommend(q));
      setAsked(q);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't find recommendations right now.");
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    run(query);
  }

  return (
    <div className="rounded-[var(--radius-placard)] border border-line-strong bg-placard p-2 shadow-[0_18px_40px_-28px_rgb(23_33_29/0.45)]">
      <form onSubmit={onSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="flex-1">
          <span className="sr-only">Describe the space you need</span>
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                run(query);
              }
            }}
            rows={2}
            maxLength={500}
            placeholder="Find me a quiet study room for six people with Wi-Fi and power outlets"
            className="block w-full resize-none rounded-md bg-transparent px-3 py-2.5 text-[17px] leading-snug placeholder:text-ink-faint focus-visible:outline-none"
          />
        </label>
        <Button type="submit" size="lg" disabled={loading} className="sm:mb-0.5 sm:mr-0.5">
          {loading ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <Sparkles className="size-4" aria-hidden />
          )}
          {loading ? "Finding rooms" : "Find rooms"}
        </Button>
      </form>

      {!result && !loading && (
        <div className="flex flex-wrap gap-1.5 border-t border-line px-2 pb-1 pt-2.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setQuery(ex);
                run(ex);
              }}
              className="rounded-full bg-paper px-3 py-1 text-[13px] text-ink-soft transition-colors hover:bg-sign-tint hover:text-sign"
            >
              {ex}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="space-y-2 border-t border-line p-2 pt-3" aria-live="polite">
          <span className="sr-only">Finding rooms</span>
          {[0, 1].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-md bg-line/45" />
          ))}
        </div>
      )}

      {result && !loading && (
        <div className="border-t border-line p-2 pt-3" aria-live="polite">
          <p className="mb-2 px-1 text-[13px] text-ink-faint">
            {result.source === "ai" ? "Suggested by AI from live room data" : "Matched on group size, room type and facilities"}
            {" for "}
            <span className="text-ink-soft">“{asked}”</span>
          </p>
          {result.recommendations.length === 0 ? (
            <p className="rounded-md bg-paper px-3 py-3 text-sm text-ink-soft">
              No free room matches that right now. Try a smaller group or fewer facilities.
            </p>
          ) : (
            <ol className="space-y-1.5">
              {result.recommendations.map(({ room, reason }) => (
                <li key={room.id}>
                  <Link
                    href={`/rooms/${room.id}`}
                    className="group flex flex-col gap-1 rounded-md px-3 py-2.5 transition-colors hover:bg-paper sm:flex-row sm:items-start sm:gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-extrabold group-hover:text-sign">{room.name}</span>
                        <StatusBadge status={room.status} />
                      </div>
                      <p className="mt-0.5 text-sm text-ink-soft">{reason}</p>
                    </div>
                    <p className="flex shrink-0 items-center gap-1.5 text-[13px] text-ink-faint sm:pt-0.5">
                      <Users className="size-3.5" aria-hidden />
                      <span className="tabular">{room.capacity}</span>
                      <span>in {room.buildingName}, {floorLabel(room.floor).toLowerCase()}</span>
                    </p>
                  </Link>
                </li>
              ))}
            </ol>
          )}
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setQuery("");
            }}
            className="mt-1 px-3 py-1 text-[13px] font-semibold text-ink-soft hover:text-ink"
          >
            Clear suggestions
          </button>
        </div>
      )}
    </div>
  );
}
