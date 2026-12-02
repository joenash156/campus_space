import type { AvailabilityStatus } from "@/lib/client-api";

interface StatusBadgeProps {
  status: AvailabilityStatus;
  isStale?: boolean;
  className?: string;
}

const STATUS_META: Record<
  AvailabilityStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  available: {
    label: "Available",
    dotClass: "bg-emerald-500",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  occupied: {
    label: "Occupied",
    dotClass: "bg-rose-500",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-800",
  },
  unavailable: {
    label: "Temporarily unavailable",
    dotClass: "bg-amber-500",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
  },
  unknown: {
    label: "Unverified",
    dotClass: "bg-slate-400",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
  },
};

export function StatusBadge({
  status,
  isStale = false,
  className = "",
}: StatusBadgeProps) {
  const effectiveStatus: AvailabilityStatus = isStale ? "unknown" : status;
  const meta = STATUS_META[effectiveStatus];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 ${meta.badgeClass} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
