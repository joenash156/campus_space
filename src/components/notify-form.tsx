"use client";
import { BellRing, LoaderCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/client-api";
import { TurnstileWidget } from "./turnstile-widget";
import { Button } from "./ui/button";

export function NotifyForm({ roomId, roomName }: { roomId: string; roomName: string }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  function validate(value: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? null : "Enter an email address like name@university.edu";
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const problem = validate(email);
    setError(problem);
    if (problem) return;
    if (!token) {
      toast.error("Verification is still running. Wait a second and try again.");
      return;
    }
    setSaving(true);
    try {
      await api.subscribe(roomId, email.trim(), token);
      setDone(true);
      toast.success(`Alert set. We'll email you when ${roomName} is reported free.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't set your alert. Try again.");
    } finally {
      setSaving(false);
      setToken(null);
      setWidgetKey((k) => k + 1);
    }
  }

  if (done) {
    return (
      <p className="flex items-start gap-2.5 rounded-[var(--radius-control)] bg-free-tint p-3.5 text-sm text-ink">
        <BellRing className="mt-0.5 size-4 shrink-0 text-free" aria-hidden />
        We&apos;ll email {email.trim()} the next time a student reports this room as free.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <label htmlFor="notify-email" className="block text-sm font-semibold">
        Email address
      </label>
      <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
        <input
          id="notify-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          onBlur={() => email && setError(validate(email))}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "notify-error" : undefined}
          placeholder="name@university.edu"
          className="h-10 w-full min-w-0 rounded-[var(--radius-control)] border border-line-strong bg-placard px-3 text-[15px] placeholder:text-ink-faint hover:border-ink-soft aria-[invalid=true]:border-busy sm:flex-1"
        />
        <Button type="submit" variant="secondary" disabled={saving}>
          {saving ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <BellRing className="size-4" aria-hidden />}
          Email me when it&apos;s free
        </Button>
      </div>
      {error && (
        <p id="notify-error" className="mt-1.5 text-sm text-busy">
          {error}
        </p>
      )}
      <div className="mt-2">
        <TurnstileWidget key={widgetKey} onToken={setToken} />
      </div>
    </form>
  );
}
