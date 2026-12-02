"use client";

import { useState, type FormEvent } from "react";
import { toast, Toaster } from "sonner";
import { TurnstileWidget } from "@/components/turnstile-widget";

export function NotifyForm({ roomId }: { roomId: string }) {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      toast.error("Complete the verification before subscribing.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roomId, email, turnstileToken: token }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = result && typeof result === "object" && "error" in result && result.error && typeof result.error === "object" && "message" in result.error
          ? String(result.error.message)
          : "Could not save your notification request.";
        throw new Error(message);
      }
      toast.success("You’ll get an email when this room is reported available.");
      setEmail("");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not save your notification request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <Toaster position="top-center" richColors />
      <h3 className="font-semibold text-slate-950">Get an availability email</h3>
      <p className="mt-1 text-sm text-slate-500">We’ll email you when this room is reported available.</p>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <label htmlFor={`notify-email-${roomId}`} className="sr-only">Email address</label>
        <input
          id={`notify-email-${roomId}`}
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
        />
        <TurnstileWidget onToken={setToken} />
        <button type="submit" disabled={submitting || !token} className="w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
          {submitting ? "Saving…" : "Notify me"}
        </button>
      </form>
    </section>
  );
}
