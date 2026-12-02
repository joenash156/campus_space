import { AirVent, Monitor, PlugZap, Wifi, type LucideIcon } from "lucide-react";
import { FACILITY_LABEL } from "@/lib/format";
import type { Facility } from "@/types";

export const FACILITY_ICON: Record<Facility, LucideIcon> = {
  wifi: Wifi,
  computers: Monitor,
  air_conditioning: AirVent,
  power_outlets: PlugZap,
};

export function FacilityIcons({ facilities }: { facilities: Facility[] }) {
  return (
    <ul className="flex items-center gap-0.5" aria-label="Facilities">
      {facilities.map((f) => {
        const Icon = FACILITY_ICON[f];
        return (
          <li key={f} title={FACILITY_LABEL[f]} className="grid size-7 place-items-center text-ink-soft">
            <Icon className="size-4" strokeWidth={1.75} aria-hidden />
            <span className="sr-only">{FACILITY_LABEL[f]}</span>
          </li>
        );
      })}
    </ul>
  );
}
