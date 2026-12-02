import { STATUS_LABEL } from "@/lib/format";
import type { AvailabilityStatus } from "@/types";

export const STATUS_BG: Record<AvailabilityStatus, string> = {
  available: "bg-free",
  occupied: "bg-busy",
  unavailable: "bg-closed",
  unknown: "bg-unknown",
};

const STATUS_PILL: Record<AvailabilityStatus, string> = {
  available: "bg-free-tint text-free",
  occupied: "bg-busy-tint text-busy",
  unavailable: "bg-closed-tint text-closed",
  unknown: "bg-unknown-tint text-ink-soft",
};

export function StatusDot({ status, className = "" }: { status: AvailabilityStatus; className?: string }) {
  return <span aria-hidden className={`inline-block size-2 shrink-0 rounded-full ${STATUS_BG[status]} ${className}`} />;
}

export function StatusBadge({ status, size = "md" }: { status: AvailabilityStatus; size?: "md" | "lg" }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-bold ${STATUS_PILL[status]} ${
        size === "lg" ? "px-3 py-1 text-sm" : "px-2.5 py-0.5 text-[13px]"
      }`}
    >
      <StatusDot status={status} />
      {STATUS_LABEL[status]}
    </span>
  );
}

/** The vertical "door light" strip on each placard. */
export function DoorLight({ status, className = "" }: { status: AvailabilityStatus; className?: string }) {
  return (
    <span aria-hidden data-status={status} className={`door-light block shrink-0 rounded-full ${STATUS_BG[status]} ${className}`} />
  );
}
