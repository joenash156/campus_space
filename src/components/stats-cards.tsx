import type { DashboardStats } from "@/lib/client-api";
import { Card } from "./ui/card";
import { Skeleton } from "./ui/skeleton";
import {
  Building2Icon,
  CheckCircle2Icon,
  ClockIcon,
  UsersIcon,
} from "./ui/icons";

interface StatsCardsProps {
  stats: DashboardStats | null;
  loading?: boolean;
}

export function StatsCards({ stats, loading = false }: StatsCardsProps) {
  if (loading) {
    return (
      <section aria-label="Campus space summary" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
            <Skeleton className="mt-3 h-8 w-16" />
            <Skeleton className="mt-2 h-3.5 w-28" />
          </Card>
        ))}
      </section>
    );
  }

  const items = [
    {
      label: "Total Spaces",
      value: stats?.total ?? 0,
      hint: "Registered across campus",
      icon: Building2Icon,
      iconWrap: "bg-slate-100 text-slate-700",
    },
    {
      label: "Available Now",
      value: stats?.available ?? 0,
      hint: "Ready for study",
      icon: CheckCircle2Icon,
      iconWrap: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Occupied",
      value: stats?.occupied ?? 0,
      hint: "Currently in use",
      icon: UsersIcon,
      iconWrap: "bg-rose-50 text-rose-700",
    },
    {
      label: "Recently Reported",
      value: stats?.recentlyReported ?? 0,
      hint: "Updated within 15 min",
      icon: ClockIcon,
      iconWrap: "bg-blue-50 text-blue-700",
    },
  ];

  return (
    <section aria-label="Campus space summary" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="p-4 transition-colors hover:border-slate-300 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 sm:text-sm">{item.label}</span>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.iconWrap}`}
              >
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{item.hint}</p>
          </Card>
        );
      })}
    </section>
  );
}
